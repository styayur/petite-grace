// @vitest-environment node
import { createHash } from "node:crypto";
import { it, expect, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { plan, compare } from "../../src/archives/plan";
import { ArchiveRun, type Job, type Event } from "../../src/archives/engine";
import { courseFixture } from "../fixtures/course";
function setup() {
  const snapshot = plan(courseFixture),
    states: Event[] = [],
    files: Blob[] = [];
  const job: Job = {
    snapshot,
    changes: compare(snapshot).changes,
    entries: snapshot.entries.slice(0, 1),
    manifest: true,
    zip: true,
    open: async () => new Response("abc"),
    save: async (_, file) => {
      files.push(file);
      return true;
    },
    persist: async () => {},
    notify: (event) => states.push(event),
  };
  return { job, states, files, run: new ArchiveRun() };
}
it("checks payload and standard digest after a rate limit and truncation", async () => {
  const { job, states, files, run } = setup();
  const responses = [
    new Response(null, { status: 429 }),
    new Response("a", { headers: { "content-length": "3" } }),
    new Response("abc"),
  ];
  job.open = async () => responses.shift()!;
  await run.run(job);
  expect(states.at(-1)?.phase).toBe("已完成");
  expect(states.at(-1)).toMatchObject({ loaded: 3, transferred: 4 });
  expect(states.filter((s) => s.phase === "等待重试")).toHaveLength(2);
  const entries = unzipSync(new Uint8Array(await files[0]!.arrayBuffer()));
  expect(strFromU8(entries[job.entries[0]!.path]!)).toBe("abc");
  expect(strFromU8(entries["_Grace/checksums.sha256"]!)).toContain(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
it.each([
  [403, "无权访问"],
  [404, "资源不可用"],
  [401, "等待重新登录"],
] as const)("classifies HTTP %i", async (status, phase) => {
  const { job, states, run } = setup();
  job.open = vi.fn(async () => new Response(null, { status }));
  await run.run(job);
  expect(states.at(-1)?.results[0]?.phase).toBe(phase);
  expect(job.open).toHaveBeenCalledOnce();
});
it("handles cancellation and quota errors without success", async () => {
  const { run, job, states } = setup();
  run.pause();
  const work = run.run(job);
  run.cancel();
  await work;
  expect(states.at(-1)?.phase).toBe("已取消");
  job.save = async () => {
    throw new Error("quota");
  };
  await new ArchiveRun().run(job);
  expect(states.at(-1)?.phase).toBe("下载失败");
});

it("aborts an active transfer and resumes from the start without saving twice", async () => {
  const { job, states, run, files } = setup();
  let start!: () => void;
  const started = new Promise<void>((resolve) => (start = resolve));
  let calls = 0;
  job.open = async (_, signal) => {
    calls++;
    if (calls === 2) return new Response("resumed");
    return new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
      start();
    });
  };
  const work = run.run(job);
  await started;
  run.pause();
  await vi.waitFor(() => expect(states.at(-1)?.phase).toBe("已暂停"));
  run.continue();
  await work;
  expect(files).toHaveLength(1);
  expect(states.at(-1)?.results[0]?.bytes).toBe(7);
});
it("stops on server backoff above the interactive retry window", async () => {
  const { job, run, states, files } = setup();
  job.open = vi.fn(
    async () => new Response(null, { status: 429, headers: { "retry-after": "240" } }),
  );
  await run.run(job);
  expect(files).toHaveLength(0);
  expect(job.open).toHaveBeenCalledOnce();
  expect(states.at(-1)?.reason).toContain("限流");
});

it("streams original files directly with backpressure and an incremental digest", async () => {
  const { job, states, files, run } = setup();
  job.zip = false;
  let count = 0,
    closed = false;
  job.createWriter = async () =>
    new WritableStream({
      write(chunk) {
        count += chunk.length;
      },
      close() {
        closed = true;
      },
    });
  job.open = async () =>
    new Response(
      new ReadableStream({
        start(c) {
          for (const s of ["a", "bc"]) c.enqueue(new TextEncoder().encode(s));
          c.close();
        },
      }),
    );
  await run.run(job);
  expect(count).toBe(3);
  expect(closed).toBe(true);
  expect(files).toHaveLength(0);
  expect(states.at(-1)?.results[0]?.sha256).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

it("reopens a fresh source on timeout and 5xx without committing partial output", async () => {
  const { job, states, run, files } = setup();
  let n = 0;
  job.open = async () => {
    if (++n === 1) throw new DOMException("network timeout", "TimeoutError");
    if (n === 2) return new Response(null, { status: 503 });
    return new Response("ok");
  };
  await run.run(job);
  expect(states.at(-1)?.phase).toBe("已完成");
  expect(n).toBe(3);
  expect(files).toHaveLength(1);
});
it.each([true, false])(
  "verifies a synthetic multi-chunk transfer, zip=%s",
  async (zip) => {
    const { job, states, files, run } = setup();
    const count = zip ? 16 : 65;
    job.zip = zip;
    const bytes = new Uint8Array(1024 * 1024).fill(97);
    const digest = createHash("sha256");
    let read = 0,
      written = 0;
    job.open = async () =>
      new Response(
        new ReadableStream({
          pull(c) {
            if (read === count) return c.close();
            read++;
            digest.update(bytes);
            c.enqueue(bytes);
          },
        }),
      );
    job.entries[0] = { ...job.entries[0]!, size: count * bytes.length };
    if (!zip)
      job.createWriter = async () =>
        new WritableStream({
          write(data) {
            written += data.length;
          },
        });
    const start = performance.now();
    await run.run(job);
    const elapsed = performance.now() - start;
    const expected = digest.digest("hex");
    expect(states.at(-1)?.results[0]?.sha256).toBe(expected);
    if (zip) {
      const entries = unzipSync(new Uint8Array(await files[0]!.arrayBuffer()));
      expect(createHash("sha256").update(entries[job.entries[0].path]!).digest("hex")).toBe(
        expected,
      );
    } else expect(written).toBe(count * bytes.length);
    console.log(
      JSON.stringify({
        mode: zip ? "zip-store" : "stream-to-sink",
        MiB: count,
        elapsedMs: elapsed,
        MiBps: (1000 * count) / elapsed,
      }),
    );
  },
  30000,
);

it("packs six unknown-size downloads into one named ZIP in course order", async () => {
  const { job, run, files } = setup();
  const sizes = [216, 383, 366, 391, 218, 819];
  job.snapshot.title = "工程材料";
  job.snapshot.entries = job.entries = sizes.map((_, i) => ({
    ...job.entries[0]!,
    id: String(i),
    path: "工程材料/" + i + ".pdf",
    size: undefined,
  }));
  job.open = async (e) => new Response(new Uint8Array(sizes[Number(e.id)]! * 1024));
  const save = vi.spyOn(job, "save");
  await run.run(job);
  expect(files).toHaveLength(1);
  expect(save.mock.calls[0]![0]).toMatch(/^工程材料-[a-f0-9]{8}-001\.zip$/);
  const zip = unzipSync(new Uint8Array(await files[0]!.arrayBuffer()));
  expect(Object.keys(zip).filter((p) => p.endsWith(".pdf"))).toEqual(
    job.entries.map((e) => e.path),
  );
  expect(job.entries.map((e) => zip[e.path]!.length)).toEqual(sizes.map((n) => n * 1024));
  expect(JSON.parse(strFromU8(zip["_Grace/manifest.json"]!)).inVolume).toBe(6);
});

it.each([true, false])(
  "archives only the selected chapter's successful paths (manifest=%s)",
  async (manifest) => {
    const { job, run, files } = setup();
    job.manifest = manifest;
    const folders = Array.from({ length: 12 }, (_, i) => ({
      id: String(i + 1),
      parent: null,
      path: "示例课程/" + String(i + 1).padStart(2, "0") + " 章节/",
    }));
    const entries = folders.map((f) => ({
      ...job.entries[0]!,
      id: f.id,
      chapter: f.id,
      path: f.path + "资料.pdf",
      size: undefined,
    }));
    const selected = entries[10]!;
    const nested = { id: "nested", parent: selected.id, path: folders[10]!.path + "答案/" };
    const failed = { ...selected, id: "bad", path: folders[10]!.path + "缺失/失效.pdf" };
    selected.path = nested.path + "习题答案.pdf";
    selected.chapter = nested.id;
    job.snapshot = {
      ...job.snapshot,
      folders: [
        ...folders,
        nested,
        { id: "missing", parent: "11", path: folders[10]!.path + "缺失/" },
      ],
      entries: [...entries, failed],
    };
    job.entries = [selected, failed];
    job.open = async (e) =>
      e.id === "bad" ? new Response(null, { status: 404 }) : new Response("abc");
    await run.run(job);
    expect(files).toHaveLength(1);
    const zip = unzipSync(new Uint8Array(await files[0]!.arrayBuffer()));
    expect(Object.keys(zip).filter((p) => !p.startsWith("_Grace/"))).toEqual([selected.path]);
    expect(strFromU8(zip[selected.path]!)).toBe("abc");
    if (manifest) {
      const report = JSON.parse(strFromU8(zip["_Grace/manifest.json"]!));
      expect(report.folders).toEqual([folders[10], nested]);
      expect(report.resources.map((e: { id: string }) => e.id)).toEqual(["11", "bad"]);
      expect(JSON.parse(strFromU8(zip["_Grace/failures.json"]!))).toMatchObject([{ id: "bad" }]);
    }
  },
);

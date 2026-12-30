import CryptoJS from "crypto-js";
import { Zip, ZipPassThrough, strToU8 } from "fflate";
import type { Entry, Snapshot, Change } from "./plan";
import { clean, needsVolume, LIMIT } from "./plan";
export type Phase =
  | "待处理"
  | "获取资源信息"
  | "下载中"
  | "等待重试"
  | "已暂停"
  | "已完成"
  | "已取消"
  | "下载失败"
  | "无权访问"
  | "资源不可用"
  | "等待重新登录"
  | "归档中"
  | "校验中"
  | "保存中"
  | "已交给浏览器";
export type Result = {
  id: string;
  phase: Phase;
  time: string;
  sha256?: string;
  bytes?: number;
  path: string;
  revision?: string;
  modified?: string;
};
export interface Event {
  phase: Phase;
  entry?: Entry;
  loaded: number;
  transferred: number;
  speed: number;
  average: number;
  seconds: number;
  reason?: string;
  results: Result[];
}
export type Job = {
  snapshot: Snapshot;
  entries: Entry[];
  changes: Map<string, Change[]>;
  zip: boolean;
  manifest: boolean;
  open: (e: Entry, signal: AbortSignal) => Promise<Response>;
  createWriter?: (name: string) => Promise<WritableStream<Uint8Array>>;
  save: (name: string, blob: Blob) => Promise<boolean>;
  persist: (results: Result[]) => Promise<void>;
  notify: (state: Event) => void;
};
class Fault extends Error {
  constructor(
    readonly status: number,
    readonly delay = 0,
  ) {
    super();
  }
}
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}
function retryAfter(value: string | null) {
  if (!value) return 0;
  return Math.max(0, Number(value) * 1000 || Date.parse(value) - Date.now() || 0);
}
async function receive(
  response: Response,
  entry: Entry,
  signal: AbortSignal,
  progress: (count: number) => void,
  createWriter?: () => Promise<WritableStream<Uint8Array>>,
) {
  if (
    response.status !== 200 ||
    !response.body ||
    /text\/html/i.test(response.headers.get("content-type") ?? "")
  ) {
    await response.body?.cancel();
    throw new Fault(
      response.status === 200 ? 401 : response.status,
      retryAfter(response.headers.get("retry-after")),
    );
  }
  const expected = response.headers.has("content-encoding")
    ? null
    : response.headers.get("content-length");
  const reader = response.body.getReader();
  let length = 0;
  const chunks: Uint8Array[] = [];
  let writer: WritableStreamDefaultWriter<Uint8Array> | undefined;
  const hash = createWriter ? CryptoJS.algo.SHA256.create() : null;
  try {
    if (createWriter) writer = (await createWriter()).getWriter();
    else if (Number(expected) > LIMIT) throw new Fault(413);
    for (;;) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if ((!writer && length > LIMIT) || (entry.size != null && length > entry.size))
        throw new Fault(413);
      if (writer && hash) {
        await writer.write(value);
        hash.update(CryptoJS.lib.WordArray.create(value));
      } else chunks.push(value);
      progress(value.byteLength);
    }
    if (
      (expected != null && Number(expected) !== length) ||
      (entry.size != null && entry.size !== length)
    )
      throw new Fault(502);
    signal.throwIfAborted();
    if (writer && hash) {
      const sha256 = hash.finalize().toString(CryptoJS.enc.Hex);
      await writer.close();
      return { sha256, length };
    }
  } catch (error) {
    await writer?.abort().catch(() => {});
    throw error;
  } finally {
    await reader.cancel().catch(() => {});
  }
  const bytes = new Uint8Array(length);
  let pos = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, pos);
    pos += chunk.length;
  }
  return bytes;
}
export function pack() {
  const chunks: BlobPart[] = [];
  let error: Error | undefined;
  const zip = new Zip((err, data) => {
    if (err) error = err;
    else chunks.push(data as Uint8Array<ArrayBuffer>);
  });
  function add(path: string, bytes: Uint8Array) {
    const stream = new ZipPassThrough(path);
    zip.add(stream);
    stream.push(bytes, true);
    if (error) throw error;
  }
  return {
    add,
    end() {
      zip.end();
      if (error) throw error;
      return new Blob(chunks, { type: "application/zip" });
    },
  };
}
function report(zip: ReturnType<typeof pack>, job: Job, results: Result[], part: number) {
  const paths = new Set(results.map((r) => r.path));
  const failures = results.filter((r) => !r.sha256);
  const success = results.filter((r) => r.sha256);
  const parents = new Set<string>();
  for (const { path } of success) {
    for (let i = path.indexOf("/"); i >= 0; i = path.indexOf("/", i + 1))
      parents.add(path.slice(0, i + 1));
  }
  const manifest = {
    course: job.snapshot.title,
    part,
    expected: job.entries.length,
    inVolume: success.length,
    folders: job.snapshot.folders.filter((f) => parents.has(f.path)),
    resources: job.entries
      .filter((e) => paths.has(e.path))
      .map((e) => ({
        ...e,
        selected: true,
        changes: job.changes.get(e.id),
      })),
    results,
  };
  const files: Record<string, string> = {
    "manifest.json": JSON.stringify(manifest, null, 2),
    "failures.json": JSON.stringify(failures, null, 2),
    "checksums.sha256": success.map((r) => r.sha256 + "  " + r.path).join("\n") + "\n",
    "README.txt":
      "每卷独立。校验命令 sha256sum -c _Grace/checksums.sha256。返回课程归档，选择仅重试失败项。浏览器保存结果请自行核对。",
    "index.html":
      '<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;"><title>Petite Grace</title><ul>' +
      success
        .map(
          (r) =>
            '<li><a href="../' +
            r.path.split("/").map(encodeURIComponent).join("/") +
            '">' +
            r.path.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
            "</a></li>",
        )
        .join("") +
      "</ul>",
  };
  for (const [name, text] of Object.entries(files)) zip.add("_Grace/" + name, strToU8(text));
}
export class ArchiveRun {
  private canceler = new AbortController();
  private active?: AbortController;
  private paused = false;
  private resume?: () => void;
  pause() {
    this.paused = true;
    this.active?.abort();
  }
  continue() {
    this.paused = false;
    this.resume?.();
  }
  cancel() {
    this.canceler.abort();
    this.active?.abort();
    this.continue();
  }
  async run(job: Job) {
    const signal = this.canceler.signal;
    let loaded = 0,
      transferred = 0,
      speed = 0,
      average = 0,
      lastBytes = 0,
      last = performance.now(),
      start = last;
    const results: Result[] = [];
    const emit = (phase: Phase, entry?: Entry, reason?: string) => {
      const now = performance.now();
      if (now - last >= 300) {
        speed = ((transferred - lastBytes) * 1000) / (now - last);
        average = average ? average * 0.8 + speed * 0.2 : speed;
        lastBytes = transferred;
        last = now;
      }
      job.notify({
        phase,
        entry,
        loaded,
        transferred,
        speed,
        average,
        seconds: (now - start) / 1000,
        reason,
        results: [...results],
      });
    };
    const gate = async () => {
      if (this.paused) {
        emit("已暂停", undefined, "继续时从当前文件开头重试");
        await new Promise<void>((r) => (this.resume = r));
      }
      signal.throwIfAborted();
    };
    const entries = job.entries;
    if (!entries.length) {
      emit("已取消", undefined, "没有可下载资源");
      return;
    }
    let part = 1;
    const stamp = crypto.randomUUID();
    const course = clean(Array.from(clean(job.snapshot.title)).slice(0, 40).join(""));
    let zip = pack();
    let volume: Result[] = [];
    let payload = 0;
    const flush = async () => {
      await gate();

      emit("归档中", undefined, "第 " + part + " 卷");
      for (const r of volume) if (r.sha256) r.phase = "归档中";
      if (job.manifest) report(zip, job, volume, part);
      if (job.manifest || volume.some((r) => r.sha256)) {
        emit("保存中");
        const saved = await job.save(
          course + "-" + stamp.slice(0, 8) + "-" + String(part).padStart(3, "0") + ".zip",
          zip.end(),
        );
        for (const r of volume)
          if (r.sha256) {
            r.phase = saved ? "已完成" : "已交给浏览器";
            results.push(r);
          }
        await job.persist(results);
      }
    };
    try {
      // File paths create their parent directories on extraction, even for nested chapters.
      for (const [index, entry] of entries.entries()) {
        let bytes: Uint8Array<ArrayBuffer> | undefined;
        let written: { sha256: string; length: number } | undefined;
        const outputName = stamp + "-" + (index + 1) + "-" + entry.path.split("/").at(-1);
        let phase: Phase = "下载失败";
        for (let attempt = 0; attempt < 3;) {
          await gate();
          const before = loaded;
          const active = (this.active = new AbortController());
          try {
            emit("获取资源信息", entry);
            const response = await job.open(entry, active.signal);
            emit("下载中", entry);
            const received = await receive(
              response,
              entry,
              active.signal,
              (count) => {
                loaded += count;
                transferred += count;
                if (performance.now() - last >= 300) emit("下载中", entry);
              },
              !job.zip && job.createWriter ? () => job.createWriter!(outputName) : undefined,
            );
            if (received instanceof Uint8Array) bytes = received;
            else written = received;
            break;
          } catch (reason) {
            loaded = before;
            signal.throwIfAborted();
            if (active.signal.aborted) continue;
            if (
              reason instanceof DOMException &&
              [
                "AbortError",
                "QuotaExceededError",
                "NotAllowedError",
                "InvalidModificationError",
              ].includes(reason.name)
            )
              throw reason;
            const {
              status,
              delay = 0,
              code,
            } = reason as { status?: number; delay?: number; code?: string };
            if (status === 401) {
              phase = "等待重新登录";
              break;
            }
            if (status === 403 || code === "DOWNLOAD_NOT_PERMITTED") {
              phase = "无权访问";
              break;
            }
            if (status === 404 || status === 410 || status === 413 || code === "NO_RESOURCE_ID") {
              phase = "资源不可用";
              break;
            }
            if (status === 429 && (delay > 30000 || attempt >= 2)) {
              emit("等待重试", entry, "服务器限流，本次任务已停止，请稍后恢复");
              return;
            }
            if (++attempt === 3 || (status && status < 500 && status !== 429)) break;
            const ms = Math.max(delay, 500 * 2 ** (attempt - 1));
            emit("等待重试", entry, (status ?? "网络中断") + " · " + ms / 1000 + " 秒");
            await wait(ms, signal);
          } finally {
            this.active = undefined;
          }
        }
        if (!written) await gate();
        const result: Result = {
          id: entry.id,
          path: entry.path,
          phase,
          time: new Date().toISOString(),
          revision: entry.revision,
          modified: entry.modified,
        };
        if (written) {
          result.bytes = written.length;
          result.sha256 = written.sha256;
          result.phase = "已完成";
          results.push(result);
          await job.persist(results);
          if (index + 1 < entries.length) await wait(150, signal);
          continue;
        }
        if (bytes) {
          emit("校验中", entry);
          result.sha256 = Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
            (n) => n.toString(16).padStart(2, "0"),
          ).join("");
          result.bytes = bytes.length;
          emit("归档中", entry);
        }
        if (job.zip) {
          if (needsVolume(volume.length, payload, bytes?.length ?? 0)) {
            await flush();
            await gate();
            zip = pack();
            volume = [];
            payload = 0;
            part++;
          }
          if (bytes) {
            zip.add(entry.path, bytes);
            payload += bytes.length;
          }
          volume.push(result);
        }
        if (!bytes) {
          results.push(result);
          await job.persist(results);
          emit(phase, entry, statusHint(phase));
        }
        if (phase === "等待重新登录") return;
        if (index + 1 < entries.length) await wait(150, signal);
        if (!job.zip && bytes) {
          await gate();
          emit("保存中", entry);
          result.phase = (await job.save(outputName, new Blob([bytes])))
            ? "已完成"
            : "已交给浏览器";
          results.push(result);
          await job.persist(results);
        }
      }
      if (job.zip) await flush();
      signal.throwIfAborted();
      emit(
        results.some((r) => !r.sha256)
          ? "下载失败"
          : results.some((r) => r.phase === "已交给浏览器")
            ? "已交给浏览器"
            : "已完成",
      );
    } catch (err) {
      if (signal.aborted || (err as Error).name === "AbortError") emit("已取消");
      else
        emit(
          "下载失败",
          undefined,
          "存储或写入失败，请检查配额、权限和磁盘空间。未保存的卷需重试。",
        );
    }
  }
}
function statusHint(phase: Phase) {
  return phase === "资源不可用"
    ? "请检查文件大小或资源是否仍可用"
    : phase === "等待重新登录"
      ? "请重新登录后打开归档"
      : undefined;
}

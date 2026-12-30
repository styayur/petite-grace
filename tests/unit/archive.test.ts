import { expect, it } from "vitest";
import { plan, compare, groups, needsVolume, LIMIT, clean } from "../../src/archives/plan";
import { mapCourseSnapshot } from "../../src/platform/xiaoya/mapping";
import { parseChapterNumber } from "../../src/course/ordering";
it.each([0, 1, 100, 1000, 10000])(
  "preserves %i ordered resources with distinct safe paths",
  (n) => {
    const snapshot = plan(
      mapCourseSnapshot({
        courseId: "c",
        resources: Array.from({ length: n }, (_, i) => ({
          id: String(i),
          name: "../NUL?" + "文".repeat(300) + ".pdf",
          sort: n - i,
          quote_id: "q",
          size: 4,
        })),
      }),
    );
    expect(new Set(snapshot.entries.map((r) => r.path)).size).toBe(n);
    expect(
      snapshot.entries.every(
        (e) => e.path.length < 240 && e.path.endsWith(".pdf") && !e.path.includes("../"),
      ),
    ).toBe(true);
    if (n) expect(snapshot.entries[0]?.id).toBe(String(n - 1));
    expect(groups(snapshot.entries, true)).toHaveLength(Math.ceil(n / 500));
  },
);
it("retains repeated resources, empty chapters and version uncertainty", () => {
  const snapshot = plan(
    mapCourseSnapshot({
      courseId: "c",
      resources: [
        { id: "a", type: "folder" },
        { id: "b", type: "folder", parent_id: "a" },
        { id: "d", type: "folder" },
        { id: "r", parent_id: "a", name: "A", size: LIMIT, can_download: 0 },
        { id: "r", parent_id: "b", name: "A", url: "https://a.ai-augmented.com/?Signature=abc" },
      ],
    }),
  );
  expect(snapshot.folders).toHaveLength(3);
  expect(snapshot.entries).toHaveLength(2);
  expect(snapshot.entries[0]?.available).toBe(false);
  expect(JSON.stringify(snapshot)).not.toContain("Signature");
  expect(groups(snapshot.entries, true)).toHaveLength(2);
  const next = {
    ...snapshot,
    entries: [{ ...snapshot.entries[0]!, name: "B", size: 1, chapter: "b" }],
  };
  expect(compare(next, snapshot).missing).toHaveLength(1);
  expect(compare(next, snapshot).changes.get("r")).toEqual(["移动", "改名", "更新"]);
  expect(compare(snapshot, snapshot).changes.get("r")).toContain("待复核");
  expect(clean("CON.pdf")).toBe("_CON.pdf");
  expect(parseChapterNumber("Chapter XIV")?.segments).toEqual([14]);
});

it("keeps exact fits together and splits before crossing either limit", () => {
  expect(needsVolume(499, LIMIT - 7, 7)).toBe(false);
  expect(needsVolume(499, LIMIT - 7, 8)).toBe(true);
  expect(needsVolume(500, 1, 1)).toBe(true);
});

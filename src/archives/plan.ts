import type { CourseSnapshot, ResourceRecord } from "../course/types";
export type Change = "新增" | "更新" | "移动" | "改名" | "未变" | "待复核";
export interface Entry {
  id: string;
  stable: string;
  chapter: string | null;
  name: string;
  path: string;
  order: number;
  size?: number;
  modified?: string;
  revision?: string;
  available: boolean;
  kind: string;
}
export interface Snapshot {
  courseId: string;
  title: string;
  date: string;
  folders: { id: string; parent: string | null; path: string }[];
  entries: Entry[];
}
export function clean(s: string) {
  return (
    s
      .normalize("NFC")
      .replace(
        /https?:\/\/\S+|(?:bearer\s+|(?:token|signature|credential|accesskey|authorization)=)\S+/gi,
        "_",
      )
      .replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]/gu, "_")
      .trim()
      .replace(/[. ]+$/g, "")
      .replace(/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?=\.|$)/i, "_$1") || "未命名"
  );
}
function shorten(value: string, n: number) {
  let s = value.slice(0, n);
  if (/[\ud800-\udbff]$/.test(s)) s = s.slice(0, -1);
  return clean(s);
}
function numbered(i: number, n: number) {
  return String(i + 1).padStart(Math.max(2, String(n).length), "0") + " ";
}
function filename(r: ResourceRecord) {
  const name = clean(r.title);
  const ext = /\.[a-z\d]{1,12}$/i.exec(name)?.[0] ?? "";
  const inferred =
    r.kind === "pdf"
      ? ".pdf"
      : r.mimeType === "video/mp4"
        ? ".mp4"
        : r.mimeType?.includes("presentationml")
          ? ".pptx"
          : "";
  return shorten(ext ? name.slice(0, -ext.length) : name, 68) + (ext || inferred);
}
export function plan(course: CourseSnapshot): Snapshot {
  const folders: Snapshot["folders"] = [],
    entries: Entry[] = [];
  const root = shorten(clean(course.title), 36).replace(/^_Grace$/i, "_Grace 课程") + "/";
  const byChapter = new Map(course.chapters.map((c) => [c.id, c]));
  const byId = new Map(course.resources.map((r) => [r.id, r]));
  const seen = new Set<string>();
  function files(ids: string[], parent: string, chapter: string | null) {
    ids.forEach((id, i) => {
      const r = byId.get(id);
      if (!r) return;
      const revision = r.revision && /^[\w.-]{1,64}$/.test(r.revision) ? r.revision : undefined;
      const modified =
        r.modified && Number.isFinite(Date.parse(r.modified))
          ? new Date(r.modified).toISOString()
          : undefined;
      entries.push({
        id,
        stable: r.stableId ?? id,
        chapter,
        name: clean(r.title),
        order: r.sourceIndex,
        path: parent + numbered(i, ids.length) + filename(r),
        size: r.size,
        modified,
        revision,
        kind: r.kind,
        available:
          r.downloadAllowed !== false &&
          !!((r.url && r.downloadAllowed) || r.quoteId) &&
          !/\.m3u8(?:$|\?)/i.test(r.url ?? ""),
      });
    });
  }
  function walk(ids: string[], parent: string) {
    ids.forEach((id, i) => {
      if (seen.has(id)) return;
      seen.add(id);
      const c = byChapter.get(id);
      if (!c) return;
      const dir = parent + numbered(i, ids.length) + shorten(clean(c.title), 36) + "/";
      const path =
        dir.length <= 145
          ? dir
          : root + "深层目录 " + (folders.length + 1) + " " + shorten(clean(c.title), 32) + "/";
      folders.push({ id, parent: c.parentId, path });
      files(c.resourceIds, path, id);
      walk(c.childChapterIds, path);
    });
  }
  walk(course.rootChapterIds, root);
  walk(
    course.chapters.filter((c) => !seen.has(c.id)).map((c) => c.id),
    root,
  );
  files(course.orphanResourceIds, root + "其他资料/", null);
  return {
    courseId: course.courseId,
    title: clean(course.title),
    date: course.fetchedAt,
    entries,
    folders,
  };
}
export function compare(next: Snapshot, previous?: Snapshot) {
  const old = new Map(previous?.entries.map((e) => [e.id, e]));
  const changes = new Map<string, Change[]>();
  for (const e of next.entries) {
    const before = old.get(e.id);
    const diff: Change[] = [];
    if (!before || before.stable !== e.stable) diff.push("新增");
    else {
      old.delete(e.id);
      if (before.chapter !== e.chapter) diff.push("移动");
      if (before.name !== e.name) diff.push("改名");
      if (
        ["revision", "modified", "size"].some((k) => {
          const field = k as keyof Entry;
          return before[field] != null && e[field] != null && before[field] !== e[field];
        })
      )
        diff.push("更新");
      else if (!((e.revision && before.revision) || (e.modified && before.modified)))
        diff.push("待复核");
    }
    changes.set(e.id, diff.length ? diff : ["未变"]);
  }
  return { changes, missing: [...old.values()] };
}
export const LIMIT = 64 * 1024 * 1024;
export function needsVolume(count: number, bytes: number, next: number) {
  return count >= 500 || (bytes > 0 && (bytes >= LIMIT || bytes + next > LIMIT));
}
// Preview only. Unknown sizes are measured when the response arrives.
export function groups(entries: Entry[], zip: boolean) {
  const parts: Entry[][] = [];
  let bytes = 0;
  for (const e of entries) {
    const size = e.size ?? 0;
    if (!parts.length || !zip || needsVolume(parts.at(-1)!.length, bytes, size)) {
      parts.push([]);
      bytes = 0;
    }
    parts.at(-1)!.push(e);
    bytes += size;
  }
  return parts;
}

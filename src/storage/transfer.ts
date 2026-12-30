import { database, type PetiteGraceDB } from "./db";
import { parseAnnotationsImport } from "../annotations/service";
import pkg from "../../package.json";
const tables = [
  "annotations",
  "readingStates",
  "reviewItems",
  "settings",
  "exerciseStates",
] as const;
type Table = (typeof tables)[number];
type Data = { [K in Table]: PetiteGraceDB[K]["value"][] };
type Row = Record<string, unknown>;
const keys = {
  annotations: "id",
  readingStates: "documentId",
  reviewItems: "id",
  settings: "key",
  exerciseStates: "exerciseId",
};
const allowed =
  /^(?:theme|panelWidths|readerPreferences|archive|(?:index|jobs|stars|chapterOrderMode|chapterOrderOverrides):[\w.-]+|(?:marks|videoPosition):[\w.-]+:[\w.~:-]+)$/;
const forbidden =
  /prd-access-token|bearer\s+\S|https?:\/\/[^\s"]*\?|(?:token|signature|credential|accesskey|authorization)=|"(?:apiKey|token|url|authorization|cookie|__proto__|prototype|constructor)"\s*:/i;
function assert(ok: unknown): asserts ok {
  if (!ok) throw new Error("备份格式不受支持或含敏感字段");
}
function row(value: unknown): asserts value is Row {
  assert(value && typeof value === "object" && !Array.isArray(value));
}
function strings(v: Row, fields: string) {
  for (const f of fields.split(" ")) assert(typeof v[f] === "string");
}
function numbers(v: Row, fields: string) {
  for (const f of fields.split(" ")) assert(Number.isFinite(v[f]));
}
function ids(value: unknown) {
  assert(Array.isArray(value) && value.every((s) => typeof s === "string"));
}
function setting(key: string, v: unknown) {
  assert(allowed.test(key));
  if (key === "theme") return assert(v === "dark" || v === "light");
  if (key.startsWith("marks:")) {
    assert(Array.isArray(v));
    for (const mark of v) {
      row(mark);
      numbers(mark, "position");
      strings(mark, "note");
      assert(Number(mark.position) >= 0 && String(mark.note).length <= 500);
    }
    return;
  }
  if (key.startsWith("videoPosition:")) return assert(Number.isFinite(v));
  if (key.startsWith("chapterOrderMode:"))
    return assert(["local", "platform", "chapter-number"].includes(String(v)));
  if (key.startsWith("stars:")) return ids(v);
  if (key.startsWith("jobs:")) {
    assert(Array.isArray(v) && v.length <= 10);
    for (const job of v) {
      row(job);
      ids(job.selected);
      strings(job, "date");
      assert(Array.isArray(job.results));
      for (const result of job.results) {
        row(result);
        strings(result, "id time path phase");
        assert(
          !result.sha256 ||
            (typeof result.sha256 === "string" && /^[a-f0-9]{64}$/.test(result.sha256)),
        );
      }
    }
    return;
  }
  row(v);
  if (key === "panelWidths") return numbers(v, "left right");
  if (key === "readerPreferences") return numbers(v, "fontScale lineHeight");
  if (key === "archive") {
    strings(v, "exclude");
    return assert(["manifest", "zip", "excludeVideo"].every((k) => typeof v[k] === "boolean"));
  }
  if (key.startsWith("chapterOrderOverrides:")) return Object.values(v).forEach(ids);
  strings(v, "courseId title date");
  assert(key === "index:" + v.courseId && Array.isArray(v.entries) && Array.isArray(v.folders));
  for (const entry of v.entries) {
    row(entry);
    strings(entry, "id stable name path kind");
    numbers(entry, "order");
    assert(typeof entry.available === "boolean");
  }
  for (const folder of v.folders) {
    row(folder);
    strings(folder, "id path");
  }
}
export function checkBackup(text: string) {
  assert(text.length <= 32 * 1024 * 1024 && !forbidden.test(text));
  const parsed = JSON.parse(text) as unknown;
  row(parsed);
  assert(
    parsed.app === "petite-grace" &&
      parsed.format === 1 &&
      typeof parsed.version === "string" &&
      /^0\.[5-8]\.\d+(-(alpha|beta|rc)\.\d+)?$/.test(parsed.version),
  );
  assert(!forbidden.test(JSON.stringify(parsed)));
  const data = parsed.data;
  row(data);
  assert(Object.keys(data).length === tables.length);
  for (const table of tables) {
    const items = data[table];
    assert(Array.isArray(items) && items.length <= 50000);
    const seen = new Set();
    for (const item of items) {
      row(item);
      const id = item[keys[table]];
      assert(typeof id === "string" && id.length > 0 && !seen.has(id));
      seen.add(id);
      switch (table) {
        case "settings":
          setting(id, item.value);
          break;
        case "readingStates":
          numbers(item, "scale page relativeScroll");
          strings(item, "updatedAt");
          assert(
            ["single", "double"].includes(String(item.layout)) &&
              ["custom", "fit-width", "fit-page"].includes(String(item.zoomMode)),
          );
          break;
        case "reviewItems":
          strings(item, "front back createdAt updatedAt dueAt");
          numbers(item, "intervalDays easeFactor repetitions lapses");
          row(item.source);
          assert(["manual", "annotation", "exercise"].includes(String(item.source.type)));
          break;
        case "exerciseStates":
          strings(item, "resourceId userAnswer updatedAt");
          assert(["completed", "needsReview", "viewed"].every((k) => typeof item[k] === "boolean"));
          break;
      }
    }
  }
  data.annotations = parseAnnotationsImport(
    JSON.stringify({ app: parsed.app, annotations: data.annotations }),
  );
  return data as Data;
}
export async function backup() {
  const db = await database();
  const tx = db.transaction([...tables], "readonly");
  const data = Object.fromEntries(
    await Promise.all(tables.map(async (t) => [t, await tx.objectStore(t).getAll()])),
  );
  data.settings = data.settings.filter((s: { key: string }) => allowed.test(s.key));
  const text = JSON.stringify({ app: "petite-grace", format: 1, version: pkg.version, data });
  checkBackup(text);
  return text;
}
export async function transfer(text: string, apply = false) {
  const data = checkBackup(text);
  const db = await database();
  const tx = db.transaction([...tables], apply ? "readwrite" : "readonly");
  let conflicts = 0,
    added = 0;
  try {
    for (const table of tables) {
      const store = tx.objectStore(table);
      const existing = new Set(await store.getAllKeys());
      for (const item of data[table]) {
        const key = (item as unknown as Row)[keys[table]] as string;
        if (existing.has(key)) {
          conflicts++;
          continue;
        }
        if (apply) {
          assert(store.add);
          await store.add(item);
        }
        added++;
      }
    }
    await tx.done;
    return { added, conflicts };
  } catch (error) {
    try {
      tx.abort();
    } catch {}
    await tx.done.catch(() => {});
    throw error;
  }
}

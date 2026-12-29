import { useEffect, useState } from "preact/hooks";
import type { Snapshot } from "../archives/plan";
import type { Result } from "../archives/engine";
import { dbPromise } from "../storage/db";
import { formatBytes } from "../ui/format";
import type { ComponentChildren } from "preact";
export async function library() {
  const db = await dbPromise;
  const settings = new Map((await db.getAll("settings")).map((row) => [row.key, row.value]));
  const history = Array.from(settings)
    .flatMap(([key, rows]) =>
      key.startsWith("jobs:")
        ? (rows as { date: string; selected: string[]; results: Result[] }[]).map((row) => ({
            ...row,
            course: key.slice(5),
          }))
        : [],
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const files = Array.from(settings).flatMap(([key, value]) => {
    if (!key.startsWith("index:")) return [];
    const snapshot = value as Snapshot;
    const stars = new Set(settings.get("stars:" + snapshot.courseId) as string[] | undefined);
    const saved = new Map(
      history
        .filter((h) => h.course === snapshot.courseId)
        .reverse()
        .flatMap((h) => h.results.map((r) => [r.id, r] as const)),
    );
    return snapshot.entries.map((e) => ({
      ...e,
      course: snapshot.title,
      courseId: snapshot.courseId,
      star: stars.has(e.id),
      last: saved.get(e.id),
    }));
  });
  return { files, history };
}
export function Library({
  close,
  children,
  open,
  courseId,
}: {
  close: () => void;
  children?: ComponentChildren;
  open: (id: string) => void;
  courseId?: string;
}) {
  const [data, setData] = useState<Awaited<ReturnType<typeof library>>>();
  const [error, setError] = useState(false),
    [query, setQuery] = useState(""),
    [star, setStar] = useState(false),
    [limit, setLimit] = useState(100);
  useEffect(() => {
    void library()
      .then(setData)
      .catch(() => setError(true));
  }, []);
  const files = data?.files.filter(
    (e) => (!star || e.star) && e.path.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div class="pg-modal-backdrop">
      <section class="pg-archive" role="dialog" aria-label="本地资料库">
        <header>
          <h2>本地资料库</h2>
          <span>仅保存目录与记录</span>
          <button onClick={close}>关闭</button>
        </header>
        <fieldset>
          <input
            aria-label="搜索已索引课程"
            placeholder="搜索课程、章节或文件"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <label>
            <input type="checkbox" checked={star} onChange={() => setStar(!star)} />
            仅收藏
          </label>
        </fieldset>
        <div class="pg-files">
          {error ? (
            <p>无法读取本地资料。</p>
          ) : !files ? (
            <p>正在读取…</p>
          ) : !files.length ? (
            <p>没有匹配项。打开课程归档，选择「建立本地索引」。</p>
          ) : (
            files.slice(0, limit).map((e) => (
              <div>
                <label>{e.path}</label>
                <small>{formatBytes(e.size)}</small>
                <small>{e.last?.phase}</small>
                {courseId === e.courseId && <button onClick={() => open(e.id)}>打开</button>}
              </div>
            ))
          )}
          {files && files.length > limit && (
            <button onClick={() => setLimit(limit + 100)}>显示更多</button>
          )}
        </div>
        <details>
          <summary>下载记录 · {data?.history.length ?? 0}</summary>
          {data?.history.map((h) => (
            <details>
              <summary>
                {h.date} · 已送存 {h.results.filter((r) => r.sha256).length} / {h.selected.length}
              </summary>
              {h.results.map((r) => (
                <p style="overflow-wrap:anywhere">
                  {r.phase} · {r.path}
                  <br />
                  {r.sha256}
                </p>
              ))}
            </details>
          ))}
        </details>
        {children}
      </section>
    </div>
  );
}

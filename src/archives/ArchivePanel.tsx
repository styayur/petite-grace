import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CourseAdapter, CourseSnapshot } from "../course/types";
import { settingsRepository as store } from "../storage/repositories";
import { formatBytes as fmt } from "../ui/format";
import { saveBlob } from "../downloads/queue";
import { ArchiveRun, type Result, type Event } from "./engine";
import { plan, compare, groups, type Snapshot, type Entry, LIMIT } from "./plan";

interface History {
  selected: string[];
  results: Result[];
  date: string;
}
type DirectoryWindow = Window & { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> };
const chooseDirectory = (window as DirectoryWindow).showDirectoryPicker;
const defaults = { zip: true, manifest: true, excludeVideo: false, exclude: "" };
export function ArchivePanel({
  adapter,
  course,
  current,
  only,
  close,
  refresh,
}: {
  adapter: CourseAdapter;
  course: CourseSnapshot;
  current: string | null;
  only: string;
  close: () => void;
  refresh: () => Promise<void>;
}) {
  const snapshot = useMemo(() => plan(course), [course]);
  const key = course.courseId;
  const [previous, setPrevious] = useState<Snapshot>();
  const [history, setHistory] = useState<History[]>([]);
  const [prefs, setPrefs] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [selected, select] = useState(new Set(only ? [only] : snapshot.entries.map((e) => e.id)));
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState(""),
    [change, setChange] = useState("");
  const [minimum, setMinimum] = useState(""),
    [since, setSince] = useState(""),
    [limit, setLimit] = useState(100);
  const [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [event, setEvent] = useState<Event>();
  const run = useRef<ArchiveRun>();
  const [dir, setDir] = useState(false);
  const [stars, setStars] = useState<string[]>([]);
  const [chapter, setChapter] = useState("");
  const [targets, setTargets] = useState<Entry[]>([]);
  const [paused, setPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const { changes, missing } = useMemo(() => compare(snapshot, previous), [snapshot, previous]);
  useEffect(() => {
    Promise.all([
      store.get<Snapshot | undefined>("index:" + key, undefined),
      store.get<History[]>("jobs:" + key, []),
      store.get("archive", defaults),
      store.get<string[]>("stars:" + key, []),
    ])
      .then(([index, history, preferences, favorites]) => {
        setPrevious(index);
        setHistory(history);
        setPrefs(preferences);
        setStars(favorites);
        setReady(true);
      })
      .catch(() => setErr("本地记录无法读取，请检查浏览器存储权限。"));
    return () => run.current?.cancel();
  }, [key]);
  const children = useMemo(() => {
    const ids = new Set([chapter]);
    for (const c of snapshot.folders) if (c.parent && ids.has(c.parent)) ids.add(c.id);
    return ids;
  }, [chapter, snapshot]);
  const visible = useMemo(() => {
    const extensions = prefs.exclude
      .toLowerCase()
      .split(/[,，\s]+/)
      .filter(Boolean)
      .map((s) => s.replace(/^\./, ""));
    return snapshot.entries.filter(
      (e) =>
        (!chapter || children.has(e.chapter ?? "")) &&
        (!prefs.excludeVideo || e.kind !== "video") &&
        !extensions.some((ext) => e.path.toLowerCase().endsWith("." + ext)) &&
        (!kind || kind === e.kind) &&
        (!minimum || (e.size != null && e.size >= Number(minimum) * 1048576)) &&
        (!since || (e.modified && e.modified >= since)) &&
        (!change ||
          (change === "收藏"
            ? stars.includes(e.id)
            : changes
                .get(e.id)
                ?.some(
                  (v) =>
                    v === change ||
                    (change === "变动" && ["更新", "新增", "改名", "移动"].includes(v)),
                ))) &&
        e.path.toLowerCase().includes(query.toLowerCase()),
    );
  }, [snapshot, query, kind, minimum, since, change, stars, prefs, changes, chapter, children]);
  const chooseChapter = () => {
    update(visible.map((e) => e.id));
    setChapter("");
  };
  const chosen = visible.filter((e) => selected.has(e.id));
  const streaming = dir && !prefs.zip && !!chooseDirectory;
  const eligible = chosen.filter((e) => e.available && (streaming || (e.size ?? 0) <= LIMIT));
  const total = eligible.reduce((a, e) => a + (e.size ?? 0), 0);
  const unknown = eligible.filter((e) => e.size == null).length;
  const update = (ids: string[], mode: "add" | "remove" | "invert" = "add") => {
    const next = new Set(selected);
    for (const id of ids)
      if (mode === "remove" || (mode === "invert" && next.has(id))) next.delete(id);
      else next.add(id);
    select(next);
  };
  const changePrefs = (patch: Partial<typeof defaults>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    void store.put("archive", next).catch(() => setErr("设置保存失败"));
  };
  const toggleStar = async (id: string) => {
    const next = stars.includes(id) ? stars.filter((x) => x !== id) : [...stars, id];
    await store.put("stars:" + key, next);
    setStars(next);
  };
  const begin = async (entries: Entry[]) => {
    if (run.current || busy || !entries.length) return;
    const runner = (run.current = new ArchiveRun());
    setBusy(true);
    setPaused(false);
    setErr("");
    setEvent(undefined);
    setTargets(entries);
    try {
      const folder = dir && chooseDirectory ? await chooseDirectory.call(window) : null;
      const createWriter = async (name: string) => {
        if (!folder) throw new Error();
        try {
          await folder.getFileHandle(name);
          throw new DOMException("文件已存在", "InvalidModificationError");
        } catch (error) {
          if ((error as Error).name !== "NotFoundError") throw error;
        }
        const handle = await folder.getFileHandle(name, { create: true });
        const removeEmpty = async () => {
          const current = await folder.getFileHandle(name);
          if ((await current.isSameEntry(handle)) && (await current.getFile()).size === 0)
            await folder.removeEntry(name);
        };
        try {
          const writer = await handle.createWritable();
          return new WritableStream<Uint8Array>({
            write: (chunk) => writer.write(chunk as Uint8Array<ArrayBuffer>),
            close: () => writer.close(),
            abort: async () => {
              await writer.abort().catch(() => {});
              await removeEmpty().catch(() => {});
            },
          });
        } catch (error) {
          await removeEmpty().catch(() => {});
          throw error;
        }
      };
      const execute = async () => {
        const resources = new Map(course.resources.map((r) => [r.id, r]));
        const date = new Date().toISOString();
        const selected = entries.map((e) => e.id);
        const prior = await store.get<History[]>("jobs:" + key, []);
        const persist = async (results: Result[]) => {
          const next = [{ selected, results: [...results], date }, ...prior].slice(0, 10);
          await store.put("jobs:" + key, next);
          setHistory(next);
        };
        await persist([]);
        await runner.run({
          snapshot,
          changes,
          entries,
          zip: prefs.zip,
          manifest: prefs.manifest,
          open: async (e, signal) => {
            const r = resources.get(e.id)!;
            if (!adapter.openDownload) throw new Error("当前环境无法下载");
            return adapter.openDownload(r, signal);
          },
          createWriter: folder ? createWriter : undefined,
          save: async (name, blob) => {
            if (!folder) {
              saveBlob(blob, name);
              return false;
            }
            await blob.stream().pipeTo(await createWriter(name));
            return true;
          },
          notify: setEvent,
          persist,
        });
      };
      if (navigator.locks)
        await navigator.locks.request(
          "petite-grace:" + key,
          { ifAvailable: true },
          async (lock) => {
            if (lock) await execute();
            else setErr("另一个标签页正在处理此课程");
          },
        );
      else await execute();
    } catch (reason) {
      setErr(
        (reason as Error).name === "AbortError"
          ? "已取消保存"
          : "无法建立任务，请检查存储与文件权限",
      );
    } finally {
      setBusy(false);
      setPaused(false);
      run.current = undefined;
    }
  };
  const results = event?.results ?? [];
  const success = results.filter((r) => r.sha256).length;
  const latest = history[0];
  const completed = new Map(latest?.results.filter((r) => r.sha256).map((r) => [r.id, r]));
  const failed = new Set(latest?.results.filter((r) => !r.sha256).map((r) => r.id));
  const requested = new Set(latest?.selected);
  const remaining = snapshot.entries.filter((e) => {
    const r = completed.get(e.id);
    return (
      requested.has(e.id) &&
      e.available &&
      (!r || e.revision !== r.revision || e.modified !== r.modified || e.path !== r.path)
    );
  });
  const retriable = remaining.filter((e) => failed.has(e.id));
  const saveIndex = async () => {
    setSaving(true);
    try {
      await store.put("index:" + key, snapshot);
      setPrevious(snapshot);
    } catch {
      setErr("索引未保存，旧快照保留");
    } finally {
      setSaving(false);
    }
  };
  const expected = targets.reduce((sum, e) => sum + (e.size ?? 0), 0);
  const uncertain = targets.some((e) => e.size == null);
  const eta =
    event && event.average > 0 && !uncertain && expected > event.loaded && event.phase === "下载中"
      ? Math.ceil((expected - event.loaded) / event.average)
      : null;
  const summary = event && (
    <div class="pg-transfer" role="status">
      <strong>
        {event.phase}　{event.reason}
      </strong>
      <div>{event.entry?.path}</div>
      <div>
        已处理 {results.length} / {targets.length}　成功打包或送存 {success}　失败{" "}
        {results.length - success}　跳过 {chosen.length - eligible.length}　剩余{" "}
        {targets.length - results.length}
      </div>
      <div>
        {event.transferred > event.loaded && "含重试传输 " + fmt(event.transferred) + "　"}
        {fmt(event.loaded)} / {uncertain ? "总量未知" : fmt(expected)}　{fmt(event.speed)}/s　平滑{" "}
        {fmt(event.average)}/s　耗时 {Math.round(event.seconds)} 秒　
        {eta
          ? "预计剩余 " +
            eta +
            " 秒 · 约 " +
            new Date(Date.now() + eta * 1000).toLocaleTimeString() +
            " 完成"
          : busy
            ? "正在估算"
            : ""}
      </div>
      {!busy && results.some((r) => !r.sha256) && (
        <details>
          <summary>失败详情</summary>
          {results
            .filter((r) => !r.sha256)
            .map((r) => (
              <p>
                {r.path} · {r.phase}
              </p>
            ))}
        </details>
      )}
    </div>
  );
  return (
    <div class="pg-modal-backdrop">
      <section
        class="pg-archive"
        role="dialog"
        aria-label="课程归档"
        onKeyDown={(e) => {
          if (e.ctrlKey && e.key === "a" && !(e.target instanceof HTMLInputElement) && !busy) {
            e.preventDefault();
            update(visible.map((e) => e.id));
          }
          if (e.ctrlKey && e.key === "Enter" && ready && !busy) void begin(eligible);
        }}
      >
        <header>
          <h2>课程归档</h2>
          <span>{snapshot.title}</span>
          <button class="pg-button" onClick={close}>
            关闭
          </button>
        </header>
        {err && <p role="alert">{err}</p>}
        <fieldset disabled={!ready || busy}>
          <input
            aria-label="文件名搜索"
            placeholder="搜索文件或章节"
            value={query}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          <select
            aria-label="章节筛选"
            value={chapter}
            onChange={(e) => setChapter(e.currentTarget.value)}
          >
            <option value="">全部章节</option>
            {snapshot.folders.map((c) => (
              <option value={c.id}>{c.path}</option>
            ))}
          </select>
          <select
            aria-label="资源类型"
            value={kind}
            onChange={(e) => setKind(e.currentTarget.value)}
          >
            <option value="">全部格式</option>
            {Array.from(new Set(snapshot.entries.map((e) => e.kind))).map((k) => (
              <option>{k}</option>
            ))}
          </select>
          <select
            aria-label="变化筛选"
            value={change}
            onChange={(e) => setChange(e.currentTarget.value)}
          >
            <option value="">全部状态</option>
            {["新增", "更新", "移动", "改名", "变动", "待复核", "收藏"].map((k) => (
              <option>{k}</option>
            ))}
          </select>
          <button onClick={() => void saveIndex()} disabled={saving}>
            {previous ? "更新本地快照" : "建立本地索引"}
          </button>
          <button onClick={() => void refresh().catch(() => setErr("刷新失败，保留上次快照"))}>
            刷新目录
          </button>
        </fieldset>
        <details>
          <summary>筛选与保存选项</summary>
          <fieldset disabled={busy}>
            <label>
              至少 MB{" "}
              <input
                type="number"
                min="0"
                value={minimum}
                onInput={(e) => setMinimum(e.currentTarget.value)}
              />
            </label>
            <label>
              更新自{" "}
              <input type="date" value={since} onInput={(e) => setSince(e.currentTarget.value)} />
            </label>
            <input
              placeholder="排除扩展名，如 mp4,zip"
              value={prefs.exclude}
              onInput={(e) => changePrefs({ exclude: e.currentTarget.value })}
            />
            <label>
              <input
                type="checkbox"
                checked={prefs.excludeVideo}
                onChange={() => changePrefs({ excludeVideo: !prefs.excludeVideo })}
              />
              排除视频
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefs.manifest}
                onChange={() => changePrefs({ manifest: !prefs.manifest })}
              />
              ZIP 附清单
            </label>
            {chooseDirectory && (
              <label>
                <input type="checkbox" checked={dir} onChange={() => setDir(!dir)} />
                选择保存目录
              </label>
            )}
          </fieldset>
        </details>
        {missing.length > 0 && (
          <details>
            <summary>本次未检出 {missing.length} 项，请复核</summary>
            {missing.map((e) => (
              <div>{e.path}</div>
            ))}
          </details>
        )}
        <fieldset disabled={busy}>
          <button
            onClick={() => {
              setChapter("");
              select(new Set(snapshot.entries.map((e) => e.id)));
            }}
          >
            全课程
          </button>
          <button
            disabled={!current}
            onClick={() => {
              setChapter(current!);
              select(new Set(snapshot.entries.map((e) => e.id)));
            }}
          >
            当前章节
          </button>
          {chapter && <button onClick={chooseChapter}>加入本章并返回全部</button>}
          <button onClick={() => update(visible.map((e) => e.id))}>全选</button>
          <button
            onClick={() =>
              update(
                visible.map((e) => e.id),
                "invert",
              )
            }
          >
            反选
          </button>
          <button onClick={() => select(new Set())}>清空</button>
          <span>按当前筛选下载 · {visible.length} 项</span>
        </fieldset>
        <div class="pg-files">
          {visible.slice(0, limit).map((e) => (
            <div key={e.id}>
              <label>
                <input
                  disabled={busy}
                  type="checkbox"
                  checked={selected.has(e.id)}
                  onChange={() => update([e.id], "invert")}
                />
                {e.path}
              </label>
              <small>
                {!e.available
                  ? "不可下载"
                  : !streaming && (e.size ?? 0) > LIMIT
                    ? "超过 64 MiB"
                    : changes.get(e.id)?.join(" · ")}
              </small>
              <small>{fmt(e.size)}</small>
              <button onClick={() => void toggleStar(e.id).catch(() => setErr("收藏未保存"))}>
                {stars.includes(e.id) ? "取消收藏" : "收藏"}
              </button>
            </div>
          ))}
          {limit < visible.length && (
            <button onClick={() => setLimit(limit + 100)}>显示更多</button>
          )}
          {!visible.length && <p>未找到匹配的资源</p>}
        </div>
        <div>
          已选 {chosen.length}　可尝试 {eligible.length}　不可下载 {chosen.length - eligible.length}
          　已知 {fmt(total)}　大小未知 {unknown}　
          {prefs.zip && unknown
            ? "按实际大小分卷"
            : "预计 " + groups(eligible, prefs.zip).length + (prefs.zip ? " 卷" : " 个文件")}
        </div>
        {summary}
        {latest && !busy && (
          <details>
            <summary>
              最近任务 · {latest.date.slice(0, 10)} · {latest.results.length}/
              {latest.selected.length}
            </summary>
            {history.map((h) => (
              <p>
                {h.date} · {h.results.filter((r) => r.sha256).length} 项已送存
              </p>
            ))}
          </details>
        )}
        <footer>
          {!busy ? (
            <>
              <select
                aria-label="下载方式"
                value={prefs.zip ? "ZIP" : "原文件"}
                onChange={(e) => changePrefs({ zip: e.currentTarget.value === "ZIP" })}
              >
                <option>ZIP</option>
                <option>原文件</option>
              </select>
              {remaining.length > 0 && (
                <button onClick={() => void begin(remaining)}>恢复未完成项</button>
              )}
              {retriable.length > 0 && (
                <button onClick={() => void begin(retriable)}>仅重试失败项</button>
              )}
              <button
                class="pg-button pg-button-primary"
                disabled={!adapter.openDownload || !eligible.length || !ready}
                onClick={() => void begin(eligible)}
              >
                开始下载
              </button>
            </>
          ) : (
            <>
              <button
                disabled={event?.phase === "保存中"}
                onClick={() => {
                  if (paused) run.current?.continue();
                  else run.current?.pause();
                  setPaused(!paused);
                }}
              >
                {paused ? "继续" : "暂停"}
              </button>
              <button onClick={() => run.current?.cancel()}>取消任务</button>
            </>
          )}
        </footer>
        <small>
          ZIP 和浏览器下载单文件上限 64
          MiB。大文件可选原文件并指定目录。关闭会中断当前卷，请核对下载记录。
        </small>
      </section>
    </div>
  );
}

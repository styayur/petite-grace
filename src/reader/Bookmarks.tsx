import { useState, useEffect } from "preact/hooks";
import { settingsRepository } from "../storage/repositories";
export type Mark = { position: number; note: string };
export function Bookmarks({
  id,
  video = false,
  position,
  jump,
}: {
  id: string;
  video?: boolean;
  position: () => number;
  jump: (n: number) => void;
}) {
  const [marks, setMarks] = useState<Mark[]>([]),
    [open, setOpen] = useState(false),
    [note, setNote] = useState(""),
    [error, setError] = useState(false),
    [ready, setReady] = useState(false);
  const key = "marks:" + id;
  useEffect(() => {
    let active = true;
    settingsRepository
      .get<Mark[]>(key, [])
      .then((data) => {
        if (active) {
          setMarks(data);
          setReady(true);
        }
      })
      .catch(() => setError(true));
    return () => {
      active = false;
    };
  }, [key]);
  async function save(next: Mark[]) {
    setReady(false);
    try {
      await settingsRepository.put(key, next);
      setMarks(next);
      setNote("");
      setError(false);
    } catch {
      setError(true);
    } finally {
      setReady(true);
    }
  }
  const title = video ? "时间戳笔记" : "书签";
  return (
    <div
      class="pg-marks"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          setOpen(false);
        }
      }}
    >
      <button class="pg-button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
      </button>
      {open && (
        <section aria-label={title}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = position();
              if (ready && Number.isFinite(n))
                void save(
                  [...marks, { position: n, note: note.trim() }].sort(
                    (a, b) => a.position - b.position,
                  ),
                );
            }}
          >
            <input
              value={note}
              onInput={(e) => setNote(e.currentTarget.value)}
              maxLength={500}
              aria-label="书签备注"
              placeholder="备注（选填）"
            />
            <button disabled={!ready} class="pg-button">
              添加
            </button>
          </form>
          {error && <p role="alert">书签存储失败</p>}
          {marks.map((m, i) => (
            <div>
              <button
                class="pg-button"
                onClick={() => {
                  jump(m.position);
                  setOpen(false);
                }}
              >
                {video
                  ? Math.floor(m.position / 60) +
                    ":" +
                    String(Math.floor(m.position % 60)).padStart(2, "0")
                  : "第 " + m.position + " 页"}
                　{m.note}
              </button>
              <button
                disabled={!ready}
                class="pg-button"
                onClick={() => void save(marks.filter((_, index) => index !== i))}
              >
                移除
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

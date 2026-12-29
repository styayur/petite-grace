import { useState, useLayoutEffect, useRef } from "preact/hooks";
import { validKey } from "../runtime/keys";
export type Action = "library" | "archive" | "workspace" | "search" | "review" | "settings";
export function Palette({
  course,
  launch,
  close,
  binding,
  change,
}: {
  course: boolean;
  launch: (action: Action) => void;
  close: () => void;
  binding: string;
  change: (k: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(""),
    [index, setIndex] = useState(0);
  const [settings, setSettings] = useState(false),
    [letter, setLetter] = useState(binding);
  useLayoutEffect(() => {
    input.current?.focus();
  }, [settings]);
  const commands: [Action, string, string][] = [];
  if (course)
    commands.push(
      ["workspace", "打开学习工作区", "课程目录 · 阅读与笔记"],
      ["archive", "下载与归档", "全课程 · 章节 · 增量"],
      ["search", "搜索当前课程", "章节与资源"],
    );
  commands.push(
    ["library", "本地资料库", "收藏 · 下载记录"],
    ["review", "复习卡片", "本机记录"],
    ["settings", "快捷键与帮助", "设置"],
  );
  const items = commands.filter((c) =>
    c.join(" ").toLowerCase().includes(query.toLowerCase().trim()),
  );
  function run(action: Action) {
    if (action === "settings") setSettings(true);
    else launch(action);
  }
  return (
    <section
      class="pg-palette"
      aria-label="命令面板"
      onKeyDown={(e) => {
        if (e.isComposing || e.repeat) return;
        if (e.key === "Escape") {
          e.preventDefault();
          if (settings) setSettings(false);
          else close();
        }
        if (e.ctrlKey && e.key === "k") {
          e.preventDefault();
          input.current?.focus();
        }
        if (settings || e.target !== input.current || !items.length) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          setIndex((index + (e.key === "ArrowUp" ? -1 : 1) + items.length) % items.length);
        }
        if (e.key === "Enter" || (e.key === " " && !query)) {
          e.preventDefault();
          run(items[index]![0]);
        }
      }}
    >
      <header>
        <strong>Petite Grace</strong>
        <button onClick={close}>关闭　Esc</button>
      </header>
      {settings ? (
        <div class="pg-help">
          <h3>快捷键与帮助</h3>
          <p>
            Petite Grace {__APP_VERSION__} ·{" "}
            {document.getElementById("petite-grace-root")?.dataset.runtime}
          </p>
          <label>
            命令面板　Alt +{" "}
            <input
              aria-label="快捷键字母"
              maxLength={1}
              value={letter}
              onInput={(e) => setLetter(e.currentTarget.value.toUpperCase())}
            />
          </label>
          <p>加 Shift 直接进入工作区。方向键选择，回车确认，Esc 返回。输入文字时快捷键暂停。</p>
          {!validKey(letter) && <p role="alert">请使用单个英文字母，避开浏览器快捷键 D、E、F。</p>}
          <button
            disabled={!validKey(letter)}
            onClick={() => {
              change(letter);
              close();
            }}
          >
            保存
          </button>
          <button onClick={() => setLetter("G")}>恢复默认</button>
        </div>
      ) : (
        <>
          <input
            ref={input}
            aria-label="搜索命令"
            placeholder="搜索命令…"
            value={query}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setIndex(0);
            }}
          />
          {items.map(([action, title, hint], i) => (
            <button
              class="pg-command"
              data-current={index === i}
              key={action}
              onClick={() => run(action)}
            >
              <span>{title}</span>
              <small>{hint}</small>
            </button>
          ))}
          {!items.length && <p>没有匹配的命令</p>}
          <footer>↑ ↓　选择　　 Enter　打开　　 Alt + Shift + {binding}　工作区</footer>
        </>
      )}
    </section>
  );
}

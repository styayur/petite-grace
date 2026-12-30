import { render } from "preact";
import { App } from "../app/App";
import { XiaoyaApiClient } from "../platform/xiaoya/api";
import { isXiaoyaHost, isXiaoyaCoursePage } from "../platform/xiaoya/detect";
import { Palette, type Action } from "../ui/Palette";
import { sessionKeys } from "../ai/config-store";
import { getKey, shortcut } from "./keys";
import css from "../ui/base.css?inline";

export function start(kind: "userscript" | "extension" = "userscript") {
  if (window !== window.top || !isXiaoyaHost(location.hostname) || location.protocol !== "https:")
    return;
  const id = "petite-grace-root";
  const existing = document.getElementById(id);
  const registry = globalThis as typeof globalThis & { __petiteGraceLoaded?: Set<string> };
  const loaded = (registry.__petiteGraceLoaded ??= new Set<string>());
  if (loaded.has(kind)) return;
  loaded.add(kind);
  const owner = () => document.getElementById(id);
  function claim() {
    const old = owner();
    if (old && old !== host) {
      if (old.dataset.view && old.matches(":focus-within")) return false;
      old.removeAttribute("id");
    }
    host.id = id;
    if (!host.isConnected) document.documentElement.append(host);
    return true;
  }
  const host = document.createElement("div");
  host.dataset.runtime = kind;
  host.dataset.version = __APP_VERSION__;
  host.style.display = "contents";
  if (!existing || kind === "extension" || existing.dataset.runtime !== "extension") claim();
  const shadow = host.attachShadow({ mode: "closed" });
  const dialog = document.createElement("dialog");
  const root = document.createElement("div");
  const style = document.createElement("style");
  style.textContent = css;
  dialog.append(root);
  shadow.append(style, dialog);
  let adapter: XiaoyaApiClient | undefined,
    route = "",
    binding = getKey();
  let focus: HTMLElement | null = null;
  function close() {
    sessionKeys.clear();
    render(null, root);
    adapter?.dispose();
    adapter = undefined;
    dialog.close();
    delete host.dataset.view;
    focus?.focus({ preventScroll: true });
    focus = null;
  }
  function refresh() {
    if (adapter && (route !== location.href || adapter.sessionChanged())) {
      sessionKeys.clear();
      close();
    }
  }
  function show(view: "palette" | Action) {
    refresh();
    if (view === "palette" && host.dataset.view === "palette") {
      close();
      return;
    }
    if (!dialog.open) {
      focus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    }
    route = location.href;
    adapter ??= new XiaoyaApiClient();
    host.dataset.view = view;
    dialog.className = view === "palette" ? "pg-popup" : "pg-full";
    const course = isXiaoyaCoursePage(location);
    if (view === "palette") {
      render(
        <Palette
          course={course}
          launch={show}
          close={close}
          binding={binding}
          change={(key) => {
            binding = key;
            try {
              localStorage.setItem("pg-shortcut", key);
            } catch {}
          }}
        />,
        root,
      );
    } else {
      render(<App adapter={adapter} initialAction={view} onClose={close} />, root);
      root.querySelector<HTMLElement>(".pg-shell")?.focus({ preventScroll: true });
    }
  }
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });
  function keydown(event: KeyboardEvent) {
    if (!event.isTrusted || event.defaultPrevented) return;
    if (owner() !== host) {
      if (owner() || !claim()) return;
    }
    const view = shortcut(event, binding, dialog.open);
    if (!view) return;
    event.preventDefault();
    show(view);
  }
  const nav = (window as Window & { navigation?: EventTarget }).navigation;
  nav?.addEventListener("currententrychange", refresh);
  window.addEventListener("keydown", keydown);
  window.addEventListener("focus", refresh);
  window.addEventListener("popstate", refresh);
  window.addEventListener("pagehide", close);
  function activate(view: "workspace" | "palette" = "palette") {
    if (!claim()) {
      window.alert("请先关闭另一端的工作区。");
      return;
    }
    if (!dialog.open) show(view);
  }
  return { activate, close };
}

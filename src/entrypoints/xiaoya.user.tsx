import { render } from "preact";
import { useState } from "preact/hooks";
import { App } from "../app/App";
import { isXiaoyaCoursePage } from "../platform/xiaoya/detect";
import { XiaoyaApiClient } from "../platform/xiaoya/api";
import { MiniPanel } from "../ui/MiniPanel";
import baseStyles from "../ui/base.css?inline";

const HOST_ID = "petite-grace-root";

function Launcher({ adapter }: { adapter: XiaoyaApiClient }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <App adapter={adapter} onClose={() => setOpen(false)} />
  ) : (
    <MiniPanel
      courseTitle={null}
      resourceTitle={null}
      status="打开课程"
      onOpen={() => setOpen(true)}
    />
  );
}
if (window.top === window && !document.getElementById(HOST_ID)) {
  const host = document.createElement("div");
  host.id = HOST_ID;
  document.documentElement.append(host);
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = baseStyles;
  const root = document.createElement("div");
  shadow.append(style, root);
  let adapter: XiaoyaApiClient | undefined;
  let route: string | undefined;
  function refresh() {
    if (adapter && !adapter.sessionChanged() && route === location.pathname) return;
    render(null, root);
    adapter?.dispose();
    adapter = undefined;
    route = location.pathname;
    if (isXiaoyaCoursePage(location)) {
      adapter = new XiaoyaApiClient();
      render(<Launcher adapter={adapter} />, root);
    }
  }
  refresh();
  const nav = (window as Window & { navigation?: EventTarget }).navigation;
  nav?.addEventListener("currententrychange", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("popstate", refresh);
  window.addEventListener("pagehide", () => {
    render(null, root);
    adapter?.dispose();
    adapter = undefined;
  });
}

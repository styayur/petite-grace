import { start } from "../runtime/start";
declare const GM_registerMenuCommand: undefined | ((label: string, action: () => void) => void);
const runtime = start();
if (runtime && typeof GM_registerMenuCommand === "function")
  GM_registerMenuCommand("Petite Grace · 命令面板", () => runtime.show("palette"));

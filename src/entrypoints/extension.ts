import { start } from "../runtime/start";
import { accepts } from "../runtime/messages";
declare const chrome: {
  runtime: {
    id: string;
    onMessage: {
      addListener: (
        receive: (
          m: unknown,
          s: { id?: string; url?: string; tab?: unknown },
          reply: (msg: boolean) => void,
        ) => void,
      ) => void;
    };
  };
};
const runtime = start("extension");
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!runtime || !accepts(message, sender, chrome.runtime.id)) return;
  runtime.activate((message as { type: string }).type === "pg.workspace" ? "workspace" : "palette");
  reply(true);
});

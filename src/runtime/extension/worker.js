// Only the browser toolbar can initiate a message. Only the toolbar preference is read.
importScripts("settings.js");
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id == null) return;
  const tabId = tab.id;
  try {
    const opened = await chrome.tabs.sendMessage(
      tabId,
      {
        type:
          (await toolbarPreference().catch(() => "palette")) === "workspace"
            ? "pg.workspace"
            : "pg.open",
      },
      { frameId: 0 },
    );
    if (!opened) throw new Error();
    await chrome.action.setBadgeText({ tabId, text: "" });
  } catch {
    await chrome.action.setBadgeText({ tabId, text: "?" }).catch(() => {});
    await chrome.action.setTitle({ tabId, title: "打开小雅页面并刷新后重试" }).catch(() => {});
  }
});

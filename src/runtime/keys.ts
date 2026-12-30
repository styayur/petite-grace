export function validKey(key: string) {
  return /^[A-Z]$/.test(key) && !"DEF".includes(key);
}
export function shortcut(event: KeyboardEvent, key: string, inside = false) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    !event.altKey ||
    event.code !== "Key" + key ||
    event.getModifierState("AltGraph")
  )
    return;
  if (
    !inside &&
    event
      .composedPath()
      .some(
        (t) =>
          t instanceof HTMLElement &&
          (t.isContentEditable ||
            t.matches("input,textarea,select,[contenteditable],[role=textbox]")),
      )
  )
    return;
  return event.shiftKey ? "workspace" : "palette";
}
export function getKey() {
  try {
    const k = localStorage.getItem("pg-shortcut");
    if (k && validKey(k)) return k;
  } catch {}
  return "G";
}

export function accepts(
  message: unknown,
  sender: { id?: string; url?: string; tab?: unknown },
  id: string,
) {
  return (
    !!message &&
    typeof message === "object" &&
    Object.keys(message).length === 1 &&
    Object.hasOwn(message, "type") &&
    ["pg.open", "pg.workspace"].some((type) => (message as { type: unknown }).type === type) &&
    sender.id === id &&
    !sender.tab &&
    (!sender.url || sender.url === "chrome-extension://" + id + "/worker.js")
  );
}

import { expect, it } from "vitest";
import { validKey, shortcut } from "../../src/runtime/keys";
it("ignores IME, modifier conflicts and auto-repeat", () => {
  for (const opt of [{ repeat: true }, { isComposing: true }, { metaKey: true }, { ctrlKey: true }])
    expect(
      shortcut(new KeyboardEvent("keydown", { code: "KeyG", altKey: true, ...opt }), "G"),
    ).toBeUndefined();
  expect(validKey("D")).toBe(false);
  expect(
    shortcut(new KeyboardEvent("keydown", { code: "KeyP", altKey: true, shiftKey: true }), "P"),
  ).toBe("workspace");
});

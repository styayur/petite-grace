import { it, expect, vi } from "vitest";
import { alignPage } from "../../src/reader/progress";
it("aligns to the reader viewport and remembers the clamped scroll position", () => {
  const root = document.createElement("div"),
    target = document.createElement("div");
  root.scrollTop = 100;
  root.getBoundingClientRect = () => new DOMRect(0, 180, 640, 400);
  target.getBoundingClientRect = () => new DOMRect(0, 580, 200, 200);
  root.scrollTo = vi.fn(() => {
    root.scrollTop = 450;
  });
  expect(alignPage(root, target)).toBe(450);
  expect(root.scrollTo).toHaveBeenCalledWith({ top: 488, behavior: "instant" });
});

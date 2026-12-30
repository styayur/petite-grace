import { it, expect } from "vitest";
import { chromeVersion } from "../../src/runtime/version";
import { accepts } from "../../src/runtime/messages";
it("orders Chrome versions across prereleases and patch boundaries", () => {
  const versions = [
    "0.7.0",
    "0.8.0-alpha.1",
    "0.8.0-alpha.19999",
    "0.8.0-beta.1",
    "0.8.0-rc.1",
    "0.8.0",
    "0.8.1-alpha.1",
  ].map((v) =>
    chromeVersion(v)
      .split(".")
      .reduce((n, s) => n * 65536 + Number(s), 0),
  );
  expect(versions.every((n, i) => i === 0 || n > versions[i - 1]!)).toBe(true);
  for (const v of ["1.0.0", "0.1.1-rc.20000", "0.65536.1", "0.3.4-beta.0", "0.02.0"])
    expect(() => chromeVersion(v)).toThrow();
});
it("accepts only scoped extension requests from the packaged worker", () => {
  const sender = { id: "test", url: "chrome-extension://test/worker.js" };
  expect(accepts({ type: "pg.open" }, sender, "test")).toBe(true);
  for (const s of [
    { ...sender, tab: {} },
    { ...sender, id: "x" },
    { ...sender, url: "https://example.org" },
  ])
    expect(accepts({ type: "pg.open" }, s, "test")).toBe(false);
  expect(accepts({ type: "pg.open", url: "https://example.org" }, sender, "test")).toBe(false);
});

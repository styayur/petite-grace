import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
it("keeps course models, rendering and learning tools independent of platform adapters", () => {
  for (const dir of ["course", "reader", "ai", "annotations", "review", "archives", "library"]) {
    for (const f of readdirSync("src/" + dir, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(f)) continue;
      const file = "src/" + dir + "/" + f;
      expect(readFileSync(file, "utf8"), file).not.toMatch(/["'][^"'\n]*platform\/xiaoya/);
    }
  }
});

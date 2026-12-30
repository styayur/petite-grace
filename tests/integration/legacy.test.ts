import "fake-indexeddb/auto";
import { openDB } from "idb";
import { expect, it } from "vitest";
it("upgrades a schema-2 database without copying historical course URLs or losing progress", async () => {
  const old = await openDB("petite-grace", 2, {
    upgrade(db) {
      db.createObjectStore("courses", { keyPath: "courseId" });
      db.createObjectStore("readingStates", { keyPath: "documentId" });
      db.createObjectStore("settings", { keyPath: "key" });
    },
  });
  await old.put("courses", {
    courseId: "fixture",
    resources: [{ url: "https://a.ai-augmented.com/file?Signature=fixture" }],
  });
  await old.put("readingStates", { documentId: "fixture:reader", page: 2 });
  await old.put("settings", { key: "videoPosition:fixture:video", value: 15 });
  old.close();
  const { database } = await import("../../src/storage/db");
  const db = await database();
  expect(db.version).toBe(3);
  expect(await db.getAll("courses")).toEqual([]);
  expect((await db.get("readingStates", "fixture:reader"))?.page).toBe(2);
  expect((await db.get("settings", "videoPosition:fixture:video"))?.value).toBe(15);
});

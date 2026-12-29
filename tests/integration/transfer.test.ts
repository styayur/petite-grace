import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { backup, transfer } from "../../src/storage/transfer";
import { clearAllLocalData, settingsRepository as settings } from "../../src/storage/repositories";
import { plan } from "../../src/archives/plan";
import { courseFixture } from "../fixtures/course";
it("allows versioned safe settings only, previews conflicts and imports once", async () => {
  await clearAllLocalData();
  await settings.put("index:" + courseFixture.courseId, plan(courseFixture));
  await settings.put("theme", "dark");
  await settings.put("aiProviderConfigs", [{ apiKey: "fixture" }]);
  const text = await backup();
  expect(text).not.toContain("apiKey");
  await clearAllLocalData();
  await settings.put("theme", "light");
  for (const version of ["0.5.0-rc.3", "0.5.0", "0.6.0", "0.7.0", "0.8.0"]) {
    const old = JSON.stringify({ ...JSON.parse(text), version });
    expect(await transfer(old)).toEqual({ added: 1, conflicts: 1 });
  }
  expect(await transfer(text, true)).toEqual({ added: 1, conflicts: 1 });
  expect((await transfer(text, true)).added).toBe(0);
  expect(await settings.get("theme", "")).toBe("light");
  await expect(transfer(text.replace('"theme"', '"aiProviderConfigs"'), true)).rejects.toThrow();
  await expect(
    transfer(text.replace('"dark"', '"https://example.com/?token=private"'), true),
  ).rejects.toThrow();
});

it("round-trips timestamp notes and rejects malformed positions before writing", async () => {
  await clearAllLocalData();
  const key = "marks:course-1:resource-2";
  const marks = [{ position: 39.25, note: "回顾" }];
  await settings.put(key, marks);
  const text = await backup();
  await clearAllLocalData();
  await expect(transfer(text.replace("39.25", "-1"), true)).rejects.toThrow();
  expect(await settings.get(key, [])).toEqual([]);
  expect(await transfer(text, true)).toEqual({ added: 1, conflicts: 0 });
  expect(await settings.get(key, [])).toEqual(marks);
});

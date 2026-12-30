import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
test("selects a PDF, exports a checked ZIP and restores an opt-in snapshot", async ({ page }) => {
  await page.goto("/tests/harness/");
  await page.getByRole("button", { name: "课程归档" }).click();
  const panel = page.getByRole("dialog", { name: "课程归档" });
  await panel.getByLabel("文件名搜索").fill("阅读方法讲义");
  await expect(panel.getByLabel("下载方式")).toHaveValue("ZIP");
  await panel.getByText("建立本地索引").click();
  await expect(panel.getByText("更新本地快照")).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS)
    await page.screenshot({ path: "docs/assets/screenshots/archive.png" });
  const download = page.waitForEvent("download");
  await panel.getByText("开始下载").click();
  const zip = unzipSync(await readFile(await (await download).path()));
  const file = Object.keys(zip).find((p) => p.endsWith("阅读方法讲义.pdf"))!;
  expect(file).toContain("/02 第二章 阅读方法/01 ");
  expect(strFromU8(zip[file]!.slice(0, 5))).toBe("%PDF-");
  expect(strFromU8(zip["_Grace/checksums.sha256"]!)).toContain(file);
  await expect(panel.getByRole("status")).toContainText("已交给浏览器");
  if (process.env.CAPTURE_SCREENSHOTS)
    await page.screenshot({ path: "docs/assets/screenshots/completed.png" });
  await panel.getByRole("button", { name: "关闭" }).click();
  await page.getByRole("button", { name: "资料库", exact: true }).click();
  const library = page.getByRole("dialog", { name: "本地资料库" });
  await library.getByLabel("搜索已索引课程").fill("阅读方法讲义");
  await expect(library.locator(".pg-files").getByText(/02 第二章 阅读方法/)).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS)
    await page.screenshot({ path: "docs/assets/screenshots/library.png" });
  await page.reload();
  await page.getByRole("button", { name: "课程归档" }).click();
  await expect(panel.getByText("更新本地快照")).toBeVisible();
  await panel.getByLabel("变化筛选").selectOption("新增");
  await expect(panel.getByText("未找到匹配的资源")).toBeVisible();
});

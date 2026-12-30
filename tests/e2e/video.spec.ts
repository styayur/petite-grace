import { expect, test } from "@playwright/test";

test("opens a video resource in the in-app player", async ({ page }) => {
  await page.goto("/tests/harness/");
  await page.getByLabel("资源范围").selectOption("all");
  await page.getByText("课程视频：阅读方法示例.mp4").click();
  await expect(page.locator(".pg-video-reader")).toBeVisible();
  await expect(page.getByLabel("课程视频：阅读方法示例.mp4", { exact: true })).toBeVisible();
  await expect(page.locator(".pg-video-reader video")).toHaveAttribute("src", /^data:video\/mp4/);
  await page.getByLabel("播放速度", { exact: true }).selectOption("1.5");
  await expect
    .poll(async () =>
      page
        .getByLabel("课程视频：阅读方法示例.mp4", { exact: true })
        .evaluate((element) => (element as HTMLVideoElement).playbackRate),
    )
    .toBe(1.5);
  await page.getByRole("button", { name: "时间戳笔记" }).click();
  await page.getByLabel("书签备注").fill("重点");
  await page.getByRole("button", { name: "添加", exact: true }).click();
  await expect(page.getByRole("button", { name: /0:00.*重点/ })).toBeVisible();
  if (process.env.CAPTURE_SCREENSHOTS)
    await page.screenshot({ path: "docs/assets/screenshots/video.png" });
  await expect(page.getByRole("link", { name: "平台播放" })).toBeVisible();
});

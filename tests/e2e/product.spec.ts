import { test, expect } from "@playwright/test";
import os from "node:os";
const url = "https://course.ai-augmented.com/app/jx-web/mycourse/12345678901";
test("built IIFE remains silent, respects editing, restores focus and closes on route changes", async ({
  page,
  browser,
}) => {
  const requests: string[] = [];
  await page.route("**/*", (route) => {
    const href = route.request().url();
    if (href === url)
      return route.fulfill({
        contentType: "text/html;charset=utf-8",
        body: '<style>body{background:#fafafa;padding:48px;font:15px system-ui}input,button{padding:10px;border:1px solid #ddd;background:white;margin:8px 0}</style><h2>工程材料</h2><button>课程</button><input><div contenteditable="true">编辑</div>',
      });
    requests.push(new URL(href).pathname);
    return route.fulfill({
      json: { success: true, data: href.includes("visit") ? { name: "工程材料" } : [] },
    });
  });
  await page.goto(url);
  await page.addScriptTag({ path: "dist/petite-grace.user.js" });
  await page.addScriptTag({ path: "dist/petite-grace.user.js" });
  const host = page.locator("#petite-grace-root");
  await expect(host).toHaveCount(1);
  for (const el of ["input", "div[contenteditable]"]) {
    await page.locator(el).focus();
    await page.keyboard.press("Alt+g");
    await expect(host).not.toHaveAttribute("data-view", /.+/);
  }
  await page.locator("button").focus();

  await page.evaluate(() =>
    window.dispatchEvent(
      new KeyboardEvent("keydown", { altKey: true, key: "g", code: "KeyG", bubbles: true }),
    ),
  );
  await expect(host).not.toHaveAttribute("data-view", /.+/);
  const times: number[] = [];
  for (let i = 0; i < 100; i++) {
    const before = await page.evaluate(() => performance.now());
    await page.keyboard.press("Alt+g");
    times.push(
      (await page.evaluate(
        () =>
          new Promise<number>((resolve) => requestAnimationFrame(() => resolve(performance.now()))),
      )) - before,
    );
    await expect(host).toHaveAttribute("data-view", "palette");
    if (!i && process.env.CAPTURE_SCREENSHOTS)
      await page.screenshot({ path: "docs/assets/screenshots/palette.png" });
    await page.keyboard.press("Escape");
    await expect(page.locator("button")).toBeFocused();
  }
  console.log(
    JSON.stringify({
      cpu: os.cpus()[0]?.model,
      browser: browser.version(),
      cold: times[0],
      warmP95: times.slice(1).sort((a, b) => a - b)[94],
    }),
  );
  expect(requests).toHaveLength(0);
  await page.keyboard.press("Alt+g");
  await page.keyboard.insertText("工作区");
  await page.keyboard.press("Enter");
  await expect(host).toHaveAttribute("data-view", "workspace");
  await expect.poll(() => requests.length).toBe(2);
  await page.evaluate(() => history.pushState(null, "", "/app/jx-web/mycourse/12345678902"));
  await expect(host).not.toHaveAttribute("data-view", /.+/);
  await page.keyboard.press("Alt+Shift+g");
  await expect(host).toHaveAttribute("data-view", "workspace");
  await page.keyboard.press("Escape");
  await expect(host).not.toHaveAttribute("data-view", /.+/);
});

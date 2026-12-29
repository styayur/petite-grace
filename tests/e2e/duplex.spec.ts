import { test, chromium, expect } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
import { chromeVersion } from "../../src/runtime/version";
import { createMinimalPdf } from "../fixtures/pdf";

test("loads the shipped MV3 ZIP and coordinates with injected userscript", async ({}, info) => {
  const files = unzipSync(readFileSync("dist/petite-grace-v" + pkg.version + "-chrome.zip"));
  const dir = info.outputPath("chrome");
  mkdirSync(dir, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    expect(name).toMatch(
      /^(manifest\.json|worker\.js|options\.html|options\.js|settings\.js|content\.js|NOTICES\.txt|icon-\d+\.png)$/,
    );
    writeFileSync(join(dir, name), data);
  }
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  expect(manifest.version).toBe(chromeVersion(pkg.version));
  expect(manifest.version_name).toBe(pkg.version);
  expect(manifest.permissions).toBeUndefined();
  expect(manifest.host_permissions).toBeUndefined();
  const context = await chromium.launchPersistentContext("", {
    headless: true,
    channel: "chromium",
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
    viewport: { width: 1280, height: 800 },
  });
  try {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    expect(worker.url()).toMatch(/^chrome-extension:.*worker.js$/);
    const options = await context.newPage();
    await options.goto(worker.url().replace("worker.js", "options.html"));
    await options.locator("select").selectOption("workspace");
    await expect(options.getByRole("status")).toHaveText("已保存");
    await options.reload();
    await expect(options.locator("select")).toHaveValue("workspace");
    if (process.env.CAPTURE_SCREENSHOTS)
      await options.screenshot({ path: "docs/assets/screenshots/options.png" });
    await options.close();
    const page = await context.newPage();
    const url = "https://course.ai-augmented.com/app/jx-web/mycourse/123456789012";
    const calls: string[] = [];
    await page.route("**/*", (route) => {
      const href = route.request().url();
      if (href === url)
        return route.fulfill({ contentType: "text/html;charset=utf-8", body: "<h1>工程材料</h1>" });
      calls.push(new URL(href).pathname);
      if (href.endsWith("lecture.pdf"))
        return route.fulfill({
          contentType: "application/pdf",
          body: Buffer.from(createMinimalPdf(3)),
        });
      return route.fulfill({
        json: {
          success: true,
          data: href.includes("visit")
            ? { name: "工程材料" }
            : [
                { id: "ch", name: "第一章 绪论", type: "folder" },
                {
                  id: "pdf",
                  parent_id: "ch",
                  name: "讲义.pdf",
                  url: "https://course.ai-augmented.com/lecture.pdf",
                  can_download: true,
                },
              ],
        },
      });
    });
    await page.goto(url);
    const root = page.locator("#petite-grace-root");
    await expect(root).toHaveAttribute("data-runtime", "extension");
    await expect(root).not.toHaveAttribute("data-view", /.+/);
    await page.addScriptTag({ path: "dist/petite-grace.user.js" });
    await expect(root).toHaveCount(1);
    expect(calls).toEqual([]);
    await page.keyboard.press("Alt+g");
    await expect(root).toHaveAttribute("data-view", "palette");
    await page.keyboard.press("Enter");
    await expect(root).toHaveAttribute("data-view", "workspace");
    await expect.poll(() => calls.filter((p) => p.endsWith("lecture.pdf")).length).toBe(1);
    const cdp = await context.newCDPSession(page);
    await cdp.send("DOM.enable");
    const rendered = async () => {
      const doc = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
      return JSON.stringify(doc).includes("Petite Grace PDF page 1");
    };
    await expect.poll(rendered, { timeout: 12000 }).toBeTruthy();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.CAPTURE_SCREENSHOTS)
      await page.screenshot({ path: "docs/assets/screenshots/extension.png" });
    await page.keyboard.press("Escape");
    await expect(root).not.toHaveAttribute("data-view", /.+/);
    const send = () =>
      worker.evaluate(async () => {
        const api = (globalThis as any).chrome;
        const tabs = await api.tabs.query({});
        for (const tab of tabs) {
          try {
            if (await api.tabs.sendMessage(tab.id, { type: "pg.open" }, { frameId: 0 }))
              return true;
          } catch {}
        }
        return false;
      });
    expect(await send()).toBe(true);
    await expect(root).toHaveAttribute("data-view", "palette");
    await page.keyboard.press("Escape");
    await cdp.send("ServiceWorker.enable");
    await cdp.send("ServiceWorker.stopAllWorkers");
    await page.keyboard.press("Alt+g");
    await expect(root).toHaveAttribute("data-view", "palette");
    await page.reload();
    await expect(root).toHaveAttribute("data-runtime", "extension");
    await expect(root).not.toHaveAttribute("data-view", /.+/);
  } finally {
    await context.close();
  }
});

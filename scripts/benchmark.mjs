import { chromium } from "playwright";
import { cpus, totalmem, release } from "node:os";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const url = "https://course.ai-augmented.com/app/jx-web/mycourse/12345678901";
  let requests = 0;
  await page.route("**/*", (route) => {
    if (route.request().url() === url)
      return route.fulfill({ contentType: "text/html", body: "<button>Course</button>" });
    requests++;
    return route.abort();
  });
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return (await cdp.send("Runtime.getHeapUsage")).usedSize;
  };
  const script = readFileSync("dist/petite-grace.user.js", "utf8");
  const cold = [],
    warm = [];
  async function cycle() {
    await page.evaluate(() => {
      window.addEventListener(
        "keydown",
        () => {
          const start = performance.now();
          window.latency = new Promise((resolve) =>
            requestAnimationFrame(() => resolve(performance.now() - start)),
          );
        },
        { once: true, capture: true },
      );
    });
    await page.keyboard.press("Alt+g");
    const time = await page.evaluate(() => window.latency);
    if ((await page.locator('#petite-grace-root[data-view="palette"]').count()) !== 1)
      throw new Error("Missing palette");
    await page.keyboard.press("Escape");
    if (await page.locator("#petite-grace-root[data-view]").count())
      throw new Error("Close failed");
    return time;
  }
  for (let i = 0; i < 20; i++) {
    await page.goto(url);
    await page.addScriptTag({ content: script });
    cold.push(await cycle());
  }
  const heaps = [await heap()];
  for (let i = 1; i <= 100; i++) {
    warm.push(await cycle());
    if (i % 25 === 0) heaps.push(await heap());
  }
  const p95 = (s) => [...s].sort((a, b) => a - b)[Math.ceil(s.length * 0.95) - 1];
  const report = {
    build: JSON.parse(readFileSync("package.json")).version,
    platform: process.platform,
    os: release(),
    cpu: cpus()[0].model,
    ram: totalmem(),
    browser: browser.version(),
    method:
      "Playwright, intercepted HTTPS page, injected build, keydown to next RAF, first invocation on 20 navigations, 100 warm toggles. Forced GC after every 25 warm cycles. Excludes manager and script injection.",
    coldP95: p95(cold),
    warmP95: p95(warm),
    heaps,
    requests,
    cold,
    warm,
  };
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/performance.json", JSON.stringify(report, null, 2) + "\n");
  console.log({ ...report, cold: cold.length, warm: warm.length });
} finally {
  await browser.close();
}

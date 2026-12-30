import { readFileSync, writeFileSync, copyFileSync, readdirSync } from "node:fs";
import { zipSync } from "fflate";
import { chromeVersion } from "../src/runtime/version.ts";
import { execFileSync } from "node:child_process";
import { licenseTexts } from "./notices.ts";
import { icon } from "./icon.mjs";
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const dir = "dist/chrome/";
const icons = {};
for (const size of [16, 32, 48, 128]) {
  const name = "icon-" + size + ".png";
  icons[size] = name;
  writeFileSync(dir + name, icon(size));
}
const manifest = {
  manifest_version: 3,
  name: "Petite Grace",
  description: "Read, annotate and archive authorized Xiaoya course resources locally.",
  version: chromeVersion(pkg.version),
  version_name: pkg.version,
  minimum_chrome_version: "120",
  icons,
  action: { default_title: "Petite Grace · Alt + G", default_icon: icons },
  options_page: "options.html",
  background: { service_worker: "worker.js" },
  content_scripts: [
    {
      matches: ["https://*.ai-augmented.com/*"],
      js: ["content.js"],
      run_at: "document_idle",
      world: "ISOLATED",
    },
  ],
};
writeFileSync(dir + "manifest.json", JSON.stringify(manifest, null, 2) + "\n");
copyFileSync("src/runtime/extension/worker.js", dir + "worker.js");
const source =
  "https://github.com/styayur/petite-grace/archive/" +
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() +
  ".zip";
writeFileSync(dir + "NOTICES.txt", "Source " + source + "\n" + licenseTexts(pkg));
for (const file of ["options.html", "options.js", "settings.js"])
  copyFileSync("src/runtime/extension/" + file, dir + file);
const files = Object.fromEntries(
  readdirSync(dir)
    .sort()
    .map((name) => [name, readFileSync(dir + name)]),
);
writeFileSync(
  "dist/petite-grace-v" + pkg.version + "-chrome.zip",
  zipSync(files, { level: 9, mtime: new Date(2000, 0, 1) }),
);

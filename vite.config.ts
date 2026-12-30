import { execFileSync } from "node:child_process";
import { licenseTexts } from "./scripts/notices";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import pkg from "./package.json";

const userscriptHeader = `// ==UserScript==
// @name         Petite Grace
// @namespace    https://github.com/styayur/petite-grace
// @license      AGPL-3.0-only
// @source       https://github.com/styayur/petite-grace/archive/${execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()}.zip
// @version      ${pkg.version}
${pkg.version.includes("-") ? "// @updateURL    none" : "// @updateURL    https://github.com/styayur/petite-grace/releases/latest/download/petite-grace.meta.js\n// @downloadURL  https://github.com/styayur/petite-grace/releases/latest/download/petite-grace.user.js"}
// @description  Lightweight course companion for Xiaoya learning platform
// @match        https://*.ai-augmented.com/*
// @icon         https://www.ai-augmented.com/static/logo3.1dbbea8f.png
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      ai-augmented.com
// @connect      *.ai-augmented.com
// @connect      *.aliyuncs.com
// @connect      *.alicdn.com
// @connect      *.myqcloud.com
// @connect      *.qcloud.com
// @connect      *.cloudfront.net
// @connect      *.amazonaws.com
// @connect      *.azureedge.net
// @connect      *.bcebos.com
// @connect      api.groq.com
// @connect      openrouter.ai
// @connect      generativelanguage.googleapis.com
// @noframes
// @run-at       document-idle
// ==/UserScript==`;

const userscriptHeaderPlugin = {
  name: "petite-grace-userscript-header",
  generateBundle(_options: unknown, bundle: Record<string, { type: string; code?: string }>) {
    const chunk = bundle["petite-grace.user.js"];
    if (chunk?.type === "chunk" && typeof chunk.code === "string") {
      const text = licenseTexts(pkg);
      chunk.code = `${userscriptHeader}\n${chunk.code}\n/*!\n${text.replaceAll("*/", "* /")}\n*/\n`;
    }
  },
};

export default defineConfig(({ mode }) => {
  const extension = mode === "extension";
  return {
    server: { watch: { ignored: ["**/test-results/**", "**/artifacts/**", "**/dist/**"] } },
    plugins: extension ? [] : [userscriptHeaderPlugin],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    build: {
      outDir: extension ? "dist/chrome" : "dist",
      emptyOutDir: extension,
      target: "chrome120",
      sourcemap: !extension,
      rollupOptions: {
        input: fileURLToPath(
          new URL(
            extension ? "./src/entrypoints/extension.ts" : "./src/entrypoints/xiaoya.user.tsx",
            import.meta.url,
          ),
        ),
        output: {
          entryFileNames: extension ? "content.js" : "petite-grace.user.js",
          format: "iife",
          inlineDynamicImports: true,
        },
      },
    },
  };
});

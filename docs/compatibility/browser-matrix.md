# Development compatibility

Evidence is limited to Playwright on synthetic pages. Injection uses the final userscript IIFE without a manager. MV3 loads the generated unpacked ZIP in Chrome for Testing. Shared harness results apply to components and are not independent per-runtime acceptance.

| Capability                       | Userscript injection | Chrome MV3     | Edge MV3       |
| -------------------------------- | -------------------- | -------------- | -------------- |
| Silent launch                    | PASS                 | PASS           | NOT_VERIFIED   |
| Palette                          | PASS                 | PASS           | NOT_VERIFIED   |
| Shortcut                         | PASS                 | PASS           | NOT_VERIFIED   |
| Course directory                 | PARTIAL              | PASS           | NOT_VERIFIED   |
| PDF                              | PARTIAL              | PASS           | NOT_VERIFIED   |
| MP4 / HLS                        | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| PPTX                             | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Highlights and notes             | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Downloads                        | PARTIAL              | PASS           | NOT_VERIFIED   |
| ZIP                              | PARTIAL              | PASS           | NOT_VERIFIED   |
| Incremental selection            | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Transfer recovery                | PARTIAL              | PASS           | NOT_VERIFIED   |
| Background downloads             | NOT_APPLICABLE       | NOT_APPLICABLE | NOT_APPLICABLE |
| Backup and restore               | PARTIAL              | PARTIAL        | NOT_VERIFIED   |
| Coexistence with injected script | PASS                 | PASS           | NOT_VERIFIED   |

The MV3 transfer test injects a 401 on the first download, closes Chromium, launches a fresh process on the same profile and explicitly resumes. It compares the extracted PDF with the original bytes and checks the manifest digest.

Chrome Stable, Tampermonkey, ScriptCat, Edge, live Xiaoya, actual course files and physical toolbar clicks remain NOT_VERIFIED. No support claim for Firefox or Safari. The video fixture exercises controls and initialization with synthetic input. Browser-managed save completion must be checked in Downloads.

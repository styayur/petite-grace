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
| Downloads                        | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| ZIP                              | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Incremental selection            | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Transfer recovery                | PARTIAL              | NOT_VERIFIED   | NOT_VERIFIED   |
| Background downloads             | NOT_APPLICABLE       | NOT_APPLICABLE | NOT_APPLICABLE |
| Backup and restore               | PARTIAL              | PARTIAL        | NOT_VERIFIED   |
| Coexistence with injected script | PASS                 | PASS           | NOT_VERIFIED   |

Chrome Stable, Tampermonkey, ScriptCat, Edge, live Xiaoya, actual course files and physical toolbar clicks remain NOT_VERIFIED. No support claim for Firefox or Safari. The video fixture exercises controls and initialization with synthetic input. Browser-managed save completion must be checked in Downloads.

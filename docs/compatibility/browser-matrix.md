# Assurance v0.8.1

The owner-installed userscript passed the filtered live archive and recovery scenarios. The unpacked Chrome extension passed controlled coexistence tests. Local extension ZIP and cross-runtime checks were waived. See [live observations](../acceptance/v0.8.1.json). The older matrix below records Duplex only.

# Duplex v0.8.0 compatibility

Chrome for Testing 160.0.8195.19 on Windows ran a manager-free userscript and a locally unpacked MV3 ZIP against one authorized course. The [live observations](../acceptance/v0.8.0.json) cover the core paths. Automated fixtures also exercise error recovery and coexistence. PASS covers the samples exercised in these profiles.

| Capability                       | Userscript injection | Chrome MV3     | Edge MV3       |
| -------------------------------- | -------------------- | -------------- | -------------- |
| Silent launch                    | PASS                 | PASS           | NOT_VERIFIED   |
| Palette                          | PASS                 | PASS           | NOT_VERIFIED   |
| Shortcut                         | PASS                 | PASS           | NOT_VERIFIED   |
| Course directory                 | PASS                 | PASS           | NOT_VERIFIED   |
| PDF                              | PASS                 | PASS           | NOT_VERIFIED   |
| MP4 / HLS                        | PARTIAL              | PARTIAL        | NOT_VERIFIED   |
| PPTX                             | PARTIAL              | PARTIAL        | NOT_VERIFIED   |
| Highlights and notes             | PASS                 | PASS           | NOT_VERIFIED   |
| Downloads                        | PASS                 | PASS           | NOT_VERIFIED   |
| ZIP                              | PASS                 | PASS           | NOT_VERIFIED   |
| Incremental selection            | PASS                 | PASS           | NOT_VERIFIED   |
| Transfer recovery                | PASS                 | PASS           | NOT_VERIFIED   |
| Background downloads             | NOT_APPLICABLE       | NOT_APPLICABLE | NOT_APPLICABLE |
| Backup and restore               | PASS                 | PASS           | NOT_VERIFIED   |
| Coexistence with injected script | PASS                 | PASS           | NOT_VERIFIED   |

The MV3 transfer test injects a 401 on the first download, closes Chromium, launches a fresh process on the same profile and explicitly resumes. It compares the extracted PDF with the original bytes and checks the manifest digest.

Chrome Stable, Tampermonkey, ScriptCat, Edge, remote manager updates and physical toolbar clicks remain NOT_VERIFIED. No support claim for Firefox or Safari. A short muted video sample does not cover every codec or HLS configuration. A live presentation rendered and navigated to slide two in the injected script. The extension encountered a timeout and a blocked fetch on that sample. Another presentation loaded in MV3 and advanced to the second slide. Preview depends on the response, the network and browser cross-origin rules. Browser-managed save completion must be checked in Downloads. The live ZIP check used one permitted PDF. Multi-volume and failure paths use controlled samples.

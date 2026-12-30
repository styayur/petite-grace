# Acceptance Records

Each release record separates automated evidence from real-platform evidence.

- `passed` means the corresponding automated suite ran successfully.
- `not_verified` means the path was not exercised against the live platform.
- A Stable release requires the real-platform items relevant to its core paths to be verified.
- Fixture tests are never relabeled as live acceptance.

## Live verification procedure

Use a browser profile the course owner can sign into directly. Never export the profile, cookies, HAR, signed addresses or private course details. Start with a clean installation of the exact build. Record only version, source commit, browser and manager versions, date, path label, status and a sanitized observation.

1. Foundation. Compare the native course title, ordering, empty chapters and long names. Open one permitted real PDF, slide deck and video where available. Check search, zoom, navigation, restoration after reload, settings, highlights and note export/import. Change routes and return. Verify a preview-only file stays unavailable for download.
2. Silhouette. Check silent entry, native form editing, IME, palette, keyboard recovery and workspace closure. Inspect representative narrow and zoomed layouts.
3. Archivum. Download one small authorized selection. Inspect paths and verify the checksum list. Compare a snapshot without changes. Interrupt a transfer and explicitly resume. Avoid production load tests.
4. Duplex. Repeat the core checks on each distribution and after upgrading. Check the toolbar, script menu, preference persistence, shared records, switching runtimes, tab closure and removal.

For each scope put approved results in the version's acceptance record under evidence.live. Keep realPlatform at not_verified while a required item lacks evidence. Use verified only after all required checks pass. Check automated and final main CI separately. After release, verify the tag commit and Latest, download all assets to a clean directory, validate SHA256SUMS.txt and run installation and smoke checks against those downloaded files.

## Evidence format

Use docs/acceptance/vX.Y.Z.json for the version under test. Set version to the exact package version. Set evidence.sourceCommit to the full tested Git commit and evidence.live to an array. Each entry includes runtime, check, status, browser with version, ISO calendar date and a brief sanitized observation. Never copy course names, URLs, identifiers or learning records into this file.

For Foundation check course, reading, annotations, permissions and navigation on userscript. Silhouette adds palette. Archivum adds archive and resume. Duplex adds migration and upgrade and checks all paths on both userscript and extension. Only set realPlatform to verified once every required path has a PASS backed by an observation. Keep optional compatibility gaps in the browser matrix. Set evidence.productFingerprint to the SHA-256 returned by productFingerprint() in scripts/product.mjs on the clean tested commit. The acceptance script compares this digest with the tracked build inputs even after a squash merge. Human review of observations is still required.

## Controlled archive measurements

The integration suite feeds 1 MiB synthetic chunks on Node 24.19.0 on Windows. A local sample measured 16 MiB in ZIP store mode in 74.4 ms (215 MiB/s) and 65 MiB to a counting stream with incremental hashing in 3489 ms (18.6 MiB/s). Both paths verified SHA-256 against an independent Node digest. These are memory-only measurements. Network and disk throughput will differ. Reproduce with `npx vitest run tests/integration/archive.test.ts --reporter=verbose`.

## Duplex launch and memory sample

On Windows, Ryzen 7 H 255 with 22.8 GiB RAM and Chrome for Testing 160.0.8195.19, one synthetic course navigation per build issued two application requests at rest on 6270102 and zero on the 0.8.0 userscript. The idle sample used one second to settle followed by 1.5 seconds of observation. Across 30 synthetic workspace and route changes the total was 60 requests. Sampled JS heap was 10.89 MiB at rest, peaked at 15.01 MiB and measured 12.33 MiB after forced collection. This short sample cannot establish long-session memory behavior.

With CAPTURE_SCREENSHOTS enabled the Playwright product test measured 65 ms on first invocation and 113.1 ms at P95 for the following 99 invocations. Timing spans driver input through the next animation frame. The bundle was already injected. Browser load, manager overhead and network times will vary.

## Assurance 0.8.1 exception

The owner authorized release without a local extension ZIP retest. For the exact reviewed 0.8.1 product fingerprint only, record live coverage as partial, with the ZIP and dependent cross-runtime transfer explicitly waived. All nine other userscript paths and all automated gates remain required. This decision does not apply to subsequent builds.

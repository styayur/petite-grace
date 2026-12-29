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

## Duplex evidence format

For 0.8.0 provide the 40-character tested commit in evidence.sourceCommit and an array in evidence.live. Each entry contains a runtime (userscript or extension), a check, status, sanitized observation, date and browser details. Record course, reading, annotations, permissions, navigation, palette, archive, resume, migration and upgrade for each runtime. Verify the release source matches the tested product code and retain the original records. The automated gate checks scope and status. Manual review is required to establish authenticity. Earlier versions use their own branch's checks.

## Controlled archive measurements

The integration suite feeds 1 MiB synthetic chunks on Node 24.19.0 on Windows. A local sample measured 16 MiB in ZIP store mode in 74.4 ms (215 MiB/s) and 65 MiB to a counting stream with incremental hashing in 3489 ms (18.6 MiB/s). Both paths verified SHA-256 against an independent Node digest. These are memory-only measurements. Network and disk throughput will differ. Reproduce with `npx vitest run tests/integration/archive.test.ts --reporter=verbose`.

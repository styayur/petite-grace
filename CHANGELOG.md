# Changelog

## [0.8.1] · Assurance

- Group files of unknown size by measured payload. Keep course order and use the course name in ZIP filenames.
- Only create paths for files actually archived in each volume. Omit empty chapters and keep failed downloads in the report.
- Diagnose missing extension workers separately from runtime coordination failures.

## [0.8.0] · Duplex

- Preserve explicit PDF and slide destinations across reloads, including the right page of a spread.

- Ship the shared workspace in a Chrome MV3 package and userscript, with runtime coordination, local backup and restore, and timestamped video notes.

## [0.7.0] · Archivum

- Create checked ZIP volumes in native order. Stream original files to a selected directory and keep opt-in course snapshots and per-volume checkpoints.

## [0.6.0] · Silhouette

- Keep the native course quiet until Alt+G opens commands or Alt+Shift+G opens the workspace. Restore focus when dismissed and clear the workspace on route changes.

## [0.5.0] · Foundation

- Read the tenant course tree in platform order. Hide the transport root, retain empty folders and distinguish downloadable files from preview-only resources. Wait for resource selection on multi-file course pages.
- Attach video playback only after the saved position is available.

- Require exact platform origins, refresh course data on demand, remove transient URLs from cache and keep provider keys in memory. Cancel reader work on exit. Require explicit permission for downloads and versioned live evidence for stable builds.

All notable changes are recorded here. Release versions follow ZeroVer.

## [0.5.0-rc.3] - 2026-12-03

### Security and maintenance

- Publish the dependency updates already merged into main, including the development-only ws update from 8.22.2 in the rc.2 source archive to 8.23.1.
- Include JavaScript and TypeScript in the CodeQL workflow.
- Retain the Pre-release channel while live Xiaoya acceptance remains unverified.

## [0.5.0-rc.2] - 2026-11-10

### Fixed

- Corrected chapter ordering with platform, natural chapter-number and local ordering modes
- Added Chinese/Arabic mixed-number chapter sorting while preserving unnumbered chapter positions
- Made long resource titles multiline, expandable and touch/keyboard accessible
- Added resizable, persistent left and right side panes
- Added encrypted Xiaoya file URL decryption and typed authorized resource resolution
- Added signed CDN validation, preview-only handling, expiry classification and CORS fallback
- Added in-app MP4/native HLS/hls.js video playback with resume, speed, fullscreen and PiP
- Added release acceptance diagnostics for zero-job GitHub Actions retries

## [0.5.0-rc.1] - 2026-11-10

### Added

- Anki-style review card workspace with due/today counts
- SM-2-style review scheduler and local review progress
- Review creation from exercises, highlights and notes
- Review JSON import/export and source navigation
- Reflowable reader text size/line-height settings
- Keyboard shortcuts and narrow-viewport responsive coverage
- Test-derived acceptance script and release-channel gate

## [0.4.0] - 2026-11-10

### Added

- Exercise parser, question navigation and local completion/review status
- Platform-answer versus AI-inference separation
- Groq, OpenRouter, Gemini and OpenAI-compatible Provider Registry
- Local API Key/model settings, discovery, caching, rate limiting and fallback
- Per-question AI consent, hint, explanation and answer-check modes
- Review-item creation from exercises
- AI provider and paid-model guardrail tests

## [0.3.0] - 2026-11-10

### Added

- PDF text highlighting with page-relative anchors
- Editable short notes and a concentrated annotation panel
- Annotation import/export and click-to-locate navigation
- Quote-based annotation relocation and explicit missing-quote state
- Focus-reading mode
- IndexedDB integration tests for reading state and annotations

## [0.2.0] - 2026-11-10

### Added

- PDF.js continuous reader with single-column and two-up layouts
- Virtualized PDF page rendering, text layer, search, zoom and page jump
- Reading progress and layout persistence
- Offline PPTX subset parser and reader for text, basic shapes and images
- Compatibility warnings for unsupported presentation content

## [0.1.0] - 2026-11-10

### Added

- Initial installable userscript and Shadow DOM workspace
- Xiaoya course adapter with stable chapter/resource mapping
- Resource download queue with progress, cancel and bounded concurrency
- Local course cache, Fluent-inspired themes and governance/CI foundation

## [Unreleased]

### Added

- Initial project governance, privacy boundaries, and release rules.

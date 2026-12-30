# Petite Grace

Read course files, watch lectures and turn highlights into review cards on Xiaoya (`*.ai-augmented.com`). The userscript works with resources you already have permission to access.

[Install 0.7.0](https://github.com/styayur/petite-grace/releases/download/v0.7.0/petite-grace.user.js) · [Release notes](docs/releases/v0.7.0.md) · [简体中文](README.zh-CN.md)

Archivum passed live checks in one course using script injection in Chrome for Testing. Manager installation and upgrades still need separate verification. Automatic updates follow GitHub’s latest stable release.

[Architecture](docs/architecture/0007-foundation.md) · [Changelog](CHANGELOG.md)

![Course workspace](docs/assets/screenshots/workspace.png)

## Get started

1. Install Tampermonkey, ScriptCat or a compatible Chromium userscript manager.
2. Install `petite-grace.user.js` from the release above.
3. Sign in to Xiaoya, open a course and press Alt+G for commands or Alt+Shift+G for the workspace. Escape closes the panel. Use the script manager menu to change a conflicting shortcut.

Search PDFs, resume MP4/HLS playback or preview basic PPTX layouts. Animations, SmartArt, complex charts, equations and substituted fonts may render differently. Add notes and highlights to revisit in the [review workspace](docs/assets/screenshots/review.png).

## Privacy

External AI assistance requires explicit opt-in and your own provider key. Only the current question or selected context is sent. Provider keys stay in page-session memory and are excluded from normal exports. Third-party document previews are off by default. Session credentials are temporary and never sent with external downloads.

[Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Provider settings](docs/assets/screenshots/ai-settings.png)

## Course archives and local library

Press Alt+G and choose the archive command. Check the selection before starting. ZIP volumes follow platform order with up to 64 MiB of file data per volume. For larger files choose original mode and grant directory access. Verify browser-managed saves in Downloads. Closing the tab stops transfers. Reopen and resume manually from the last saved volume. Incomplete files restart from the beginning.

Build a local index to filter additions, updates, moves and renames next time. Preview-only files cannot be downloaded. After extraction run `sha256sum -c _Grace/checksums.sha256` in the output directory.

[Archive design](docs/architecture/0008-archives.md) · [Archive](docs/assets/screenshots/archive.png) · [Library](docs/assets/screenshots/library.png)

## Development

```bash
npm ci
npm run dev
npm run test
npm run test:e2e
npm run build
```

The userscript build is written to `dist/petite-grace.user.js`.

## License

[AGPL-3.0-only](LICENSE) · [Scope](LICENSING.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

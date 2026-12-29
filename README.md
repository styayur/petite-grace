# Petite Grace

Read Xiaoya course files, annotate PDFs and organize authorized downloads on your device.

[Public candidate v0.5.0-rc.3](https://github.com/styayur/petite-grace/releases/tag/v0.5.0-rc.3) · [简体中文](README.zh-CN.md) · [Changes](CHANGELOG.md)

**Development branch 0.8.0-alpha.1.** Live Xiaoya acceptance remains NOT_VERIFIED. The public candidate uses a bottom-right launcher. The instructions and synthetic screenshots below describe the development build.

## Install and open

With Node.js 24 run `npm ci` and `npm run build`. Choose either runtime.

- Import `dist/petite-grace.user.js` into your userscript manager. Development builds disable automatic updates. Install updates from the same trusted source.
- Extract `dist/petite-grace-v0.8.0-alpha.1-chrome.zip`. In `chrome://extensions` enable developer mode and load the directory containing manifest.json. Replace files in place and reload for upgrades. The equivalent Edge page is `edge://extensions`. Edge remains unverified.
- Refresh your course tab. **Alt + G** opens commands. **Alt + Shift + G** opens the workspace. Use the toolbar icon or script menu if a shortcut conflicts. Rebind the letter in help. With both installed, the extension takes priority. Close the active workspace before switching. Input fields and IME composition are protected.
- Navigate with arrows, Enter and Esc. F toggles focus mode and R opens review. Before uninstalling, export your records and optionally clear local data in the library. Remove the script or extension and reload the page.

![Workspace](docs/assets/screenshots/workspace.png)

## Reading and downloads

Search PDFs, restore your position, highlight text and create review cards. MP4 and HLS depend on authorized playback and browser support. PPTX is a basic preview. Animations, equations, substituted fonts and complex charts can differ.

Open [course archive](docs/assets/screenshots/archive.png). Platform order and ZIP are the defaults. Explicit order fields take precedence with response order as fallback. Natural and custom ordering are available. Filter by chapter, name, format, size, date or change. Only checked, visible entries are requested. Select original files or independent ZIP volumes. Unknown sizes reserve a separate volume. ZIP and browser saves have a 64 MiB per-file limit. For larger files choose original files and authorize a directory if supported. DRM, missing permission and preview-only resources need the platform interface. Verify extracted files with `sha256sum -c _Grace/checksums.sha256`. Check the browser download history or authorize a directory. Closing the panel interrupts a volume. Resume unfinished files from the beginning or retry failures. Refresh expired links and wait after rate limits.

Create a local snapshot explicitly. Refresh the course, inspect differences and download changes before replacing the snapshot. Missing files need manual review. Use the [library](docs/assets/screenshots/library.png) to search indexed paths, filter favorites, inspect history or manage JSON backups.

## Privacy and development

The two builds share site-origin IndexedDB in one browser profile. Site scripts may access learning records. Use separate profiles for different accounts. Back up before upgrading. Import previews conflicts and keeps existing records. External AI requires explicit consent. Keys stay in memory until the workspace closes. Old versions stored keys in IndexedDB. Normal backups exclude provider settings, AI caches, credentials and temporary addresses.

Run `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`, `npm audit` and `npm run licenses`.

[Permissions and design](docs/architecture/0009-duplex.md) · [Compatibility](docs/compatibility/browser-matrix.md) · [Versioning](docs/VERSIONING.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md) · [AGPL-3.0-only](LICENSE) · [Scope](LICENSING.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

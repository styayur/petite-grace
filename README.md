# Petite Grace

Read Xiaoya course files, annotate PDFs and organize authorized downloads on your device.

[Assurance v0.8.1](https://github.com/styayur/petite-grace/releases/tag/v0.8.1) · [简体中文](README.zh-CN.md) · [Changes](CHANGELOG.md)

Petite Grace stays hidden until you open it. Screenshots use a synthetic course.

## Install and open

Choose either package and check the downloaded file against [SHA-256 checksums](https://github.com/styayur/petite-grace/releases/download/v0.8.1/SHA256SUMS.txt).

- Open the [userscript](https://github.com/styayur/petite-grace/releases/download/v0.8.1/petite-grace.user.js) with a script manager. Back up records before upgrading. The stable update URLs follow GitHub Latest.
- Extract [Chrome ZIP](https://github.com/styayur/petite-grace/releases/download/v0.8.1/petite-grace-v0.8.1-chrome.zip). In `chrome://extensions` enable developer mode and load the directory containing manifest.json. Replace files in place and reload for upgrades. The equivalent Edge page is `edge://extensions`. Edge remains unverified.
- Refresh your course tab. **Alt + G** opens commands. **Alt + Shift + G** opens the workspace. Use the toolbar icon or script menu if a shortcut conflicts. Rebind the letter in help. With both installed, the extension takes priority. Close the active workspace before switching. Input fields and IME composition are protected.
- Navigate with arrows, Enter and Esc. F toggles focus mode and R opens review. Before uninstalling, export your records and optionally clear local data in the library. Remove the script or extension and reload the page.

![Workspace](docs/assets/screenshots/workspace.png)

## Reading and downloads

Search PDFs, restore your position, highlight text and create review cards. MP4 and HLS depend on authorized playback and browser support. PPTX is a basic preview. Animations, equations, substituted fonts and complex charts can differ.

Open [course archive](docs/assets/screenshots/archive.png). Platform order and ZIP are the defaults. Explicit order fields take precedence with response order as fallback. Natural and custom ordering are available. Filter by chapter, name, format, size, date or change. Only checked, visible entries are requested. Select original files or independent ZIP volumes. ZIP archives omit empty directories and group by actual payload (up to 64 MiB or 500 entries per volume). ZIP and browser saves have a 64 MiB per-file limit. For larger files choose original files and authorize a directory if supported. One slide deck opened in the script but timed out or failed to load in the extension. Use native preview if this occurs. DRM, missing permission and preview-only resources need the platform interface. If the volume includes a manifest, verify extracted files from the extraction directory with `sha256sum -c _Grace/checksums.sha256`. Check the browser download history or authorize a directory. Closing the panel interrupts a volume. Resume unfinished files from the beginning or retry failures. Refresh expired links and wait after rate limits. File previews can time out after 120 seconds. If you see “signal timed out”, wait for the connection to recover, switch resources and reopen the file.

Create a local snapshot explicitly. Refresh the course, inspect differences and download changes before replacing the snapshot. Missing files need manual review. Use the [library](docs/assets/screenshots/library.png) to search indexed paths, filter favorites, inspect history or manage JSON backups.

## Privacy and development

The two builds share site-origin IndexedDB in one browser profile. Site scripts may access learning records. Use separate profiles for different accounts. Back up before upgrading. Import previews conflicts and keeps existing records. Uninstalling does not clear site data. Keys stay in memory until the workspace closes. Old versions stored keys in IndexedDB. Normal backups exclude provider settings, AI caches, credentials and temporary addresses.

**Optional AI.** Discovering models contacts the provider. With consent checked, a hint, explanation or answer check can send the question, options, your draft and any platform reference answer, even when hidden. Other enabled providers may receive the same prompt if the first cannot respond. Review your draft before each request and disable providers you do not want to use. See [Privacy](PRIVACY.md).

For local checks, run `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`, `npm audit` and `npm run licenses`.

[Permissions and design](docs/architecture/0009-duplex.md) · [Compatibility](docs/compatibility/browser-matrix.md) · [Versioning](docs/VERSIONING.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md) · [AGPL-3.0-only](LICENSE) · [Scope](LICENSING.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

To build from source use Node.js 24 with `npm ci` and `npm run build`. Load the extension manually. The extension is not listed in the Chrome Web Store.

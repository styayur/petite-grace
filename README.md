# Petite Grace

Read course files, watch lectures and turn highlights into review cards on Xiaoya (`*.ai-augmented.com`). The userscript works with resources you already have permission to access.

[Download v0.5.0-rc.3](https://github.com/styayur/petite-grace/releases/tag/v0.5.0-rc.3) · [简体中文](README.zh-CN.md)

The published candidate is 0.5.0-rc.3. This branch develops Foundation. Live Xiaoya acceptance is pending. Development builds disable automatic updates.

[Architecture](docs/architecture/0007-foundation.md) · [Changelog](CHANGELOG.md)

![Course workspace](docs/assets/screenshots/workspace.png)

## Get started

1. Install Tampermonkey, ScriptCat or a compatible Chromium userscript manager.
2. Install `petite-grace.user.js` from the release above.
3. Sign in to Xiaoya, open a course and select Petite Grace at the bottom right.

Search PDFs, resume MP4/HLS playback or preview basic PPTX layouts. Animations, SmartArt, complex charts, equations and substituted fonts may render differently. Add notes and highlights to revisit in the [review workspace](docs/assets/screenshots/review.png).

## Privacy

External AI assistance requires explicit opt-in and your own provider key. Only the current question or selected context is sent. In development builds, keys stay in page-session memory and are excluded from normal exports. Third-party document previews are off by default. Session credentials are temporary and never sent with external downloads.

[Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Provider settings](docs/assets/screenshots/ai-settings.png)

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

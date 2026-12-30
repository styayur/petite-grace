# ZeroVer

Stay on 0.x.y. A minor version denotes product or architecture changes, a patch denotes fixes. Compare prereleases in alpha, beta, rc order. Use positive counters up to 19999. package.json supplies the userscript, help panel and extension version_name. Keep the lockfile in sync. [Chrome numeric versions](https://developer.chrome.com/docs/extensions/reference/manifest/version) append a fourth component. Alpha uses n, beta 20000+n, rc 40000+n and stable 65535. IndexedDB schema 3, annotation format 1 and learning backup format 1 evolve independently.

Before tagging compare the package version, built metadata, both README files, changelog, release notes, documented acceptance and Git tag. Confirm live evidence against the exact release scope. Run npm ci, npm run lint, npm run acceptance and npm run release:assets from the merged commit. Check both built packages, use the existing tag workflow and verify published files independently. Prerelease metadata disables script updates. Only stable script builds point at the GitHub Latest assets. No prerelease becomes Latest.

Use npm run build:userscript or npm run build:extension for separate builds. npm run build and npm run build:all build both. Run from a Git checkout with Node 24. The source offer embeds HEAD. Archive entry times are fixed. Acceptance timestamps intentionally describe the current run.

Migration recovery starts with a backup on the old browser profile. Review counts before import, then reopen the workspace to compare records. Do not delete the original. An interrupted transaction rolls back. Avoid downgrading a database by installing an old script against a newer schema.

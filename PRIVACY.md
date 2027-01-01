# Privacy Policy

Petite Grace stores study records in the browser. The userscript and extension share site storage within a browser profile. Scripts on the same site may be able to read these records. Use a separate profile for each account.

## Local records and course access

- Reading positions, annotations, review items, provider settings and cached AI responses stay in the browser. A normal JSON backup excludes provider settings, keys and AI caches.
- The app reads the platform session token temporarily for same-origin platform requests. It does not store the token in logs, IndexedDB, exports or analytics.
- The app loads authorized resources from the platform and its file hosts. It does not upload course files to a third-party preview service.
- The project includes no telemetry or advertising.

## Optional AI services

All providers are disabled by default. Before using one, check its terms and whether you have permission to share the material.

- Provider keys stay in memory until the workspace closes or the page reloads. Older versions stored keys in site IndexedDB. Clear historical secrets on shared devices.
- Choosing **Discover models** contacts the configured provider with its API key. This request does not include a question. The app may also check model pricing with OpenRouter.
- With consent checked, asking for a hint, explanation or answer check can send the current question, its options, your draft answer and any available platform reference answer. The reference answer can be included even when it is hidden in the reader. Check the draft and consent setting before each request. Leave sensitive information out of your answer.
- The selected provider is tried first when available. If it fails or cannot be used, the app may try other enabled providers with the same prompt. Enable only providers you trust with that material. To limit requests to one provider, disable the others.
- Provider requests omit browser credentials. The app does not add your platform session token, grades or the rest of the course to the prompt.

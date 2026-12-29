# Privacy Policy

Petite Grace is local-first.

- Reading positions, annotations, review items, provider settings, and AI response caches are stored in the browser by default.
- The platform session token is read transiently only to call the platform's same-origin APIs. It is never written to logs, IndexedDB, exports, or analytics.
- Provider keys stay in memory until the workspace closes or the page reloads. Older versions used page IndexedDB. Clear historical secrets on shared devices. Same-origin page scripts may access learning data in IndexedDB. Use separate browser profiles for separate users.
- No course content is sent to a third party unless the user explicitly enables an AI provider and initiates a request.
- AI requests contain only the current question or the smallest explicitly selected excerpt. They do not contain platform cookies, session tokens, grades, or the whole course by default.
- The app does not use a third-party document preview service and does not upload private course files by default.
- The project does not include telemetry, advertising, or background data contribution.

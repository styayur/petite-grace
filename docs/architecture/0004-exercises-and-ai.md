# ADR 0004: Exercises and Free AI

Status: accepted for v0.4.0. [Foundation](0007-foundation.md) changed key storage in v0.5.0. See the [privacy policy](../../PRIVACY.md) for current data flows.

## Exercise boundary

The exercise parser accepts sanitized text structures from fetched HTML or the current host DOM. It never injects platform HTML into the app. Question, option, verified answer and explanation fields are normalized into typed data.

Question state is keyed by `resourceId:questionId` and stored locally. The app does not submit answers to the platform.

## Provider boundary

Groq, OpenRouter, Gemini and user-configured OpenAI-compatible endpoints share one Provider Registry. Provider adapters only expose:

- model discovery
- a single chat completion request

The AI service owns consent, local caching, rate limiting, fallback and paid-model guardrails.

## Privacy and cost rules

- A question request requires the consent box to be checked. Model discovery separately contacts the configured provider.
- The prompt includes the current question, options, the user’s draft and any available platform reference answer, including a collapsed answer.
- Platform tokens, cookies, grades and whole-course data are excluded.
- v0.4.0 stored provider keys in IndexedDB. Since v0.5.0, the workspace keeps keys in memory and saves provider settings without them.
- OpenRouter models whose model metadata does not show zero pricing are blocked unless the user explicitly allows paid use.
- AI output is always labelled as AI inference, never as a platform-verified answer.

## Failure behavior

The service may retry the same prompt with other enabled providers. Disable other providers to restrict a question to one service. Reading, downloads and local review items remain usable with no API key.

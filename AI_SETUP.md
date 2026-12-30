# Telangana Echo Media — Echo AI Setup (Mistral & Gemini)

Echo AI runs strictly on the backend (`server.mjs` → `POST /api/admin/ai`). API keys are **never exposed** to the browser.

## Environment Variables (`.env`)
```env
MISTRAL_API_KEY=your_mistral_api_key
MISTRAL_MODEL=mistral-small-latest
# Optional fallback if Mistral key is absent:
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

## Available Editorial Tasks (16)
Article generation from reporter notes, grammar correction, headline suggestions, subheadlines, EN/TE/HI translation, short/detailed summary, SEO metadata, categories/tags, breaking news copy, social captions, anchor scripts, interview questions, duplicate detection (works **offline** via local Jaccard similarity at `POST /api/admin/ai/duplicates`).

## Reader Article Assistant
The public **Echo AI** button on every article provides a **strictly article-grounded** summary (extracts up to 5 key sentences directly from the article body, reads summary aloud via Echo Voice in EN/TE/HI, and links related published stories). It **never fabricates facts or quotes** and works even with zero external AI keys.

## Editorial Guardrails
- All AI-generated editorial drafts require human editor review before publication.
- Every API call is logged in SQLite `ai_usage` (`provider`, `model`, `task`, `chars_in`, `chars_out`).
- If no AI key is configured, the CMS stays fully usable and returns a clear `503` guidance message on cloud AI tasks.

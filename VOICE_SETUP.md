# Telangana Echo Media 5.0 — Echo Voice Setup (`VOICE_SETUP.md`)

- Supported languages: **English (`en-IN`)**, **తెలుగు (`te-IN`)**, **हिन्दी (`hi-IN`)**.
- **Active Engine (Zero Cost):** Browser `SpeechSynthesis` with:
  - Non-blocking `65 ms` async cancel+speak (prevents Chrome Windows click stalls)
  - Best-voice picker (`pickBestVoice`) prioritizing `Natural`, `Neural`, `Online`, `Google`, `Microsoft` voices
  - Markdown/URL cleanup (`cleanTextForSpeech`) for neat, crisp spoken audio
  - Live Sleep Timer countdown, `0.5x–2x` speed, volume, progress slider, paragraph highlighting (`requestAnimationFrame`), playlist queue, **Car Mode** (`/listen`), and **Selected Text (`Sel`)** narration
- **Automatic Live Translation Before Speech:**
  - `POST /api/public/translate` checks approved SQLite editorial columns → `translations_cache` → `MISTRAL_API_KEY` → `GEMINI_API_KEY` → `TRANSLATE_KEY`.
  - Add `MISTRAL_API_KEY` (or `GEMINI_API_KEY` / `TRANSLATE_KEY`) to `.env` to enable live Hindi/Telugu/English translation for any untranslated article.
- **Optional Cloud TTS MP3 Caching:** Set `TTS_PROVIDER` and `TTS_API_KEY` in `.env` (see [AUDIO_SETUP.md](AUDIO_SETUP.md)).

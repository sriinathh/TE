# Telangana Echo Media — Echo Voice Audio Setup

Echo Voice provides multilingual (**తెలుగు `te-IN` | English `en-IN` | हिन्दी `hi-IN`**) news narration with a sticky background mini player, active paragraph highlight, voice selection, `0.5x–2x` speed, volume, progress slider, `-10s`/`+10s` step, sleep timer, resume position, **Read Selected Text**, continuous playback, voice search, and play tracking (`/api/audio/play`).

## Default Mode (Zero Cost, Active Now)
Uses the browser's built-in **Web Speech API (`SpeechSynthesis`)** with zero external credentials required.
- Note: Telugu/Hindi voice quality varies by OS/browser (Chrome/Edge on Android and Windows usually ship `te-IN` / `hi-IN` neural or compact voices).
- Check detected voices and real DB play counts inside `/admin/audio-studio`.

## Upgrading to Cloud TTS (Optional Server-Cached Audio)
To deliver consistent high-quality studio Telugu, English, and Hindi MP3 audio across all browsers/devices:
1. Configure in `.env`:
   ```env
   TTS_PROVIDER=google # or azure / elevenlabs
   TTS_API_KEY=your_provider_api_key
   ```
2. Cache generated audio files keyed by: `{articleId}_{revision}_{lang}_{voice}_{model}.mp3` so repeat visitors never trigger redundant API billing.
3. Invalidate cached MP3s whenever an article's `updated_at` timestamp changes.

> Current status: **Browser SpeechSynthesis fallback is active and verified.** Cloud TTS provider adapter requires selecting a vendor and adding `TTS_API_KEY` to `.env`.

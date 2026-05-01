# BluffBerm

A mountain biking version of a bluff button: click **Bluff** and Gemini generates a bike-park phrase, then reads it out with a rad American TTS performance.

## Run

```bash
npm install
npm start
```

Then open `http://localhost:3000`.

## Models

- Phrase generation: `gemini-3.1-flash-lite-preview`
- Text to speech: `gemini-3.1-flash-tts-preview`
- Voice: `Puck`

The Gemini key and model settings live in `.env`.

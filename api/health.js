import { getRuntimeConfig } from "../lib/gemini.js";

export default function handler(_request, response) {
  const config = getRuntimeConfig();

  response.status(200).json({
    ok: true,
    phraseModel: config.phraseModel,
    ttsModel: config.ttsModel,
    voiceName: config.voiceName,
    hasApiKey: Boolean(config.apiKey)
  });
}

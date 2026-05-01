import "dotenv/config";
import express from "express";
import { createBluff, getRuntimeConfig } from "./lib/gemini.js";

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.static("public"));

app.get("/api/health", (_request, response) => {
  const config = getRuntimeConfig();

  response.json({
    ok: true,
    phraseModel: config.phraseModel,
    ttsModel: config.ttsModel,
    voiceName: config.voiceName,
    hasApiKey: Boolean(config.apiKey)
  });
});

app.post("/api/bluff", async (_request, response) => {
  try {
    response.json(await createBluff());
  } catch (error) {
    console.error(error);
    response.status(502).json({
      error: "Gemini could not generate a bluff right now.",
      detail: error instanceof Error ? error.message : String(error)
    });
  }
});

app.listen(port, () => {
  console.log(`BluffBerm is running at http://localhost:${port}`);
});

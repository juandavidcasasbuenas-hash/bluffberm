import { GoogleGenAI } from "@google/genai";

const phraseAngles = [
  "berms and cornering",
  "loamy trail conditions",
  "rock gardens and tech lines",
  "suspension setup",
  "tire pressure and grip",
  "flow trails and pump sections",
  "climbing excuses",
  "brake control",
  "switchbacks",
  "manuals and style",
  "dusty bike-park laps",
  "trail snacks and lift-line confidence",
  "roots and wet features",
  "enduro race chatter",
  "post-ride parking-lot analysis"
];

const surferFlavor = [
  "totally",
  "dude",
  "bro",
  "for sure",
  "no worries",
  "so dialed",
  "full send",
  "stoked",
  "bodacious",
  "mellow"
];

const fallbackPhrases = [
  "Dude, that berm was totally minty.",
  "The loam was bodacious and wildly supportive.",
  "My fork was, like, spiritually dialed today.",
  "I just surfed the roots and trusted the grip.",
  "Those switchbacks were mellow once I stopped panicking.",
  "Bro, the tire pressure was pure beach-cruiser wisdom.",
  "I let the brakes chill and followed the flow.",
  "That climb was basically character development, dude."
];

export function getRuntimeConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
    phraseModel: process.env.GEMINI_PHRASE_MODEL || "gemini-3.1-flash-lite-preview",
    ttsModel: process.env.GEMINI_TTS_MODEL || "gemini-3.1-flash-tts-preview",
    voiceName: process.env.GEMINI_TTS_VOICE || "Puck"
  };
}

export async function createBluff() {
  const config = getRuntimeConfig();

  if (!config.apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey: config.apiKey });
  const phrase = await generatePhrase(ai, config.phraseModel);
  const audioBase64 = await generateSpeech(ai, config.ttsModel, config.voiceName, phrase);

  return {
    phrase,
    audio: `data:audio/wav;base64,${audioBase64}`,
    model: {
      phrase: config.phraseModel,
      tts: config.ttsModel,
      voice: config.voiceName
    }
  };
}

async function generatePhrase(ai, phraseModel) {
  const angle = randomItem(phraseAngles);
  const flavor = randomItem(surferFlavor);
  const seed = Math.random().toString(36).slice(2, 8);
  const prompt = `
Generate one short thing a confidently bluffing American mountain biker would say.

Topic angle for this line: ${angle}.
California surfer-dude flavor to weave in naturally: ${flavor}.
Random freshness seed: ${seed}.

Rules:
- 4 to 12 words.
- Sounds rad, sunny, casual, and slightly overconfident.
- Use mountain biking variety: berms, loam, roots, rocks, suspension, grip, tire pressure, enduro, switchbacks, climbs, flow, braking, or trail snacks.
- Avoid making the phrase about clearing a gap or sending a gap unless the topic angle explicitly asks for jumps.
- Use California surfer-dude language sparingly and naturally.
- No profanity, no slurs, no brand names, no hashtags.
- Return only the phrase, with no quotation marks.

Examples:
- Dude, that berm was totally butter.
- The loam was bodacious, but the roots stayed spicy.
- I let the fork vibe through the chunk.
- Tire pressure was low-key doing emotional support.
`;

  const result = await ai.models.generateContent({
    model: phraseModel,
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      temperature: 1.25,
      maxOutputTokens: 40
    }
  });

  const text = cleanPhrase(result.text);
  return text || randomFallbackPhrase();
}

async function generateSpeech(ai, ttsModel, voiceName, phrase) {
  const speechPrompt = `
# AUDIO PROFILE: Trail Cody
## The California Trail-Surfer Dude

Trail Cody is a sunny California mountain biker who talks like a mellow surfer dude after a dusty bike-park lap. He is stoked, casual, playful, and way too confident about his trail wisdom.

### DIRECTOR'S NOTES
Style: totally bodacious California surfer-dude energy, rad American action-sports confidence, relaxed but hyped.
Pace: medium-quick with a laid-back bounce, like he is smiling through every word.
Tone: warm, beachy, stoked, and playful; avoid yelling, announcer voice, or fake aggression.
Accent: American West Coast / California.
Delivery: stretch fun words slightly when it feels natural, especially dude, gnarly, bodacious, stoked, and totally.
Do not add extra words before or after the transcript.

#### TRANSCRIPT
[stoked, sunny, surfer-dude cadence] ${phrase}
`;

  const result = await ai.models.generateContent({
    model: ttsModel,
    contents: [{ parts: [{ text: speechPrompt }] }],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    }
  });

  const pcmBase64 = result.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData?.data;
  if (!pcmBase64) {
    throw new Error("Gemini TTS response did not include inline audio data.");
  }

  const pcmBuffer = Buffer.from(pcmBase64, "base64");
  return pcmToWav(pcmBuffer).toString("base64");
}

function cleanPhrase(input = "") {
  return input
    .replace(/^```[\s\S]*?\n/, "")
    .replace(/```$/g, "")
    .replace(/^[-*\d.\s]+/, "")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .split("\n")[0]
    .slice(0, 120);
}

function randomFallbackPhrase() {
  return randomItem(fallbackPhrases);
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * channels * bitsPerSample / 8;
  const blockAlign = channels * bitsPerSample / 8;
  const wavHeader = Buffer.alloc(44);

  wavHeader.write("RIFF", 0);
  wavHeader.writeUInt32LE(36 + pcmBuffer.length, 4);
  wavHeader.write("WAVE", 8);
  wavHeader.write("fmt ", 12);
  wavHeader.writeUInt32LE(16, 16);
  wavHeader.writeUInt16LE(1, 20);
  wavHeader.writeUInt16LE(channels, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(byteRate, 28);
  wavHeader.writeUInt16LE(blockAlign, 32);
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  wavHeader.write("data", 36);
  wavHeader.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([wavHeader, pcmBuffer]);
}

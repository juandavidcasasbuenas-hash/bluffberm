import { createBluff } from "../lib/gemini.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    response.status(200).json(await createBluff());
  } catch (error) {
    console.error(error);
    response.status(502).json({
      error: "Gemini could not generate a bluff right now.",
      detail: error instanceof Error ? error.message : String(error)
    });
  }
}

const BASE = "https://openrouter.ai/api/v1";

export const TEXT_MODEL = () => process.env.OPENROUTER_TEXT_MODEL || "google/gemini-3.1-flash-lite";
export const STT_MODEL = () => process.env.OPENROUTER_STT_MODEL || "cohere/transcribe-2-nano";

async function post(path: string, body: unknown) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set");
  const res = await fetch(`${process.env.OPENROUTER_BASE_URL || BASE}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "x-title": "Braulio" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(50_000),
  });
  // Never log request bodies: they hold what a parent said about their child.
  if (!res.ok) throw new Error(`OpenRouter ${path} answered ${res.status}`);
  return res.json();
}

export async function transcribe(wav: Buffer, language: string): Promise<string> {
  const data = await post("/audio/transcriptions", {
    model: STT_MODEL(),
    input_audio: { data: wav.toString("base64"), format: "wav" },
    language,
  });
  if (typeof data.text !== "string") throw new Error("Transcription without text");
  return data.text.trim();
}

export async function askJson<T>(system: string, user: unknown, name: string, properties: Record<string, unknown>): Promise<T> {
  const data = await post("/chat/completions", {
    model: TEXT_MODEL(),
    max_tokens: 2000,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify(user) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name,
        strict: true,
        schema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
      },
    },
    // Only providers that honour the schema and do not keep prompts for training.
    provider: { require_parameters: true, data_collection: "deny" },
  });
  return JSON.parse(data.choices[0].message.content) as T;
}

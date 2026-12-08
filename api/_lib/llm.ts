export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

/** Provider-specific settings and request handling stay in this module. */
export async function callLLM(messages: ChatMessage[], system: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("LLM_CONFIGURATION");

  let response: Response;
  try {
    response = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || DEFAULT_MODEL,
        messages: [{ role: "system", content: system }, ...messages],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error("LLM_UNAVAILABLE");
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) throw new Error("LLM_CONFIGURATION");
    if (response.status === 429) throw new Error("LLM_RATE_LIMIT");
    throw new Error("LLM_UNAVAILABLE");
  }

  try {
    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null || !("choices" in payload)) {
      throw new Error("LLM_RESPONSE");
    }
    const choices = payload.choices;
    if (!Array.isArray(choices) || choices.length === 0) throw new Error("LLM_RESPONSE");
    const first: unknown = choices[0];
    if (typeof first !== "object" || first === null || !("message" in first)) {
      throw new Error("LLM_RESPONSE");
    }
    const message = first.message;
    if (typeof message !== "object" || message === null || !("content" in message)) {
      throw new Error("LLM_RESPONSE");
    }
    if (typeof message.content !== "string") throw new Error("LLM_RESPONSE");
    return message.content;
  } catch {
    throw new Error("LLM_RESPONSE");
  }
}

/**
 * Claude API wrappers for agent-hegeman.
 *
 * Two model tiers:
 *   - Sonnet (claude-sonnet-4-6)       → quality work: intake scoring, email drafts, HM updates
 *   - Haiku  (claude-haiku-4-5-20251001) → volume work: acknowledgments, simple rejections
 *
 * Both functions share the same underlying call pattern; the model name is the only difference.
 */

import Anthropic from "@anthropic-ai/sdk";

const MODEL_SONNET = "claude-sonnet-4-6";
const MODEL_HAIKU = "claude-haiku-4-5-20251001";

// Shared max token budget. Adjust per call site if needed.
const DEFAULT_MAX_TOKENS = 2048;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _client: any = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getClient(): any {
  if (_client) return _client;

  const apiKey = process.env["ANTHROPIC_API_KEY"];
  if (!apiKey) throw new Error("Missing required environment variable: ANTHROPIC_API_KEY");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _client = new (Anthropic as any)({ apiKey });
  return _client;
}

// ─── Core call ────────────────────────────────────────────────────────────────

async function callClaude(
  model: string,
  systemPrompt: string,
  userMessage: string,
  maxTokens = DEFAULT_MAX_TOKENS
): Promise<string> {
  const client = getClient();

  const response = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  // Extract text from the first content block
  const block = response.content[0];
  if (!block || block.type !== "text") {
    throw new Error(`Claude returned unexpected content type from model ${model}`);
  }

  return block.text;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Calls Claude Sonnet for quality-critical work.
 * Use for: intake scoring, draft emails for interviews/rejections, HM updates, agency briefings.
 *
 * @param systemPrompt  The system prompt (agent persona + instructions)
 * @param userMessage   The user-turn input (candidate data, context, task)
 * @param maxTokens     Optional token limit (default 2048)
 */
export async function sonnet(
  systemPrompt: string,
  userMessage: string,
  maxTokens = DEFAULT_MAX_TOKENS
): Promise<string> {
  return callClaude(MODEL_SONNET, systemPrompt, userMessage, maxTokens);
}

/**
 * Calls Claude Haiku for high-volume, lower-stakes tasks.
 * Use for: acknowledgment emails, simple status updates, early-stage rejections.
 *
 * @param systemPrompt  The system prompt (agent persona + instructions)
 * @param userMessage   The user-turn input (candidate data, context, task)
 * @param maxTokens     Optional token limit (default 2048)
 */
export async function haiku(
  systemPrompt: string,
  userMessage: string,
  maxTokens = DEFAULT_MAX_TOKENS
): Promise<string> {
  return callClaude(MODEL_HAIKU, systemPrompt, userMessage, maxTokens);
}

// ─── Utilities ────────────────────────────────────────────────────────────────

/**
 * Extracts a JSON object or array from a Claude response that may contain
 * surrounding prose or markdown fences.
 *
 * Returns null if no valid JSON is found or if the JSON doesn't match the
 * expected shape (caller is responsible for validating the returned value).
 *
 * @example
 *   const result = extractJson<{ score: number }>(claudeText);
 *   if (result) console.log(result.score);
 */
export function extractJson<T>(text: string): T | null {
  // Try to find a JSON block inside markdown fences first
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenceMatch ? fenceMatch[1]!.trim() : text.trim();

  // Find the first { or [ and the matching closing bracket
  const startBrace = candidate.indexOf("{");
  const startBracket = candidate.indexOf("[");

  let startIndex = -1;
  if (startBrace === -1 && startBracket === -1) return null;
  if (startBrace === -1) startIndex = startBracket;
  else if (startBracket === -1) startIndex = startBrace;
  else startIndex = Math.min(startBrace, startBracket);

  const jsonStr = candidate.slice(startIndex);

  try {
    return JSON.parse(jsonStr) as T;
  } catch {
    // Fallback: try the whole candidate string
    try {
      return JSON.parse(candidate) as T;
    } catch {
      return null;
    }
  }
}

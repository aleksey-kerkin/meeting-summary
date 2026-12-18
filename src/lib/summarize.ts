import { messages } from "@/lib/messages";
import { ModelOutputError, parseModelOutput } from "@/lib/parse-model-output";
import { buildUserMessage, SYSTEM_PROMPT } from "@/lib/prompt";
import type { MeetingResult } from "@/lib/schema";

export const LLM_TIMEOUT_MS = 45_000;
export const DEFAULT_LLM_BASE_URL = "https://integrate.api.nvidia.com/v1";
export const DEFAULT_LLM_MODEL = "qwen/qwen4-35b-a3b";

export type SummarizeErrorCode =
  | "config"
  | "rate_limit"
  | "timeout"
  | "upstream"
  | "network";

export class SummarizeError extends Error {
  readonly code: SummarizeErrorCode;
  readonly status: number;

  constructor(code: SummarizeErrorCode, message: string, status: number) {
    super(message);
    this.name = "SummarizeError";
    this.code = code;
    this.status = status;
  }
}

type ChatMessage = { role: "system" | "user"; content: string };

function endpoint(baseUrl: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

function readConfig(env: NodeJS.ProcessEnv) {
  const apiKey = env.LLM_API_KEY?.trim() ?? "";
  if (!apiKey) {
    throw new SummarizeError("config", messages.missingApiKey, 500);
  }

  return {
    apiKey,
    baseUrl: env.LLM_BASE_URL?.trim() || DEFAULT_LLM_BASE_URL,
    model: env.LLM_MODEL?.trim() || DEFAULT_LLM_MODEL,
  };
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function readAssistantContent(payload: unknown): string {
  if (!payload || typeof payload !== "object") throw new ModelOutputError();
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") {
    throw new ModelOutputError();
  }

  const content = (choices[0] as { message?: { content?: unknown } }).message
    ?.content;

  if (typeof content === "string" && content.trim()) return content;

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (typeof part === "string") return part;
        if (
          part &&
          typeof part === "object" &&
          "text" in part &&
          typeof part.text === "string"
        ) {
          return part.text;
        }
        return "";
      })
      .join("");
    if (text.trim()) return text;
  }

  throw new ModelOutputError();
}

export async function summarizeMeeting(
  transcript: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<MeetingResult> {
  const config = readConfig(env);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const messagesForModel: ChatMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserMessage(transcript) },
    ];

    let response: Response;
    try {
      response = await fetchImpl(endpoint(config.baseUrl), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.1,
          stream: false,
          messages: messagesForModel,
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new SummarizeError("timeout", messages.timeout, 504);
      }
      throw new SummarizeError("network", messages.network, 502);
    }

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      if (response.status === 429) {
        throw new SummarizeError("rate_limit", messages.rateLimit, 429);
      }
      throw new SummarizeError("upstream", messages.upstream, 502);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ModelOutputError();
    }

    return parseModelOutput(readAssistantContent(payload));
  } finally {
    clearTimeout(timer);
  }
}

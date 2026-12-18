import { meetingResultSchema, type MeetingResult } from "@/lib/schema";
import { messages } from "@/lib/messages";

export class ModelOutputError extends Error {
  constructor() {
    super(messages.malformed);
    this.name = "ModelOutputError";
  }
}

export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json|JSON)?[ \t]*\r?\n?([\s\S]*?)```/);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed;
}

function parseJsonObject(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) throw new ModelOutputError();
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      throw new ModelOutputError();
    }
  }
}

export function parseModelOutput(raw: string): MeetingResult {
  const parsed = parseJsonObject(stripCodeFences(raw));
  const result = meetingResultSchema.safeParse(parsed);
  if (!result.success) throw new ModelOutputError();
  return result.data;
}

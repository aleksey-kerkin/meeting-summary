import { messages } from "@/lib/messages";
import { ModelOutputError } from "@/lib/parse-model-output";
import { summarizeRequestSchema } from "@/lib/schema";
import { SummarizeError, summarizeMeeting } from "@/lib/summarize";

export const maxDuration = 60;

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: messages.invalidJson, code: "validation" },
      { status: 400 },
    );
  }

  const parsed = summarizeRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return Response.json(
      {
        error: parsed.error.issues[0]?.message ?? messages.transcriptRequired,
        code: "validation",
      },
      { status: 400 },
    );
  }

  try {
    const result = await summarizeMeeting(parsed.data.transcript);
    return Response.json(result);
  } catch (error) {
    if (error instanceof SummarizeError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }

    if (error instanceof ModelOutputError) {
      return Response.json(
        { error: error.message, code: "malformed" },
        { status: 502 },
      );
    }

    return Response.json(
      { error: messages.upstream, code: "upstream" },
      { status: 502 },
    );
  }
}

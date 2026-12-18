import { z } from "zod";
import { messages } from "@/lib/messages";

export const MAX_TRANSCRIPT_LENGTH = 50_000;

function blankToNull(value: unknown): unknown {
  if (value == null) return null;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed || /^(null|none)$/i.test(trimmed)) return null;
  return trimmed;
}

const nullablePhrase = z.preprocess(blankToNull, z.string().nullable());

export const taskSchema = z.object({
  title: z.string().trim().min(1),
  assignee: nullablePhrase,
  deadline: nullablePhrase,
});

export const meetingResultSchema = z.object({
  summary: z.string().trim().min(1),
  tasks: z.array(taskSchema),
});

export const summarizeRequestSchema = z.object({
  transcript: z
    .string({ error: messages.transcriptType })
    .superRefine((value, ctx) => {
      if (value.trim().length === 0) {
        ctx.addIssue({
          code: "custom",
          message: messages.transcriptRequired,
        });
        return;
      }

      if (value.length > MAX_TRANSCRIPT_LENGTH) {
        ctx.addIssue({
          code: "custom",
          message: messages.transcriptTooLong,
        });
      }
    }),
});

export type MeetingTask = z.infer<typeof taskSchema>;
export type MeetingResult = z.infer<typeof meetingResultSchema>;

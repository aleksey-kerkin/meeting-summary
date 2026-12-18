import { describe, expect, it } from "vitest";
import { MAX_TRANSCRIPT_LENGTH, summarizeRequestSchema } from "@/lib/schema";

const REQUIRED =
  "Вставьте текст стенограммы. Пустое поле отправить нельзя.";
const TOO_LONG =
  "Стенограмма длиннее 50 000 символов. Сократите текст и отправьте снова.";

describe("summarizeRequestSchema", () => {
  it("rejects an empty transcript", () => {
    const result = summarizeRequestSchema.safeParse({ transcript: "" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(REQUIRED);
    }
  });

  it("rejects whitespace-only text as missing, even past the length cap", () => {
    const result = summarizeRequestSchema.safeParse({
      transcript: " \n\t ".repeat(MAX_TRANSCRIPT_LENGTH),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(REQUIRED);
    }
  });

  it("rejects text longer than 50 000 characters", () => {
    const result = summarizeRequestSchema.safeParse({
      transcript: "а".repeat(MAX_TRANSCRIPT_LENGTH + 1),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(TOO_LONG);
    }
  });

  it("accepts a transcript at the length cap and keeps the original text", () => {
    const transcript = ` ${"а".repeat(MAX_TRANSCRIPT_LENGTH - 2)} `;
    const result = summarizeRequestSchema.safeParse({ transcript });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.transcript).toBe(transcript);
    }
  });

  it("accepts a normal transcript", () => {
    const transcript =
      "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";
    const result = summarizeRequestSchema.safeParse({ transcript });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.transcript).toBe(transcript);
    }
  });

  it("rejects a non-string transcript in Russian", () => {
    const result = summarizeRequestSchema.safeParse({ transcript: 12 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Поле transcript должно быть строкой.",
      );
    }
  });
});

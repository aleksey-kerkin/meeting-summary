import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT } from "@/lib/prompt";

const SPEC_EXAMPLE =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

describe("SYSTEM_PROMPT", () => {
  it("includes the spec example and keeps Friday off the task deadlines", () => {
    expect(SYSTEM_PROMPT).toContain(SPEC_EXAMPLE);
    expect(SYSTEM_PROMPT).toMatch(/пятниц/i);
    expect(SYSTEM_PROMPT).toMatch(/не .*срок/i);
    expect(SYSTEM_PROMPT).toContain("Аня");
    expect(SYSTEM_PROMPT).toContain("Борис");
    expect(SYSTEM_PROMPT).toContain('"deadline": null');
  });

  it("forbids invented assignees and deadlines and allows an empty task list", () => {
    expect(SYSTEM_PROMPT).toMatch(/не выдумывай/i);
    expect(SYSTEM_PROMPT).toMatch(/tasks/);
    expect(SYSTEM_PROMPT).toMatch(/\[\]/);
  });
});

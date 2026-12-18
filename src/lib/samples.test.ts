import { describe, expect, it } from "vitest";
import { samples } from "@/lib/samples";

describe("samples", () => {
  it("keeps the specification example verbatim", () => {
    expect(samples.map((sample) => sample.label)).toEqual([
      "Пример из ТЗ",
      "Планёрка команды",
      "Созвон без задач",
    ]);
    expect(samples[0]?.text).toBe(
      "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
    );
  });
});

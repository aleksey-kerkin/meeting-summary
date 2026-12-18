import { describe, expect, it } from "vitest";
import { formatProtocol } from "@/lib/format-protocol";

describe("formatProtocol", () => {
  it("copies the summary and only the badges that exist", () => {
    const text = formatProtocol({
      summary: "Договорились выпустить первую версию в пятницу.",
      tasks: [
        { title: "Подготовить макет", assignee: "Аня", deadline: null },
        {
          title: "Дописать интеграцию оплаты",
          assignee: "Игорь",
          deadline: "до среды",
        },
      ],
    });

    const firstTask = text.split("2. ")[0] ?? "";

    expect(text).toContain("Резюме встречи");
    expect(text).toContain("Договорились выпустить первую версию в пятницу.");
    expect(firstTask).toContain("1. Подготовить макет");
    expect(firstTask).toContain("Исполнитель: Аня");
    expect(firstTask).not.toContain("Срок:");
    expect(text).toContain("Исполнитель: Игорь");
    expect(text).toContain("Срок: до среды");
  });

  it("says that no tasks were discussed", () => {
    const text = formatProtocol({
      summary: "Статус спокойный, новых поручений нет.",
      tasks: [],
    });

    expect(text).toContain("На встрече задачи не обсуждались");
  });
});

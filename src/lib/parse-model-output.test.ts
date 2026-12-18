import { describe, expect, it } from "vitest";
import { parseModelOutput } from "@/lib/parse-model-output";

const summary = "Команда договорилась выпустить первую версию в пятницу.";
const tasks = [
  { title: "Подготовить макет", assignee: "Аня", deadline: null },
  { title: "Проверить форму", assignee: "Борис", deadline: null },
];

describe("parseModelOutput", () => {
  it("parses clean JSON and keeps explicit nulls", () => {
    const parsed = parseModelOutput(JSON.stringify({ summary, tasks }));

    expect(parsed.summary).toBe(summary);
    expect(parsed.tasks).toEqual(tasks);
  });

  it("parses JSON wrapped in a markdown fence", () => {
    const fenced = ["```json", JSON.stringify({ summary, tasks }, null, 2), "```"].join(
      "\n",
    );

    expect(parseModelOutput(fenced)).toEqual({ summary, tasks });
  });

  it("parses a fence without a language tag", () => {
    const fenced = ["```", JSON.stringify({ summary, tasks: [] }), "```"].join("\n");

    expect(parseModelOutput(fenced)).toEqual({
      summary,
      tasks: [],
    });
  });

  it("treats missing assignee and deadline as null", () => {
    const parsed = parseModelOutput(
      JSON.stringify({
        summary: "Нужно сверить чек-лист, исполнителя не назначили.",
        tasks: [{ title: "Сверить чек-лист" }],
      }),
    );

    expect(parsed.tasks).toEqual([
      { title: "Сверить чек-лист", assignee: null, deadline: null },
    ]);
  });

  it("turns blank assignee and deadline into null", () => {
    const parsed = parseModelOutput(
      JSON.stringify({
        summary: "Поручение без исполнителя и срока.",
        tasks: [{ title: "Собрать формулировки", assignee: "  ", deadline: "" }],
      }),
    );

    expect(parsed.tasks[0]).toEqual({
      title: "Собрать формулировки",
      assignee: null,
      deadline: null,
    });
  });

  it("accepts an empty task list", () => {
    const parsed = parseModelOutput(
      JSON.stringify({
        summary: "Обсудили статус, новых поручений нет.",
        tasks: [],
      }),
    );

    expect(parsed.tasks).toEqual([]);
  });

  it("rejects malformed JSON", () => {
    expect(() => parseModelOutput("конечно, вот итог встречи")).toThrow(
      /неожиданном формате/,
    );
  });

  it("rejects a payload that does not match the schema", () => {
    expect(() =>
      parseModelOutput(
        JSON.stringify({
          summary: "",
          tasks: "нет",
        }),
      ),
    ).toThrow(/неожиданном формате/);
  });
});

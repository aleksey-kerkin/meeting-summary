import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summarize/route";

const transcript =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

function request(body: unknown): Request {
  return new Request("http://localhost/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  delete process.env.LLM_API_KEY;
  delete process.env.LLM_BASE_URL;
  delete process.env.LLM_MODEL;
});

describe("POST /api/summarize", () => {
  it("does not call the model for an empty transcript", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({ transcript: "   " }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe(
      "Вставьте текст стенограммы. Пустое поле отправить нельзя.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the parsed protocol on success", async () => {
    process.env.LLM_API_KEY = "test-key";
    process.env.LLM_BASE_URL = "https://llm.example/v1";
    process.env.LLM_MODEL = "demo-model";
    const content = JSON.stringify({
      summary: "Команда договорилась выпустить первую версию в пятницу.",
      tasks: [
        { title: "Подготовить макет", assignee: "Аня", deadline: null },
        { title: "Проверить форму", assignee: "Борис", deadline: null },
      ],
    });
    const fetchMock = vi.fn<
      (url: RequestInfo | URL, init?: RequestInit) => Promise<Response>
    >(async () => jsonResponse({ choices: [{ message: { content } }] }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({ transcript }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tasks).toHaveLength(2);
    expect(body.tasks[0].deadline).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("fetch was not called");
    const [url, init] = call;
    expect(url).toBe("https://llm.example/v1/chat/completions");
    expect(init?.method).toBe("POST");
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-key");
    const sent = JSON.parse(String(init?.body)) as {
      model?: string;
      temperature?: number;
      messages?: Array<{ role?: string; content?: string }>;
    };
    expect(sent).toMatchObject({
      model: "demo-model",
      temperature: 0.1,
    });
    expect(sent.messages?.[0]?.role).toBe("system");
    expect(sent.messages?.[0]?.content).toContain(
      "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
    );
    expect(sent.messages?.[1]?.content).toContain(transcript);
  });

  it("returns an empty task list when the meeting had no action items", async () => {
    process.env.LLM_API_KEY = "test-key";
    const content = JSON.stringify({
      summary: "Статус спокойный, новых поручений нет.",
      tasks: [],
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ choices: [{ message: { content } }] })),
    );

    const response = await POST(request({ transcript: "Обсудили статус." }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tasks).toEqual([]);
  });

  it("maps an upstream 500 to a Russian error", async () => {
    process.env.LLM_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ error: "boom" }, 500)),
    );

    const response = await POST(request({ transcript }));
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error).toBe(
      "Сервис модели вернул ошибку. Попробуйте ещё раз чуть позже.",
    );
  });

  it("maps HTTP 429 to a rate-limit message", async () => {
    process.env.LLM_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ error: "slow down" }, 429)),
    );

    const response = await POST(request({ transcript }));
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(body.error).toBe(
      "Сервис модели ограничил частоту запросов. Подождите немного и повторите.",
    );
  });

  it("returns a timeout when the model does not answer", async () => {
    vi.useFakeTimers();
    process.env.LLM_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("The operation was aborted");
            error.name = "AbortError";
            reject(error);
          });
        });
      }),
    );

    const pending = POST(request({ transcript }));
    await vi.advanceTimersByTimeAsync(45_000);
    const response = await pending;
    const body = await response.json();

    expect(response.status).toBe(504);
    expect(body.error).toBe("Модель не ответила вовремя. Повторите запрос.");
  });

  it("reports a missing API key and does not call the model", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(request({ transcript }));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe(
      "Не задан ключ LLM_API_KEY. Добавьте его в переменные окружения сервера.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports malformed model output", async () => {
    process.env.LLM_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ choices: [{ message: { content: "не json" } }] }),
      ),
    );

    const response = await POST(request({ transcript }));
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error).toMatch(/неожиданном формате/);
  });
});

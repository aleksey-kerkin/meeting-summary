import { useEffect, useRef, useState } from "react";
import { formatProtocol } from "@/lib/format-protocol";
import { messages } from "@/lib/messages";
import type { MeetingResult } from "@/lib/schema";

type ProtocolStatus = "idle" | "loading" | "success" | "error";

type ProtocolPanelProps = {
  status: ProtocolStatus;
  phase: string;
  result: MeetingResult | null;
  errorMessage: string | null;
  onRetry: () => void;
};

export function ProtocolPanel({
  status,
  phase,
  result,
  errorMessage,
  onRetry,
}: ProtocolPanelProps) {
  return (
    <section
      aria-live="polite"
      aria-busy={status === "loading" ? true : undefined}
      className="flex h-full min-w-0 flex-col border border-line border-l-[3px] border-l-forest bg-card lg:min-h-[36rem]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="font-mono text-[12px] tracking-[0.16em] text-muted uppercase">
          Протокол
        </h2>
        {status === "success" && result ? <CopyButton result={result} /> : null}
      </header>

      <div className="flex flex-1 flex-col px-4 py-5 sm:px-5">
        {status === "idle" ? <IdleState /> : null}
        {status === "loading" ? <LoadingState phase={phase} /> : null}
        {status === "error" ? (
          <ErrorState message={errorMessage} onRetry={onRetry} />
        ) : null}
        {status === "success" && result ? <ResultState result={result} /> : null}
      </div>
    </section>
  );
}

function CopyButton({ result }: { result: MeetingResult }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(formatProtocol(result));
      setCopied(true);
      setCopyError(null);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError("Не удалось скопировать. Выделите текст протокола вручную.");
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void onCopy()}
        className="border border-line bg-paper px-2.5 py-1 font-mono text-[12px] text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        {copied ? "Скопировано" : "Скопировать"}
      </button>
      {copyError ? (
        <p role="alert" className="max-w-56 text-right text-[12px] leading-4 text-brick">
          {copyError}
        </p>
      ) : null}
    </div>
  );
}

function IdleState() {
  return (
    <div className="flex flex-1 flex-col justify-center border border-dashed border-line bg-paper px-4 py-8">
      <p className="font-mono text-[12px] tracking-[0.14em] text-muted uppercase">
        Пока пусто
      </p>
      <p className="mt-3 max-w-md text-[15px] leading-7 text-ink">
        Протокол появится здесь: резюме отдельно, а в задачах только тот срок,
        который назвали для самой задачи.
      </p>
    </div>
  );
}

function LoadingState({ phase }: { phase: string }) {
  return (
    <div>
      <p className="mb-5 flex items-center gap-2 font-mono text-[12px] text-forest">
        <span className="inline-block h-1.5 w-1.5 animate-pulse bg-forest" />
        {phase}
      </p>
      <div className="space-y-3" aria-hidden="true">
        <div className="h-3 w-24 bg-line" />
        <div className="h-4 w-full bg-line/80" />
        <div className="h-4 w-[92%] bg-line/80" />
        <div className="h-4 w-[68%] bg-line/80" />
        <div className="mt-6 h-3 w-16 bg-line" />
        <div className="h-16 border border-line bg-paper" />
        <div className="h-16 border border-line bg-paper" />
      </div>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="border border-line border-l-[3px] border-l-brick bg-brick-soft px-4 py-4"
    >
      <p className="font-mono text-[12px] tracking-[0.14em] text-brick uppercase">
        Не вышло разобрать
      </p>
      <p className="mt-2 text-sm leading-6 text-ink">
        {message ?? "Не удалось разобрать встречу. Повторите запрос."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-9 items-center bg-forest px-3 text-sm font-medium text-white hover:bg-forest-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        Повторить
      </button>
    </div>
  );
}

function ResultState({ result }: { result: MeetingResult }) {
  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-mono text-[12px] tracking-[0.16em] text-muted uppercase">
          Резюме встречи
        </h3>
        <p className="mt-3 max-w-[65ch] text-[16px] leading-7 text-ink">
          {result.summary}
        </p>
      </section>
      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-mono text-[12px] tracking-[0.16em] text-muted uppercase">
            Задачи
          </h3>
          <p className="font-mono text-[12px] text-muted tabular-nums">
            {result.tasks.length}
          </p>
        </div>
        {result.tasks.length === 0 ? (
          <div className="mt-3 border border-dashed border-line bg-paper px-4 py-5">
            <p className="text-[15px] leading-6 text-ink">{messages.noTasks}</p>
          </div>
        ) : (
          <ol className="mt-2">
            {result.tasks.map((task, index) => (
              <li
                key={`${task.title}-${index}`}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 border-t border-line py-4 first:border-t-0"
              >
                <span className="pt-0.5 font-mono text-[12px] text-forest tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-[15px] leading-6 text-ink">{task.title}</p>
                  {task.assignee || task.deadline ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {task.assignee ? (
                        <span className="border border-line bg-paper px-2 py-0.5 font-mono text-[11px] tracking-wide text-ink uppercase">
                          {task.assignee}
                        </span>
                      ) : null}
                      {task.deadline ? (
                        <span className="border border-forest/30 bg-moss px-2 py-0.5 font-mono text-[11px] tracking-wide text-forest uppercase">
                          {task.deadline}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

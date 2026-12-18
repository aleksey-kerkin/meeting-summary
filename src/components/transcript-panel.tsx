import type { FormEvent, KeyboardEvent } from "react";
import { formatCount } from "@/lib/format-count";
import { messages } from "@/lib/messages";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/schema";
import type { Sample } from "@/lib/samples";

type TranscriptPanelProps = {
  transcript: string;
  fieldError: string | null;
  samples: readonly Sample[];
  activeSampleId: string | null;
  loading: boolean;
  onTranscriptChange: (value: string) => void;
  onSample: (sample: Sample) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function TranscriptPanel({
  transcript,
  fieldError,
  samples,
  activeSampleId,
  loading,
  onTranscriptChange,
  onSample,
  onSubmit,
}: TranscriptPanelProps) {
  const overContentLimit =
    transcript.length > MAX_TRANSCRIPT_LENGTH && transcript.trim().length > 0;
  const visibleError = overContentLimit ? messages.transcriptTooLong : fieldError;
  const countLabel = `${formatCount(transcript.length)} / ${formatCount(MAX_TRANSCRIPT_LENGTH)}`;

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <section className="flex h-full min-w-0 flex-col border border-line bg-card focus-within:border-forest">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="font-mono text-[12px] tracking-[0.16em] text-muted uppercase">
          Стенограмма
        </h2>
        <p
          className={`font-mono text-[12px] tabular-nums ${
            transcript.length > MAX_TRANSCRIPT_LENGTH ? "text-brick" : "text-muted"
          }`}
        >
          {countLabel}
        </p>
      </header>

      <div className="px-4 pt-4 sm:px-5">
        <p className="font-mono text-[12px] tracking-[0.14em] text-muted uppercase">
          Быстрые примеры
        </p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Готовые примеры">
          {samples.map((sample) => {
            const selected = sample.id === activeSampleId;
            return (
              <button
                key={sample.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSample(sample)}
                className={`border px-2.5 py-1 text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                  selected
                    ? "border-forest bg-moss text-forest"
                    : "border-line bg-paper text-ink hover:border-forest hover:text-forest"
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-1 flex-col" noValidate>
        <label className="sr-only" htmlFor="transcript">
          Текст стенограммы
        </label>
        <textarea
          id="transcript"
          name="transcript"
          value={transcript}
          onChange={(event) => onTranscriptChange(event.target.value)}
          onKeyDown={onKeyDown}
          spellCheck
          aria-invalid={visibleError ? true : undefined}
          aria-describedby={visibleError ? "transcript-error" : "transcript-hint"}
          placeholder="Вставьте стенограмму: кто что сказал и о чём договорились."
          className="min-h-72 w-full flex-1 resize-y bg-transparent px-4 py-4 text-[15px] leading-7 text-ink outline-none placeholder:text-muted/70 sm:px-5 lg:min-h-[28rem]"
        />
        {visibleError ? (
          <p
            id="transcript-error"
            role="alert"
            className="mx-4 mb-3 border border-brick/20 bg-brick-soft px-3 py-2 text-sm leading-5 text-brick sm:mx-5"
          >
            {visibleError}
          </p>
        ) : (
          <p id="transcript-hint" className="sr-only">
            Пустой текст не отправляется на сервер.
          </p>
        )}
        <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:px-5">
          <p className="text-[13px] leading-5 text-muted">
            Пустой текст не отправляется. Ctrl+Enter — разобрать.
          </p>
          <button
            type="submit"
            disabled={loading || overContentLimit}
            className="inline-flex h-10 w-full items-center justify-center whitespace-nowrap bg-forest px-4 text-sm font-medium text-white transition-colors hover:bg-forest-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Разбираем…" : "Разобрать встречу"}
          </button>
        </div>
      </form>
    </section>
  );
}

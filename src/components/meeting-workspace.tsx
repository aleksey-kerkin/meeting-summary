"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ProtocolPanel } from "@/components/protocol-panel";
import { TranscriptPanel } from "@/components/transcript-panel";
import { messages } from "@/lib/messages";
import { meetingResultSchema, summarizeRequestSchema, type MeetingResult } from "@/lib/schema";
import { samples, type Sample } from "@/lib/samples";

const PHASES = [
  "Читаю стенограмму…",
  "Собираю резюме…",
  "Сверяю поручения и сроки…",
] as const;

type Status = "idle" | "loading" | "success" | "error";

async function requestSummary(transcript: string): Promise<MeetingResult> {
  let response: Response;
  try {
    response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    });
  } catch {
    throw new Error(
      "Не удалось связаться с сервером. Проверьте соединение и повторите.",
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Не удалось разобрать встречу. Повторите запрос.";
    throw new Error(message);
  }

  const parsed = meetingResultSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(messages.malformed);
  }
  return parsed.data;
}

export function MeetingWorkspace() {
  const [transcript, setTranscript] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<MeetingResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const submittedTranscript = useRef("");
  const requestId = useRef(0);
  const protocolRef = useRef<HTMLDivElement>(null);

  const activeSampleId =
    samples.find((sample) => sample.text === transcript)?.id ?? null;

  useEffect(() => {
    if (status !== "loading") return;
    const timer = window.setInterval(() => {
      setPhaseIndex((current) => (current + 1) % PHASES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== "loading") return;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    protocolRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [status]);

  async function run(text: string) {
    const id = requestId.current + 1;
    requestId.current = id;
    setPhaseIndex(0);
    setStatus("loading");
    setResult(null);
    setErrorMessage(null);

    try {
      const protocol = await requestSummary(text);
      if (id !== requestId.current) return;
      setResult(protocol);
      setStatus("success");
    } catch (error) {
      if (id !== requestId.current) return;
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Не удалось разобрать встречу. Повторите запрос.",
      );
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;

    const parsed = summarizeRequestSchema.safeParse({ transcript });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? messages.transcriptRequired);
      return;
    }

    setFieldError(null);
    submittedTranscript.current = parsed.data.transcript;
    void run(parsed.data.transcript);
  }

  function onSample(sample: Sample) {
    setTranscript(sample.text);
    setFieldError(null);
  }

  function onRetry() {
    if (status === "loading") return;
    const text = submittedTranscript.current;
    if (!text) return;
    void run(text);
  }

  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-2">
      <TranscriptPanel
        transcript={transcript}
        fieldError={fieldError}
        samples={samples}
        activeSampleId={activeSampleId}
        loading={status === "loading"}
        onTranscriptChange={(value) => {
          setTranscript(value);
          setFieldError(null);
        }}
        onSample={onSample}
        onSubmit={onSubmit}
      />
      <div ref={protocolRef} className="h-full">
        <ProtocolPanel
          status={status}
          phase={PHASES[phaseIndex] ?? PHASES[0]}
          result={result}
          errorMessage={errorMessage}
          onRetry={onRetry}
        />
      </div>
    </div>
  );
}

import { MeetingWorkspace } from "@/components/meeting-workspace";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      <header className="border-b border-line pb-5">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-[12px] tracking-[0.18em] text-muted uppercase">
            Протокол
          </p>
          <p className="font-mono text-[12px] text-muted">стенограмма → задачи</p>
        </div>
        <h1 className="mt-2 text-[1.75rem] leading-tight font-semibold tracking-tight text-ink">
          Резюме встречи
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted">
          Превращаем стенограмму в резюме и задачи, не перенося общую дату релиза
          на чужие поручения.
        </p>
      </header>
      <main className="flex-1 pt-6">
        <MeetingWorkspace />
      </main>
      <footer className="mt-8 border-t border-line pt-4">
        <p className="font-mono text-[12px] text-muted">
          Ключ модели остаётся на сервере. В браузер уходит только протокол.
        </p>
      </footer>
    </div>
  );
}

import { messages } from "@/lib/messages";
import type { MeetingResult } from "@/lib/schema";

export function formatProtocol(result: MeetingResult): string {
  const lines = ["Резюме встречи", result.summary.trim(), "", "Задачи"];

  if (result.tasks.length === 0) {
    lines.push(messages.noTasks);
    return lines.join("\n");
  }

  result.tasks.forEach((task, index) => {
    lines.push(`${index + 1}. ${task.title}`);
    if (task.assignee) lines.push(`   Исполнитель: ${task.assignee}`);
    if (task.deadline) lines.push(`   Срок: ${task.deadline}`);
  });

  return lines.join("\n");
}

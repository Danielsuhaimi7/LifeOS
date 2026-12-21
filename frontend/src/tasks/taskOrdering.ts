export function compareCompletion(leftComplete: boolean, rightComplete: boolean) {
  return Number(leftComplete) - Number(rightComplete);
}

export type TaskView = "all" | "today" | "upcoming" | "overdue" | "completed";

export function matchesTaskView(view: TaskView, closed: boolean, due: string, today: string) {
  if (view === "all") return true;
  if (view === "completed") return closed;
  if (closed || !due) return false;
  if (view === "today") return due === today;
  if (view === "upcoming") return due > today;
  return due < today;
}

export const taskViews: { id: TaskView; label: string }[] = [
  { id: "all", label: "All tasks" }, { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" }, { id: "overdue", label: "Overdue" },
  { id: "completed", label: "Completed" },
];

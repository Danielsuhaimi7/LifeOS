import { useEffect, useState } from "react";
import { NavLink } from "react-router";
import { CategoryManager } from "./CategoryManager";
import { renameTaskCategory, subscribeToTasks, type LifeTask } from "../tasks/taskRepository";

export function ConnectedCategorySettings({ userId }: { userId: string }) {
  const [tasks, setTasks] = useState<LifeTask[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => subscribeToTasks(userId, (items) => { setTasks(items); setLoaded(true); setError(""); },
    () => { setError("Task categories could not be loaded."); setLoaded(false); }), [userId]);
  const discovered = tasks.flatMap((task) => task.category ? [{ kind: "task" as const, name: task.category }] : []);
  return <>
    {error && <p role="alert" className="task-form-error">{error}</p>}
    {loaded && <CategoryManager scope={`connected:${userId}`} kinds={["task"]} discovered={discovered}
      onRename={(_kind, oldName, newName) => renameTaskCategory(userId, oldName, newName)}
      note="Task names are updated on existing tasks when renamed. The category list and archive choices are saved in this browser." />}
    <p className="settings-note">Manage income and expense categories in <NavLink className="dashboard-more-link" to="/finance">Finance → Categories &amp; budgets</NavLink>.</p>
  </>;
}

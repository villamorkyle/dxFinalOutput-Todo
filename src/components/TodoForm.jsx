import { useState } from "react";

const TodoForm = ({ onAdd, loading, error }) => {
  const [task, setTask] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTask = task.trim();

    if (!trimmedTask || loading) {
      return;
    }

    const added = await onAdd({
      task: trimmedTask,
      dueDate: dueDate || null,
      priority,
      category: category.trim() || null,
    });

    if (added) {
      setTask("");
      setDueDate("");
      setPriority("medium");
      setCategory("");
    }
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="new-task">
          Add a task
        </label>
        <input
          autoComplete="off"
          className="theme-input min-h-12 min-w-0 flex-1 rounded-xl border px-4 text-sm shadow-sm transition placeholder:text-slate-400 focus:ring-4"
          id="new-task"
          maxLength={200}
          onChange={(event) => setTask(event.target.value)}
          placeholder="What needs to get done?"
          value={task}
        />
        <button
          className="theme-accent-button theme-accent-shadow inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          disabled={!task.trim() || loading}
          type="submit"
        >
          {loading ? "Adding…" : "Add task"}
        </button>
      </div>

      <details className="group">
        <summary className="theme-text-muted inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-xs font-semibold transition hover:bg-black/5">
          <span>Add details</span>
          <span className="transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
        </summary>
        <div className="grid gap-3 pt-3 sm:grid-cols-3">
          <label className="theme-text-muted grid gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            Due date
            <input
              className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal shadow-sm transition"
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </label>
          <label className="theme-text-muted grid gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            Priority
            <select
              className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal shadow-sm transition"
              onChange={(event) => setPriority(event.target.value)}
              value={priority}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="theme-text-muted grid gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            Category
            <input
              className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal shadow-sm transition"
              maxLength={40}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="e.g. Work, Personal"
              value={category}
            />
          </label>
        </div>
      </details>

      {error && (
        <p className="theme-error-text col-span-full text-xs leading-5" role="alert">
          Couldn’t add that task. {error.message}
        </p>
      )}
    </form>
  );
};

export default TodoForm;

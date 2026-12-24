import { useState } from "react";

const getToday = () => {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
};

const formatDate = (date) =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const TodoListItem = ({
  task,
  index,
  completed,
  updatingId,
  onToggleCompletion,
  onSaveEdit,
  onPlanTask,
  isPlanning,
}) => {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(task.task);
  const [dueDate, setDueDate] = useState(task.due_date || "");
  const [priority, setPriority] = useState(task.priority || "medium");
  const [category, setCategory] = useState(task.category || "");
  const isOverdue = !completed && task.due_date && task.due_date < getToday();

  const handleSave = async (event) => {
    event.preventDefault();
    const trimmedTask = text.trim();

    if (!trimmedTask) {
      return;
    }

    const saved = await onSaveEdit(task.id, {
      task: trimmedTask,
      dueDate: dueDate || null,
      priority,
      category: category.trim() || null,
    });

    if (saved) {
      setEditing(false);
    }
  };

  const beginEditing = () => {
    setText(task.task);
    setDueDate(task.due_date || "");
    setPriority(task.priority || "medium");
    setCategory(task.category || "");
    setEditing(true);
  };

  if (editing) {
    return (
      <li className="theme-edit-panel rounded-2xl border p-3.5 shadow-sm sm:p-4" aria-label={`Editing ${task.task}`}>
        <form className="grid gap-2 sm:grid-cols-2" onSubmit={handleSave}>
          <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:col-span-2">
            Task
            <input
              autoFocus
              className="theme-input min-h-11 rounded-xl border px-3.5 text-sm font-normal normal-case tracking-normal shadow-sm"
              maxLength={200}
              onChange={(event) => setText(event.target.value)}
              value={text}
            />
          </label>
          <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider">
            Due date
            <input
              className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal shadow-sm"
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </label>
          <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider">
            Priority
            <select
              className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal shadow-sm"
              onChange={(event) => setPriority(event.target.value)}
              value={priority}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:col-span-2">
            Category
            <input
              className="theme-input min-h-11 rounded-xl border px-3.5 text-sm font-normal normal-case tracking-normal shadow-sm"
              maxLength={40}
              onChange={(event) => setCategory(event.target.value)}
              value={category}
            />
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              className="theme-control min-h-11 rounded-xl border px-4 text-xs font-semibold transition hover:-translate-y-0.5"
              onClick={() => setEditing(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="theme-accent-button theme-accent-shadow min-h-11 rounded-xl px-4 text-xs font-semibold transition hover:-translate-y-0.5 disabled:opacity-50"
              disabled={!text.trim() || updatingId === task.id}
              type="submit"
            >
              {updatingId === task.id ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      aria-label={`${completed ? "Completed" : "Active"} task: ${task.task}`}
      className="theme-task-row group flex flex-col gap-3 rounded-2xl border p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:gap-4 sm:p-4"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="theme-accent-soft theme-accent-text grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-extrabold ring-1 ring-inset ring-[var(--accent-soft)]"
          aria-hidden="true"
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={`theme-text-primary break-words text-sm font-semibold leading-5 ${completed ? "line-through opacity-70" : ""}`}
          >
            {task.task}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`theme-priority-badge theme-priority-${task.priority || "medium"} capitalize`}>
              <span className="sr-only">Priority: </span>
              {task.priority || "medium"}
            </span>
            {task.category && (
              <span className="theme-category-badge">
                <span className="sr-only">Category: </span>
                {task.category}
              </span>
            )}
            {task.due_date && (
              <span
                className={`theme-due-date ${isOverdue ? "theme-error-text font-semibold" : ""}`}
              >
                {isOverdue ? "Overdue · " : "Due "}
                {formatDate(task.due_date)}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-1.5 sm:shrink-0">
        {onPlanTask && (
          <button
            aria-controls={`task-coach-${task.id}`}
            aria-expanded={isPlanning}
            aria-label={isPlanning ? `Hide plan for ${task.task}` : `Plan this task: ${task.task}`}
            className={`min-h-11 rounded-xl px-3 text-xs font-bold transition hover:-translate-y-0.5 ${isPlanning ? "theme-accent-soft theme-accent-text" : "theme-control border"}`}
            onClick={(event) => onPlanTask(task, event.currentTarget)}
            type="button"
          >
            {isPlanning ? "Hide plan" : "Plan this task"}
          </button>
        )}
        <button
          aria-label={`Edit ${task.task}`}
          className="theme-control min-h-11 rounded-xl border px-3 text-xs font-semibold transition hover:-translate-y-0.5"
          disabled={updatingId === task.id}
          onClick={beginEditing}
          type="button"
        >
          Edit
        </button>
        <button
          aria-label={completed ? `Reopen ${task.task}` : `Complete ${task.task}`}
          className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-xs font-bold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${completed ? "theme-control border" : "theme-accent-soft theme-accent-text"}`}
          disabled={updatingId === task.id}
          onClick={() => onToggleCompletion(task, !completed)}
          type="button"
        >
          {updatingId === task.id
            ? "Saving…"
            : completed
              ? "Reopen"
              : "Complete"}
        </button>
      </div>
    </li>
  );
};

const TodoList = ({
  tasks,
  onToggleCompletion,
  onSaveEdit,
  updatingId,
  completed = false,
  emptyMessage,
  onPlanTask,
  planningTaskId,
}) => {
  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-10 text-center">
        <span
          className="theme-accent-soft theme-accent-text grid h-12 w-12 place-items-center rounded-2xl text-2xl"
          aria-hidden="true"
        >
          ✦
        </span>
        <h3 className="theme-text-primary mb-1 mt-4 text-sm font-bold">
          {emptyMessage || (completed ? "Nothing completed yet" : "Your list is clear")}
        </h3>
        <p className="theme-text-muted max-w-xs text-[13px] leading-5">
          {completed
            ? "Tasks you complete will show up here."
            : "Add a task above and take the first small step."}
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-2.5 pt-5">
      {tasks.map((task, index) => (
        <TodoListItem
          completed={completed}
          index={index}
          key={task.id}
          onSaveEdit={onSaveEdit}
          onToggleCompletion={onToggleCompletion}
          onPlanTask={onPlanTask}
          isPlanning={planningTaskId === task.id}
          task={task}
          updatingId={updatingId}
        />
      ))}
    </ul>
  );
};

export default TodoList;

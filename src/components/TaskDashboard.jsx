import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import TodoForm from "./TodoForm";
import TodoList from "./TodoList";
import TaskAssistant from "./TaskAssistant";
import UndoBanner from "./UndoBanner";
import {
  ADD_TASK,
  GET_TASKS,
  UPDATE_TASK_DETAILS,
  UPDATE_TASK_COMPLETION,
} from "../graphql/queries";

const getToday = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

const EMPTY_TASKS = [];

const sortTasks = (tasks, sortBy) => {
  const priorityRank = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((first, second) => {
    if (sortBy === "priority") {
      return (
        (priorityRank[first.priority] ?? 1) -
        (priorityRank[second.priority] ?? 1)
      );
    }
    if (sortBy === "due_date") {
      return (first.due_date || "9999-12-31").localeCompare(
        second.due_date || "9999-12-31",
      );
    }
    if (sortBy === "task") {
      return first.task.localeCompare(second.task);
    }
    return 0;
  });
};

const TaskDashboard = () => {
  const { data, error: queryError, loading, refetch } = useQuery(GET_TASKS);
  const [addTask, { error: addError, loading: adding }] = useMutation(
    ADD_TASK,
    {
      refetchQueries: [{ query: GET_TASKS }],
      awaitRefetchQueries: true,
    },
  );
  const [updateTaskDetails, { error: detailsError }] = useMutation(
    UPDATE_TASK_DETAILS,
    {
      refetchQueries: [{ query: GET_TASKS }],
      awaitRefetchQueries: true,
    },
  );
  const [updateTaskCompletion, { error: completionError }] = useMutation(
    UPDATE_TASK_COMPLETION,
    {
      refetchQueries: [{ query: GET_TASKS }],
      awaitRefetchQueries: true,
    },
  );
  const [updatingId, setUpdatingId] = useState(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [undoTask, setUndoTask] = useState(null);
  const [assistantTaskId, setAssistantTaskId] = useState(null);
  const assistantTriggerRef = useRef(null);
  const tasks = data?.tasks || EMPTY_TASKS;
  const activeTasks = tasks.filter((task) => !task.is_completed);
  const completedTasks = tasks.filter((task) => task.is_completed);
  const assistantTask = activeTasks.find((task) => task.id === assistantTaskId);
  const closeAssistant = useCallback(() => setAssistantTaskId(null), []);
  const overdueCount = activeTasks.filter(
    (task) => task.due_date && task.due_date < getToday(),
  ).length;
  const categories = useMemo(
    () =>
      [...new Set(tasks.map((task) => task.category).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [tasks],
  );
  const matchesSearchAndFilters = (task) =>
    (!search ||
      `${task.task} ${task.category || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())) &&
    (priorityFilter === "all" || task.priority === priorityFilter) &&
    (categoryFilter === "all" || task.category === categoryFilter);
  const today = getToday();
  const visibleActiveTasks = sortTasks(
    activeTasks.filter((task) => {
      if (!matchesSearchAndFilters(task)) return false;
      if (activeFilter === "overdue")
        return task.due_date && task.due_date < today;
      if (activeFilter === "today") return task.due_date === today;
      return true;
    }),
    sortBy,
  );
  const visibleCompletedTasks = sortTasks(
    completedTasks.filter(matchesSearchAndFilters),
    sortBy,
  );
  const hasActiveFilters = Boolean(
    search.trim() ||
    activeFilter !== "all" ||
    priorityFilter !== "all" ||
    categoryFilter !== "all" ||
    sortBy !== "default",
  );
  const clearFilters = () => {
    setSearch("");
    setActiveFilter("all");
    setPriorityFilter("all");
    setCategoryFilter("all");
    setSortBy("default");
  };

  useEffect(() => {
    if (!assistantTask && assistantTriggerRef.current) {
      assistantTriggerRef.current.focus();
      assistantTriggerRef.current = null;
    }
  }, [assistantTask]);

  const handleAdd = async (taskDetails) => {
    try {
      await addTask({ variables: taskDetails });
      return true;
    } catch (mutationError) {
      console.error("Could not add task:", mutationError);
      return false;
    }
  };

  const handleSaveEdit = async (id, taskDetails) => {
    setUpdatingId(id);
    try {
      await updateTaskDetails({ variables: { id, ...taskDetails } });
      return true;
    } catch (mutationError) {
      console.error("Could not update task details:", mutationError);
      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleCompletion = async (task, isCompleted) => {
    setUpdatingId(task.id);
    try {
      await updateTaskCompletion({ variables: { id: task.id, isCompleted } });
      if (isCompleted) {
        setUndoTask(task);
      } else if (undoTask?.id === task.id) {
        setUndoTask(null);
      }
      return true;
    } catch (mutationError) {
      console.error("Could not update task completion:", mutationError);
      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUndoCompletion = async () => {
    if (undoTask) {
      const restored = await handleToggleCompletion(undoTask, false);
      if (restored) setUndoTask(null);
    }
  };

  return (
    <div
      className={`mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start px-0 transition-[grid-template-columns] duration-300 ease-out lg:px-8 ${assistantTask ? "xl:grid-cols-2 xl:gap-6" : ""}`}
    >
      {assistantTask && (
        <button
          aria-hidden="true"
          className="fixed inset-0 z-40 cursor-default bg-slate-950/35 backdrop-blur-[1px] xl:bg-slate-950/15"
          onClick={closeAssistant}
          tabIndex={-1}
          type="button"
        />
      )}
      <main
        id="main-content"
        tabIndex={-1}
        aria-hidden={assistantTask ? "true" : undefined}
        className={`mx-auto w-full min-w-0 max-w-5xl space-y-5 px-4 py-6 transition-[width,transform] duration-300 ease-out sm:px-6 sm:py-8 lg:px-8 ${assistantTask ? "xl:mx-0" : ""}`}
      >
        <section className="theme-hero relative isolate overflow-hidden rounded-[1.75rem] border p-5 shadow-lg shadow-slate-900/5 sm:p-7">
          <div className="theme-hero-orb pointer-events-none absolute -right-20 -top-32 -z-10 h-64 w-64 rounded-full blur-3xl" />
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div>
              <p className="theme-accent-text mb-2 inline-flex items-center gap-2 text-[10px] font-extrabold tracking-[0.18em]">
                <span
                  className="theme-accent-dot h-2 w-2 rounded-full"
                  aria-hidden="true"
                />
                YOUR DAY, AT A GLANCE
              </p>
              <h1 className="theme-text-primary max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                Make room for what matters.
              </h1>
              <p className="theme-text-secondary mt-2 max-w-md text-sm leading-6">
                Keep your next step clear and your day moving.
              </p>
              <time
                className="theme-accent-soft theme-accent-text mt-3 inline-flex rounded-full border border-[var(--border-color)] px-3 py-1.5 text-xs font-semibold"
                dateTime={getToday()}
              >
                {new Intl.DateTimeFormat(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                }).format(new Date())}
              </time>
            </div>

            <div
              className="grid grid-cols-3 gap-2 sm:min-w-[246px]"
              role="group"
              aria-label="Task summary"
            >
              <div
                role="group"
                className="theme-stat-card rounded-xl border px-3 py-2.5"
                aria-label={`${activeTasks.length} ${activeTasks.length === 1 ? "task" : "tasks"}`}
              >
                <span className="theme-text-muted block text-[9px] font-bold uppercase tracking-wider">
                  Active
                </span>
                <span className="theme-accent-text mt-0.5 block text-xl font-extrabold">
                  {activeTasks.length}
                </span>
              </div>
              <div
                className="theme-stat-card rounded-xl border px-3 py-2.5"
                role="group"
                aria-label={`${completedTasks.length} completed ${completedTasks.length === 1 ? "task" : "tasks"}`}
              >
                <span className="theme-text-muted block text-[9px] font-bold uppercase tracking-wider">
                  Done
                </span>
                <span className="theme-text-primary mt-0.5 block text-xl font-extrabold">
                  {completedTasks.length}
                </span>
              </div>
              <div
                className="theme-stat-card rounded-xl border px-3 py-2.5"
                role="group"
                aria-label={`${overdueCount} overdue ${overdueCount === 1 ? "task" : "tasks"}`}
              >
                <span className="theme-text-muted block text-[9px] font-bold uppercase tracking-wider">
                  Overdue
                </span>
                <span
                  className={`mt-0.5 block text-xl font-extrabold ${overdueCount ? "theme-error-text" : "theme-text-primary"}`}
                >
                  {overdueCount}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="theme-surface rounded-[1.75rem] border p-4 shadow-xl shadow-slate-900/5 sm:p-7 lg:p-8"
          aria-labelledby="tasks-heading"
        >
          <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
            <div>
              <p className="theme-text-muted mb-1 text-[10px] font-extrabold tracking-[0.18em]">
                YOUR WORKSPACE
              </p>
              <h2
                className="theme-text-primary text-xl font-bold tracking-tight sm:text-2xl"
                id="tasks-heading"
              >
                Tasks
              </h2>
            </div>
            <span className="theme-accent-soft theme-accent-text rounded-full px-3 py-1.5 text-xs font-bold">
              {activeTasks.length} to do
            </span>
          </div>

          <div className="theme-compose mb-5 rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <span
                className="theme-accent-soft theme-accent-text grid h-8 w-8 place-items-center rounded-xl text-base font-semibold"
                aria-hidden="true"
              >
                ＋
              </span>
              <div>
                <h3 className="theme-text-primary text-sm font-bold">
                  What needs your attention?
                </h3>
                <p className="theme-text-muted mt-0.5 text-xs">
                  Add the title now; details are optional.
                </p>
              </div>
            </div>
            <TodoForm onAdd={handleAdd} loading={adding} error={addError} />
          </div>

          {(completionError || detailsError) && (
            <p
              className="theme-error-surface theme-error-text mb-4 rounded-2xl border p-3.5 text-xs leading-5"
              role="alert"
            >
              Couldn’t update that task.{" "}
              {(completionError || detailsError).message}
            </p>
          )}

          {undoTask && (
            <UndoBanner
              key={undoTask.id}
              onExpire={setUndoTask}
              onUndo={handleUndoCompletion}
              task={undoTask}
            />
          )}

          <div className="theme-filter-panel mb-5 rounded-2xl border p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="theme-text-primary text-sm font-bold">
                  Your task list
                </h3>
                <p className="theme-text-muted mt-0.5 text-xs">
                  Search, filter, or sort when you need to.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="theme-text-muted text-xs"
                  role="status"
                  aria-live="polite"
                >
                  {visibleActiveTasks.length} active{" "}
                  {visibleActiveTasks.length === 1 ? "task" : "tasks"} shown
                </span>
                {hasActiveFilters && (
                  <button
                    className="theme-accent-text min-h-11 rounded-lg px-2 text-xs font-semibold transition hover:bg-[var(--accent-soft)]"
                    onClick={clearFilters}
                    type="button"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:col-span-2">
                Search tasks
                <input
                  className="theme-input min-h-11 rounded-xl border px-3.5 text-sm font-normal normal-case tracking-normal"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Task or category"
                  type="search"
                  value={search}
                />
              </label>
              <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                Priority
                <select
                  className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal"
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  value={priorityFilter}
                >
                  <option value="all">All priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
              <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                Category
                <select
                  className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal"
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  value={categoryFilter}
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="theme-text-muted grid gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:col-span-2 lg:col-span-2">
                Sort active and completed tasks
                <select
                  className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal"
                  onChange={(event) => setSortBy(event.target.value)}
                  value={sortBy}
                >
                  <option value="default">Default order</option>
                  <option value="due_date">Due date</option>
                  <option value="priority">Priority (high first)</option>
                  <option value="task">Task name</option>
                </select>
              </label>
              <fieldset className="sm:col-span-2 lg:col-span-2">
                <legend className="theme-text-muted mb-1.5 text-[10px] font-bold uppercase tracking-wider">
                  Due date
                </legend>
                <div
                  className="flex min-h-11 flex-wrap items-center gap-1 rounded-xl p-1"
                  role="group"
                  aria-label="Filter active tasks"
                >
                  {[
                    ["all", "All"],
                    ["today", "Today"],
                    ["overdue", "Overdue"],
                  ].map(([value, label]) => (
                    <button
                      aria-pressed={activeFilter === value}
                      className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition ${activeFilter === value ? "theme-option-active border" : "theme-control"}`}
                      key={value}
                      onClick={() => setActiveFilter(value)}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          {queryError ? (
            <div
              className="theme-error-surface flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <div>
                <h3 className="theme-error-title text-sm font-bold">
                  We couldn’t load your tasks
                </h3>
                <p className="theme-text-secondary mt-1.5 break-words text-xs leading-5">
                  {queryError.message}
                </p>
              </div>
              <button
                className="theme-control inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border px-4 text-[13px] font-semibold transition"
                onClick={() => refetch()}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : loading && !data ? (
            <div
              className="theme-text-secondary flex min-h-[150px] items-center justify-center gap-3 text-sm"
              aria-live="polite"
            >
              <span
                className="theme-spinner h-5 w-5 animate-spin rounded-full border-2 motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>Loading your tasks…</span>
            </div>
          ) : (
            <TodoList
              onSaveEdit={handleSaveEdit}
              onToggleCompletion={handleToggleCompletion}
              onPlanTask={(task, trigger) => {
                assistantTriggerRef.current = trigger;
                setAssistantTaskId(task.id);
              }}
              planningTaskId={assistantTaskId}
              emptyMessage={
                activeTasks.length
                  ? "No active tasks match these filters"
                  : undefined
              }
              tasks={visibleActiveTasks}
              updatingId={updatingId}
            />
          )}
        </section>

        <section
          className="theme-surface rounded-[1.75rem] border p-4 shadow-lg shadow-slate-900/5 sm:p-7"
          aria-labelledby="completed-heading"
        >
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-xl">
              <span className="flex items-center gap-3">
                <span
                  className="theme-completed-icon grid h-10 w-10 place-items-center rounded-xl text-base font-bold"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span>
                  <span
                    className="theme-text-primary block text-lg font-bold tracking-tight"
                    id="completed-heading"
                  >
                    Completed tasks
                  </span>
                  <span className="theme-text-muted mt-0.5 block text-xs">
                    A record of the progress you’ve made.
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="theme-surface theme-text-secondary rounded-xl border px-3 py-1.5 text-xs font-bold">
                  {completedTasks.length}
                </span>
                <span
                  className="theme-text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                >
                  V
                </span>
              </span>
            </summary>
            <div className="pt-2">
              {queryError ? (
                <p className="theme-text-secondary mt-4 text-xs">
                  Completed tasks are unavailable until the task list loads.
                </p>
              ) : !loading || data ? (
                <TodoList
                  completed
                  onSaveEdit={handleSaveEdit}
                  onToggleCompletion={handleToggleCompletion}
                  emptyMessage={
                    completedTasks.length
                      ? "No completed tasks match these filters"
                      : undefined
                  }
                  tasks={visibleCompletedTasks}
                  updatingId={updatingId}
                />
              ) : null}
            </div>
          </details>
        </section>

        <p className="theme-text-muted pb-3 text-center text-[11px]">
          Your list is private and available only to your signed-in account.
        </p>
      </main>
      {assistantTask && (
        <div className="fixed inset-0 z-50 flex justify-end xl:sticky xl:inset-auto xl:top-24 xl:col-start-2 xl:row-start-1 xl:block xl:h-[calc(100vh-7rem)] xl:min-w-0">
          <TaskAssistant
            key={assistantTask.id}
            onClose={closeAssistant}
            task={assistantTask}
          />
        </div>
      )}
    </div>
  );
};

export default TaskDashboard;

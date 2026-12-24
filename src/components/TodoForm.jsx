import { useState } from 'react';

const TodoForm = ({ onAdd, loading, error }) => {
  const [task, setTask] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTask = task.trim();

    if (!trimmedTask || loading) {
      return;
    }

    const added = await onAdd(trimmedTask);
    if (added) {
      setTask('');
    }
  };

  return (
    <form className="grid grid-cols-1 gap-2.5 border-b theme-border pb-6 sm:grid-cols-[minmax(0,1fr)_auto]" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="new-task">Add a task</label>
      <input
        autoComplete="off"
        className="theme-input min-h-12 w-full rounded-xl border px-4 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-4"
        id="new-task"
        maxLength={200}
        onChange={(event) => setTask(event.target.value)}
        placeholder="What needs to get done?"
        value={task}
      />
      <button
        className="theme-accent-button theme-accent-shadow inline-flex min-h-12 items-center justify-center rounded-xl px-5 text-sm font-bold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:min-w-28"
        disabled={!task.trim() || loading}
        type="submit"
      >
        {loading ? 'Adding…' : 'Add task'}
      </button>
      {error && (
        <p className="theme-error-text col-span-full text-xs leading-5" role="alert">
          Couldn’t add that task. {error.message}
        </p>
      )}
    </form>
  );
};

export default TodoForm;
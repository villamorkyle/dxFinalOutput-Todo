const TodoList = ({ tasks, onToggleCompletion, updatingId, completed = false }) => {
  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-10 text-center">
        <span className="theme-accent-soft theme-accent-text grid h-12 w-12 place-items-center rounded-2xl text-2xl" aria-hidden="true">✦</span>
        <h3 className="theme-text-primary mb-1 mt-4 text-sm font-bold">
          {completed ? 'Nothing completed yet' : 'Your list is clear'}
        </h3>
        <p className="theme-text-muted text-[13px]">
          {completed ? 'Tasks you complete will show up here.' : 'Add a task above and take the first small step.'}
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-2.5 pt-5">
      {tasks.map((task, index) => (
        <li className="theme-task-row flex min-h-[62px] items-center gap-2.5 rounded-xl border p-2.5 pl-3.5 transition sm:gap-4" key={task.id}>
          <span className="theme-accent-soft theme-accent-text grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg text-[10px] font-extrabold" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className={`theme-text-secondary min-w-0 flex-1 break-words text-sm leading-5 ${completed ? 'line-through opacity-70' : ''}`}>
            {task.task}
          </span>
          <button
            aria-label={completed ? `Reopen ${task.task}` : `Complete ${task.task}`}
            className={`inline-flex min-h-[35px] shrink-0 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 ${completed ? 'theme-control border' : 'theme-accent-text hover:bg-[var(--accent-soft)]'}`}
            disabled={updatingId === task.id}
            onClick={() => onToggleCompletion(task.id, !completed)}
            type="button"
          >
            {updatingId === task.id ? 'Saving…' : completed ? 'Reopen' : 'Complete'}
          </button>
        </li>
      ))}
    </ul>
  );
};

export default TodoList;
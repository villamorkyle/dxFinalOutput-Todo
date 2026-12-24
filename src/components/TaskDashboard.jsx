import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import TodoForm from './TodoForm';
import TodoList from './TodoList';
import { ADD_TASK, GET_TASKS, UPDATE_TASK_COMPLETION } from '../graphql/queries';

const TaskDashboard = () => {
  const { data, error: queryError, loading, refetch } = useQuery(GET_TASKS);
  const [addTask, { error: addError, loading: adding }] = useMutation(ADD_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
    awaitRefetchQueries: true,
  });
  const [updateTaskCompletion, { error: completionError }] = useMutation(UPDATE_TASK_COMPLETION, {
    refetchQueries: [{ query: GET_TASKS }],
    awaitRefetchQueries: true,
  });
  const [updatingId, setUpdatingId] = useState(null);
  const tasks = data?.tasks || [];
  const activeTasks = tasks.filter((task) => !task.is_completed);
  const completedTasks = tasks.filter((task) => task.is_completed);

  const handleAdd = async (task) => {
    try {
      await addTask({ variables: { task } });
      return true;
    } catch (mutationError) {
      console.error('Could not add task:', mutationError);
      return false;
    }
  };

  const handleToggleCompletion = async (id, isCompleted) => {
    setUpdatingId(id);
    try {
      await updateTaskCompletion({ variables: { id, isCompleted } });
    } catch (mutationError) {
      console.error('Could not update task completion:', mutationError);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <section className="mb-7 flex items-end justify-between gap-4 sm:gap-6">
        <div>
          <p className="theme-text-muted mb-3 text-[10px] font-extrabold tracking-[0.14em]">YOUR PERSONAL SPACE</p>
          <h1 className="theme-text-primary text-3xl font-bold tracking-tight sm:text-4xl">Make today count.</h1>
          <p className="theme-text-secondary mt-3 max-w-xs text-[13px] leading-5 sm:max-w-none sm:text-sm">
            A little progress adds up. What’s on your mind?
          </p>
        </div>
        <div className="theme-surface theme-text-secondary flex min-h-[60px] min-w-[68px] flex-col items-center justify-center rounded-2xl border text-[11px] shadow-sm sm:min-h-[68px] sm:min-w-[90px]" aria-label={`${activeTasks.length} ${activeTasks.length === 1 ? 'task' : 'tasks'}`}>
          <span className="theme-accent-text text-[22px] font-extrabold leading-tight">{activeTasks.length}</span>
          <span>{activeTasks.length === 1 ? 'task' : 'tasks'}</span>
        </div>
      </section>

      <section className="theme-surface rounded-2xl border p-5 shadow-xl shadow-slate-900/5 sm:rounded-3xl sm:p-8" aria-labelledby="tasks-heading">
        <div className="mb-5 flex items-end justify-between gap-5">
          <div>
            <p className="theme-text-muted mb-1.5 text-[10px] font-extrabold tracking-[0.14em]">YOUR LIST</p>
            <h2 className="theme-text-primary text-xl font-bold tracking-tight" id="tasks-heading">Tasks</h2>
          </div>
          <span className="theme-text-muted hidden pb-1 text-xs sm:inline">Keep it simple. Keep it moving.</span>
        </div>

        <TodoForm onAdd={handleAdd} loading={adding} error={addError} />

        {completionError && (
          <p className="theme-error-text mt-3 text-xs leading-5" role="alert">
            Couldn’t update that task. {completionError.message}
          </p>
        )}

        {queryError ? (
          <div className="theme-error-surface mt-5 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <div>
              <h3 className="theme-error-title text-sm font-bold">We couldn’t load your tasks</h3>
              <p className="theme-text-secondary mt-1.5 break-words text-xs leading-5">{queryError.message}</p>
            </div>
            <button className="theme-control inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg border px-3 text-[13px] font-semibold transition" onClick={() => refetch()} type="button">
              Try again
            </button>
          </div>
        ) : loading && !data ? (
          <div className="theme-text-secondary flex min-h-[118px] items-center justify-center gap-3 text-[13px]" aria-live="polite">
            <span className="theme-spinner h-5 w-5 animate-spin rounded-full border-2 motion-reduce:animate-none" aria-hidden="true" />
            <span>Loading your tasks…</span>
          </div>
        ) : (
          <TodoList
            onToggleCompletion={handleToggleCompletion}
            tasks={activeTasks}
            updatingId={updatingId}
          />
        )}
      </section>

      <section className="theme-surface mt-4 rounded-2xl border p-5 shadow-xl shadow-slate-900/5 sm:rounded-3xl sm:p-8" aria-labelledby="completed-heading">
        <div className="mb-1 flex items-center justify-between gap-4">
          <h2 className="theme-text-primary text-lg font-bold tracking-tight" id="completed-heading">Completed tasks</h2>
          <span className="theme-accent-soft theme-accent-text rounded-full px-2.5 py-1 text-xs font-bold">{completedTasks.length}</span>
        </div>
        {queryError ? (
          <p className="theme-text-secondary mt-3 text-xs">Completed tasks are unavailable until the task list loads.</p>
        ) : !loading || data ? (
          <TodoList
            completed
            onToggleCompletion={handleToggleCompletion}
            tasks={completedTasks}
            updatingId={updatingId}
          />
        ) : null}
      </section>

      <p className="theme-text-muted mt-4 text-center text-[11px]">
        Your list is available only to your signed-in account.
      </p>
    </main>
  );
};

export default TaskDashboard;

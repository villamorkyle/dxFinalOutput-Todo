import { useEffect } from "react";

const UndoBanner = ({ task, onUndo, onExpire }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => onExpire(null), 5000);
    return () => window.clearTimeout(timer);
  }, [onExpire, task.id]);

  return (
    <div
      className="theme-undo-banner relative mb-5 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl border p-3.5 pb-5 sm:px-4"
      onAnimationEnd={(event) => {
        if (event.animationName === "undoBannerFade") {
          onExpire(null);
        }
      }}
      role="status"
    >
      <p className="theme-text-secondary flex items-center gap-2 text-sm">
        <span
          className="theme-accent-button grid h-7 w-7 place-items-center rounded-lg text-xs font-bold"
          aria-hidden="true"
        >
          ✓
        </span>
        <span>
          <span className="font-semibold">{task.task}</span> completed. Undo is
          available for 5 seconds.
        </span>
      </p>
      <button
        className="theme-accent-text min-h-11 rounded-lg px-3 text-sm font-bold transition hover:bg-white/50"
        onClick={onUndo}
        type="button"
      >
        Undo
      </button>
      <span
        aria-hidden="true"
        className="theme-undo-progress absolute inset-x-0 bottom-0 h-1 origin-left"
      />
    </div>
  );
};

export default UndoBanner;

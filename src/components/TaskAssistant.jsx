import { useCallback, useEffect, useRef, useState } from "react";

const OLLAMA_BASE_URL = (
  process.env.REACT_APP_OLLAMA_URL || "http://localhost:11434"
).replace(/\/+$/, "");

const TaskAssistant = ({ task, onClose }) => {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelError, setModelError] = useState("");
  const [context, setContext] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");

  const loadModels = useCallback(async () => {
    setModelsLoading(true);
    setModelError("");
    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
      if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}.`);
      }
      const data = await response.json();
      const availableModels = Array.isArray(data.models)
        ? data.models.filter((model) => typeof model.name === "string")
        : [];
      setModels(availableModels);
      setSelectedModel((currentModel) => (
        availableModels.some((model) => model.name === currentModel)
          ? currentModel
          : availableModels[0]?.name || ""
      ));
      if (availableModels.length === 0) {
        setModelError("No Ollama models are installed. Install a model, then try again.");
      }
    } catch (error) {
      setModels([]);
      setSelectedModel("");
      setModelError(
        `Could not connect to Ollama at ${OLLAMA_BASE_URL}. Start Ollama and check its browser access settings. ${error.message}`,
      );
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  useEffect(() => {
    setContext("");
    setSuggestion("");
    setGenerationError("");
  }, [task.id]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleDialogKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusableElements?.length) return;
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && (
        document.activeElement === firstElement ||
        !dialogRef.current.contains(document.activeElement)
      )) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && (
        document.activeElement === lastElement ||
        !dialogRef.current.contains(document.activeElement)
      )) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDialogKeyDown);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [onClose]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (!selectedModel || generating) return;

    setGenerating(true);
    setGenerationError("");
    setSuggestion("");
    const taskDetails = [
      `Task: ${task.task}`,
      task.category ? `Category: ${task.category}` : null,
      task.priority ? `Priority: ${task.priority}` : null,
      task.due_date ? `Due date: ${task.due_date}` : null,
      context.trim() ? `My context or obstacle: ${context.trim()}` : null,
    ].filter(Boolean).join("\n");

    try {
      const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel,
          stream: false,
          messages: [
            {
              role: "system",
              content: "You are a practical task-planning assistant. Use only the task details provided. Give a clear, realistic action plan with 3 to 6 numbered steps, then a short section titled Suggested solution. Keep the answer concise. Do not claim to have performed work.",
            },
            { role: "user", content: taskDetails },
          ],
        }),
      });
      if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}.`);
      }
      const data = await response.json();
      const content = data.message?.content?.trim();
      if (!content) {
        throw new Error("Ollama returned an empty suggestion. Try another model.");
      }
      setSuggestion(content);
    } catch (error) {
      setGenerationError(`Could not generate a suggestion. ${error.message}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section
      aria-labelledby="task-coach-title"
      aria-modal="true"
      id={`task-coach-${task.id}`}
      ref={dialogRef}
      role="dialog"
      className="theme-surface h-full w-full max-w-md overflow-y-auto border-l p-5 shadow-2xl sm:p-6 xl:max-w-none xl:rounded-2xl xl:border"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="theme-accent-soft theme-accent-text grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg font-bold"
            aria-hidden="true"
          >
            ✦
          </span>
          <div className="min-w-0">
            <h2 className="theme-text-primary text-base font-bold" id="task-coach-title">
              AI task coach
            </h2>
            <p className="theme-text-secondary mt-1 break-words text-sm leading-5">{task.task}</p>
            <p className="theme-text-muted mt-2 text-[11px] leading-5">
              Local Ollama · only this task and your context are shared
            </p>
          </div>
        </div>
        <button
          aria-label="Close AI task coach"
          className="theme-control grid h-11 w-11 shrink-0 place-items-center rounded-xl border text-lg transition hover:-translate-y-0.5"
          onClick={onClose}
          ref={closeButtonRef}
          type="button"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>

      <form className="grid gap-3 border-t border-[var(--border-color)] pt-4" onSubmit={handleGenerate}>
        <label className="theme-text-muted grid gap-1.5 text-[11px] font-bold uppercase tracking-wider">
          Local Ollama model
          <select
            className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal"
            disabled={modelsLoading || !models.length}
            onChange={(event) => setSelectedModel(event.target.value)}
            value={selectedModel}
          >
            {models.length ? (
              models.map((model) => (
                <option key={model.name} value={model.name}>{model.name}</option>
              ))
            ) : (
              <option value="">No model available</option>
            )}
          </select>
        </label>

        <label className="theme-text-muted grid gap-1.5 text-[11px] font-bold uppercase tracking-wider">
          What are you stuck on? (optional)
          <input
            className="theme-input min-h-11 rounded-xl border px-3 text-sm font-normal normal-case tracking-normal"
            maxLength={500}
            onChange={(event) => setContext(event.target.value)}
            placeholder="Add a little context"
            value={context}
          />
        </label>

        {modelsLoading && (
          <p className="theme-text-muted text-xs sm:col-span-2" role="status">
            Checking for local Ollama models…
          </p>
        )}
        {modelError && (
          <div className="theme-error-surface rounded-xl border p-3 text-xs leading-5 sm:col-span-2" role="alert">
            <p className="theme-error-text">{modelError}</p>
            <button
              className="theme-control mt-2 rounded-lg border px-3 py-1.5 font-semibold"
              onClick={loadModels}
              type="button"
            >
              Try Ollama again
            </button>
          </div>
        )}
        {generationError && (
          <p className="theme-error-text text-xs leading-5 sm:col-span-2" role="alert">
            {generationError}
          </p>
        )}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button
            className="theme-accent-button theme-accent-shadow inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!selectedModel || generating || modelsLoading}
            type="submit"
          >
            {generating ? "Thinking…" : "Suggest a workflow"}
          </button>
          {generating && (
            <span className="theme-text-muted text-xs" role="status">
              Ollama is working on your plan…
            </span>
          )}
        </div>
      </form>

      {suggestion && (
        <div className="theme-compose mt-4 rounded-xl p-4" aria-live="polite">
          <h4 className="theme-text-primary mb-2 text-xs font-bold">Suggested plan</h4>
          <p className="theme-text-secondary whitespace-pre-wrap text-sm leading-6">
            {suggestion}
          </p>
        </div>
      )}
    </section>
  );
};

export default TaskAssistant;

import { fireEvent, render, screen } from "@testing-library/react";
import TaskAssistant from "./TaskAssistant";

const tasks = [
  {
    id: 1,
    task: "Prepare a project presentation",
    category: "Work",
    priority: "high",
    due_date: "2026-12-30",
  },
];

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test("generates a task plan with the selected local Ollama model", async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ models: [{ name: "qwen2.5:latest" }] }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        message: { content: "1. Outline the key points.\n\nSuggested solution: Start with a simple story." },
      }),
    });

  render(<TaskAssistant onClose={jest.fn()} task={tasks[0]} />);

  expect(await screen.findByRole("option", { name: "qwen2.5:latest" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("What are you stuck on? (optional)"), {
    target: { value: "I only have one hour." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Suggest a workflow" }));

  expect(await screen.findByText(/Outline the key points/)).toBeInTheDocument();
  const request = JSON.parse(global.fetch.mock.calls[1][1].body);
  expect(request.model).toBe("qwen2.5:latest");
  expect(request.messages[1].content).toContain("Prepare a project presentation");
  expect(request.messages[1].content).toContain("I only have one hour.");
});

test("shows a clear message when no local Ollama model is installed", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ models: [] }),
  });

  render(<TaskAssistant onClose={jest.fn()} task={tasks[0]} />);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No Ollama models are installed",
  );
  expect(screen.getByRole("button", { name: "Suggest a workflow" })).toBeDisabled();
});

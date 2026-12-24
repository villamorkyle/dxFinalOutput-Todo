import { act, fireEvent, render, screen } from "@testing-library/react";
import UndoBanner from "./UndoBanner";

afterEach(() => {
  jest.useRealTimers();
});

test("expires the undo action after five seconds", () => {
  jest.useFakeTimers();
  const onExpire = jest.fn();

  render(
    <UndoBanner
      onExpire={onExpire}
      onUndo={jest.fn()}
      task={{ id: 1, task: "Review notes" }}
    />,
  );

  expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();

  act(() => {
    jest.advanceTimersByTime(4999);
  });
  expect(onExpire).not.toHaveBeenCalled();

  act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(onExpire).toHaveBeenCalledWith(null);
});

test("runs undo when clicked", () => {
  const onUndo = jest.fn();

  render(
    <UndoBanner
      onExpire={jest.fn()}
      onUndo={onUndo}
      task={{ id: 1, task: "Review notes" }}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Undo" }));

  expect(onUndo).toHaveBeenCalledTimes(1);
});

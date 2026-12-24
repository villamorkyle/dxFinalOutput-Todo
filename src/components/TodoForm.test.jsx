import { act, fireEvent, render, screen } from '@testing-library/react';
import TodoForm from './TodoForm';

describe('TodoForm', () => {
  test('trims a task and clears the input after it is added', async () => {
    const onAdd = jest.fn().mockResolvedValue(true);
    render(<TodoForm onAdd={onAdd} loading={false} />);

    const input = screen.getByRole('textbox', { name: 'Add a task' });
    fireEvent.change(input, { target: { value: '  Review notes  ' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
      await Promise.resolve();
    });

    expect(onAdd).toHaveBeenCalledWith('Review notes');
    expect(input).toHaveValue('');
  });

  test('keeps the task text if adding fails', async () => {
    const onAdd = jest.fn().mockResolvedValue(false);
    render(<TodoForm onAdd={onAdd} loading={false} />);

    const input = screen.getByRole('textbox', { name: 'Add a task' });
    fireEvent.change(input, { target: { value: 'Keep this task' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
      await Promise.resolve();
    });

    expect(onAdd).toHaveBeenCalledWith('Keep this task');
    expect(input).toHaveValue('Keep this task');
  });

  test('prevents submitting whitespace-only tasks', () => {
    const onAdd = jest.fn();
    render(<TodoForm onAdd={onAdd} loading={false} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Add a task' }), {
      target: { value: '   ' },
    });

    expect(screen.getByRole('button', { name: 'Add task' })).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
  });
});

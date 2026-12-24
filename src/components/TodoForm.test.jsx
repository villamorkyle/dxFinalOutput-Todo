import { act, fireEvent, render, screen } from '@testing-library/react';
import TodoForm from './TodoForm';

describe('TodoForm', () => {
  test('trims a task and clears the input after it is added', async () => {
    const onAdd = jest.fn().mockResolvedValue(true);
    render(<TodoForm onAdd={onAdd} loading={false} />);

    const input = screen.getByRole('textbox', { name: 'Add a task' });
    fireEvent.change(input, { target: { value: '  Review notes  ' } });
    fireEvent.click(screen.getByText('Add details'));
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-30' },
    });
    fireEvent.change(screen.getByLabelText('Priority'), {
      target: { value: 'high' },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: '  Work  ' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
      await Promise.resolve();
    });

    expect(onAdd).toHaveBeenCalledWith({
      task: 'Review notes',
      dueDate: '2026-12-30',
      priority: 'high',
      category: 'Work',
    });
    expect(input).toHaveValue('');
    expect(screen.getByLabelText('Category')).toHaveValue('');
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

    expect(onAdd).toHaveBeenCalledWith({
      task: 'Keep this task',
      dueDate: null,
      priority: 'medium',
      category: null,
    });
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

  test('keeps task metadata collapsed until requested', () => {
    render(<TodoForm onAdd={jest.fn()} loading={false} />);

    expect(screen.getByText('Add details').closest('details')).not.toHaveAttribute('open');
    fireEvent.click(screen.getByText('Add details'));
    expect(screen.getByLabelText('Due date')).toBeInTheDocument();
  });
});

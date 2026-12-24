import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import TaskDashboard from './TaskDashboard';
import {
  GET_TASKS,
  UPDATE_TASK_COMPLETION,
  UPDATE_TASK_DETAILS,
} from '../graphql/queries';

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test('renders tasks returned by the Hasura tasks query', async () => {
  const mocks = [
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [{
            id: 1,
            task: 'Review the task list',
            is_completed: false,
            due_date: null,
            priority: 'medium',
            category: null,
          }],
        },
      },
    },
  ];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  const activeSection = screen.getByRole('region', { name: 'Tasks' });
  expect(await within(activeSection).findByText('Review the task list')).toBeInTheDocument();
  expect(screen.getByRole('listitem', {
    name: 'Active task: Review the task list',
  })).toBeInTheDocument();
  expect(screen.getByLabelText('1 task')).toBeInTheDocument();
});

test('moves a task to the completed box when marked complete', async () => {
  const mocks = [
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [
            { id: 1, task: 'Plan the release', is_completed: false, due_date: null, priority: 'high', category: 'Work' },
            { id: 2, task: 'Review the design', is_completed: true, due_date: null, priority: 'medium', category: 'Work' },
          ],
        },
      },
    },
    {
      request: {
        query: UPDATE_TASK_COMPLETION,
        variables: { id: 1, isCompleted: true },
      },
      result: {
        data: {
          update_tasks: { affected_rows: 1 },
        },
      },
    },
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [
            { id: 1, task: 'Plan the release', is_completed: true, due_date: null, priority: 'high', category: 'Work' },
            { id: 2, task: 'Review the design', is_completed: true, due_date: null, priority: 'medium', category: 'Work' },
          ],
        },
      },
    },
  ];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  const activeSection = screen.getByRole('region', { name: 'Tasks' });
  const completedSection = screen.getByRole('region', { name: 'Completed tasks' });

  expect(await within(activeSection).findByText('Plan the release')).toBeInTheDocument();
  fireEvent.click(within(completedSection).getByText('Completed tasks'));
  expect(within(completedSection).getByText('Review the design')).toBeInTheDocument();

  fireEvent.click(within(activeSection).getByRole('button', { name: 'Complete Plan the release' }));

  expect(await within(completedSection).findByText('Plan the release')).toBeInTheDocument();
  expect(
    within(activeSection).queryByRole('button', {
      name: 'Complete Plan the release',
    }),
  ).not.toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Undo' })).toBeInTheDocument();
});

test('edits task details and filters tasks by search', async () => {
  const firstTasks = [
    { id: 1, task: 'Draft project plan', is_completed: false, due_date: null, priority: 'low', category: 'Work' },
    { id: 2, task: 'Buy groceries', is_completed: false, due_date: null, priority: 'medium', category: 'Home' },
  ];
  const updatedTasks = [
    { ...firstTasks[0], task: 'Draft launch plan', due_date: '2026-12-30', priority: 'high', category: 'Work' },
    firstTasks[1],
  ];
  const mocks = [
    { request: { query: GET_TASKS }, result: { data: { tasks: firstTasks } } },
    {
      request: {
        query: UPDATE_TASK_DETAILS,
        variables: {
          id: 1,
          task: 'Draft launch plan',
          dueDate: '2026-12-30',
          priority: 'high',
          category: 'Work',
        },
      },
      result: { data: { update_tasks: { affected_rows: 1 } } },
    },
    { request: { query: GET_TASKS }, result: { data: { tasks: updatedTasks } } },
  ];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  const activeSection = screen.getByRole('region', { name: 'Tasks' });
  expect(await within(activeSection).findByText('Draft project plan')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search tasks' }), {
    target: { value: 'groceries' },
  });
  expect(within(activeSection).getByText('Buy groceries')).toBeInTheDocument();
  expect(within(activeSection).queryByText('Draft project plan')).not.toBeInTheDocument();

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search tasks' }), {
    target: { value: '' },
  });
  fireEvent.click(within(activeSection).getByRole('button', { name: 'Edit Draft project plan' }));
  expect(await within(activeSection).findByRole('button', { name: 'Save' })).toBeInTheDocument();
  fireEvent.change(within(activeSection).getByLabelText('Task'), {
    target: { value: 'Draft launch plan' },
  });
  fireEvent.change(within(activeSection).getAllByLabelText('Due date')[1], {
    target: { value: '2026-12-30' },
  });
  fireEvent.change(within(activeSection).getAllByLabelText('Priority')[2], {
    target: { value: 'high' },
  });
  fireEvent.click(within(activeSection).getByRole('button', { name: 'Save' }));

  expect(await within(activeSection).findByText('Draft launch plan')).toBeInTheDocument();
  expect(within(activeSection).getByText('high')).toBeInTheDocument();
  expect(within(activeSection).getByText(/Dec 30, 2026/)).toBeInTheDocument();
});

test('filters by category and overdue status and sorts by priority', async () => {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const overdueDate = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const mocks = [
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [
            { id: 1, task: 'Normal task', is_completed: false, due_date: null, priority: 'medium', category: 'Home' },
            { id: 2, task: 'Late priority task', is_completed: false, due_date: overdueDate, priority: 'high', category: 'Work' },
          ],
        },
      },
    },
  ];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  const activeSection = screen.getByRole('region', { name: 'Tasks' });
  expect(await within(activeSection).findByText('Normal task')).toBeInTheDocument();

  const dueFilters = screen.getByRole('group', { name: 'Filter active tasks' });
  fireEvent.click(within(dueFilters).getByRole('button', { name: 'Overdue' }));
  expect(within(activeSection).getByText('Late priority task')).toBeInTheDocument();
  expect(within(activeSection).queryByText('Normal task')).not.toBeInTheDocument();

  fireEvent.click(within(dueFilters).getByRole('button', { name: 'All' }));
  fireEvent.change(screen.getAllByLabelText('Category')[1], {
    target: { value: 'Home' },
  });
  expect(within(activeSection).getByText('Normal task')).toBeInTheDocument();
  expect(within(activeSection).queryByText('Late priority task')).not.toBeInTheDocument();

  fireEvent.change(screen.getAllByLabelText('Category')[1], {
    target: { value: 'all' },
  });
  fireEvent.change(screen.getByLabelText('Sort active and completed tasks'), {
    target: { value: 'priority' },
  });
  const rows = within(activeSection).getAllByRole('listitem');
  expect(within(rows[0]).getByText('Late priority task')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(within(activeSection).getByText('Normal task')).toBeInTheDocument();
  expect(within(activeSection).getByText('Late priority task')).toBeInTheDocument();
});

test('opens the local AI coach from a task action', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ models: [{ name: 'qwen2.5:latest' }] }),
  });
  const mocks = [{
    request: { query: GET_TASKS },
    result: {
      data: {
        tasks: [{
          id: 1,
          task: 'Prepare a project presentation',
          is_completed: false,
          due_date: null,
          priority: 'high',
          category: 'Work',
        }],
      },
    },
  }];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  const activeSection = screen.getByRole('region', { name: 'Tasks' });
  fireEvent.click(await within(activeSection).findByRole('button', {
    name: 'Plan this task: Prepare a project presentation',
  }));

  const dialog = await screen.findByRole('dialog', { name: 'AI task coach' });
  expect(await within(dialog).findByRole('option', { name: 'qwen2.5:latest' })).toBeInTheDocument();
  expect(within(dialog).getByText('Local Ollama · only this task and your context are shared')).toBeInTheDocument();
  expect(document.querySelector('main')).toHaveAttribute('aria-hidden', 'true');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close AI task coach' }));
  expect(screen.queryByRole('dialog', { name: 'AI task coach' })).not.toBeInTheDocument();
  expect(document.querySelector('main')).not.toHaveAttribute('aria-hidden');
  expect(within(activeSection).getByRole('button', {
    name: 'Plan this task: Prepare a project presentation',
  })).toHaveFocus();

  fireEvent.click(within(activeSection).getByRole('button', {
    name: 'Plan this task: Prepare a project presentation',
  }));
  expect(await screen.findByRole('dialog', { name: 'AI task coach' })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'AI task coach' })).not.toBeInTheDocument();
});

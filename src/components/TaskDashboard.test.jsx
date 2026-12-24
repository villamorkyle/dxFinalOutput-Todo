import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import TaskDashboard from './TaskDashboard';
import { GET_TASKS, UPDATE_TASK_COMPLETION } from '../graphql/queries';

test('renders tasks returned by the Hasura tasks query', async () => {
  const mocks = [
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [{ id: 1, task: 'Review the task list', is_completed: false }],
        },
      },
    },
  ];

  render(
    <MockedProvider mocks={mocks}>
      <TaskDashboard />
    </MockedProvider>
  );

  expect(await screen.findByText('Review the task list')).toBeInTheDocument();
  expect(screen.getByLabelText('1 task')).toBeInTheDocument();
});

test('moves a task to the completed box when marked complete', async () => {
  const mocks = [
    {
      request: { query: GET_TASKS },
      result: {
        data: {
          tasks: [
            { id: 1, task: 'Plan the release', is_completed: false },
            { id: 2, task: 'Review the design', is_completed: true },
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
            { id: 1, task: 'Plan the release', is_completed: true },
            { id: 2, task: 'Review the design', is_completed: true },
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
  expect(within(completedSection).getByText('Review the design')).toBeInTheDocument();

  fireEvent.click(within(activeSection).getByRole('button', { name: 'Complete Plan the release' }));

  expect(await within(completedSection).findByText('Plan the release')).toBeInTheDocument();
  expect(within(activeSection).queryByText('Plan the release')).not.toBeInTheDocument();
});

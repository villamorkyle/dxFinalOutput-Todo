import { gql } from '@apollo/client';

export const GET_TASKS = gql`
  query MyTasks {
    tasks {
      id
      task
      is_completed
    }
  }
`;

export const ADD_TASK = gql`
  mutation AddTask($task: String!) {
    insert_tasks(objects: [{ task: $task }]) {
      affected_rows
    }
  }
`;

export const UPDATE_TASK_COMPLETION = gql`
  mutation UpdateTaskCompletion($id: Int!, $isCompleted: Boolean!) {
    update_tasks(
      where: { id: { _eq: $id } }
      _set: { is_completed: $isCompleted }
    ) {
      affected_rows
    }
  }
`;

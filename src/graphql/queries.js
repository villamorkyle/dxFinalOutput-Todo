import { gql } from "@apollo/client";

export const GET_TASKS = gql`
  query MyTasks {
    tasks {
      id
      task
      is_completed
      due_date
      priority
      category
    }
  }
`;

export const ADD_TASK = gql`
  mutation AddTask(
    $task: String!
    $dueDate: date
    $priority: String!
    $category: String
  ) {
    insert_tasks(
      objects: [
        {
          task: $task
          due_date: $dueDate
          priority: $priority
          category: $category
        }
      ]
    ) {
      affected_rows
    }
  }
`;

export const UPDATE_TASK_DETAILS = gql`
  mutation UpdateTaskDetails(
    $id: Int!
    $task: String!
    $dueDate: date
    $priority: String!
    $category: String
  ) {
    update_tasks(
      where: { id: { _eq: $id } }
      _set: {
        task: $task
        due_date: $dueDate
        priority: $priority
        category: $category
      }
    ) {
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

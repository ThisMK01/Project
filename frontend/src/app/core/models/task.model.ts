import { Employee } from './employee.model';

export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface Task {
  id: number;
  title: string;
  description: string;
  assigned_to: number | null;
  assigned_to_detail?: Employee | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string; // YYYY-MM-DD
  created_at: string; // ISO string
}

export interface TaskPayload {
  title: string;
  description: string;
  assigned_to: number | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
}

export interface TaskFilterParams {
  search?: string;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  assigned_to?: number | '';
  ordering?: string;
  page?: number;
  page_size?: number;
}

export interface TaskSummary {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
}

export type ProjectStatus = 'active' | 'paused' | 'completed';
export type TaskStatus = 'planned' | 'in_progress' | 'blocked' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'normal' | 'low';
export type ConflictSeverity = 'high' | 'medium';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  owner: string;
  team: string[];
  dueDate: string;
  color: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  assignee: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  dependencies: string[];
}

export interface WorkConflict {
  id: string;
  projectId: string;
  title: string;
  description: string;
  recommendedAction: string;
  severity: ConflictSeverity;
  taskIds: string[];
  resolved: boolean;
}

export interface WorkspaceData {
  projects: Project[];
  tasks: Task[];
  conflicts: WorkConflict[];
}

export interface CreateProjectInput {
  name: string;
  description: string;
  dueDate: string;
}

export interface CreateTaskInput {
  title: string;
  projectId: string;
  assignee: string;
  priority: TaskPriority;
  dueDate: string;
}

export interface ProjectApi {
  getWorkspace(): Promise<WorkspaceData>;
  createProject(input: CreateProjectInput): Promise<Project>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task>;
  resolveConflict(conflictId: string): Promise<void>;
}

import { initialWorkspace } from '../data/demoWorkspace';
import type {
  ConflictSeverity, CreateProjectInput, CreateTaskInput, Project, ProjectApi, Task, TaskStatus, WorkspaceData, WorkConflict,
} from '../features/projects/types';

const STORAGE_KEY = 'masar.workspace.demo.v1';
const makeId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function addDetectedOverlaps(data: WorkspaceData): WorkspaceData {
  const openTasks = data.tasks.filter((task) => task.status !== 'done');
  for (let leftIndex = 0; leftIndex < openTasks.length; leftIndex += 1) {
    const left = openTasks[leftIndex];
    for (let rightIndex = leftIndex + 1; rightIndex < openTasks.length; rightIndex += 1) {
      const right = openTasks[rightIndex];
      if (left.assignee !== right.assignee || left.dueDate !== right.dueDate) continue;
      const taskIds = [left.id, right.id].sort();
      const id = `auto-overlap-${taskIds.join('-')}`;
      if (data.conflicts.some((conflict) => conflict.id === id)) continue;
      const severity: ConflictSeverity = [left.priority, right.priority].some((priority) => priority === 'urgent' || priority === 'high') ? 'high' : 'medium';
      data.conflicts.push({
        id,
        projectId: left.projectId,
        title: 'مهمتان على المسؤول نفسه في الموعد ذاته',
        description: `«${left.title}» و«${right.title}» مسندتان إلى ${left.assignee} وتستحقان في اليوم نفسه.`,
        recommendedAction: 'راجع ترتيب المهمتين أو انقل إحداهما إلى عضو آخر.',
        severity,
        taskIds,
        resolved: false,
      });
    }
  }
  return data;
}

class DemoProjectApi implements ProjectApi {
  private read(): WorkspaceData {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return addDetectedOverlaps(JSON.parse(saved) as WorkspaceData);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    return addDetectedOverlaps(structuredClone(initialWorkspace));
  }

  private write(data: WorkspaceData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  async getWorkspace() {
    const data = this.read();
    this.write(data);
    return data;
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const data = this.read();
    const project: Project = {
      ...input, id: makeId('project'), status: 'active', progress: 0, owner: 'ريم ناصر', team: ['RN'], color: 'teal',
    };
    data.projects.unshift(project);
    this.write(data);
    return project;
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const data = this.read();
    const task: Task = {
      ...input, id: makeId('task'), status: 'planned', dependencies: [],
    };
    data.tasks.unshift(task);
    this.write(data);
    return task;
  }

  async updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task> {
    const data = this.read();
    const task = data.tasks.find((item) => item.id === taskId);
    if (!task) throw new Error('تعذر العثور على المهمة المطلوبة.');
    task.status = status;
    this.write(data);
    return task;
  }

  async resolveConflict(conflictId: string): Promise<void> {
    const data = this.read();
    const conflict = data.conflicts.find((item) => item.id === conflictId);
    if (conflict) conflict.resolved = true;
    this.write(data);
  }
}

class HttpProjectApi implements ProjectApi {
  constructor(private readonly baseUrl: string) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
    if (!response.ok) {
      const message = await response.text().catch(() => '');
      throw new Error(message || `فشل الاتصال بالخدمة (${response.status}).`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  async getWorkspace(): Promise<WorkspaceData> {
    const [projects, tasks, conflicts] = await Promise.all([
      this.request<Project[]>('/projects'), this.request<Task[]>('/tasks'), this.request<WorkConflict[]>('/conflicts'),
    ]);
    return { projects, tasks, conflicts };
  }

  createProject(input: CreateProjectInput) {
    return this.request<Project>('/projects', { method: 'POST', body: JSON.stringify(input) });
  }

  createTask(input: CreateTaskInput) {
    return this.request<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) });
  }

  updateTaskStatus(taskId: string, status: TaskStatus) {
    return this.request<Task>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH', body: JSON.stringify({ status }),
    });
  }

  async resolveConflict(conflictId: string) {
    await this.request<void>(`/conflicts/${encodeURIComponent(conflictId)}/resolve`, { method: 'POST' });
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const projectApi: ProjectApi = apiBaseUrl ? new HttpProjectApi(apiBaseUrl) : new DemoProjectApi();
export const usesLiveApi = Boolean(apiBaseUrl);

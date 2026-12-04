import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity, AlertCircle, ArrowDownLeft, ArrowLeft, ArrowUpLeft, Bell, CalendarDays,
  Check, CheckCircle2, ChevronLeft, Command,
  FilePlus2, FolderKanban, GitBranch, LayoutDashboard, ListChecks,
  Menu, Plus, Search, Settings2, Sparkles, Target, Users, X,
} from 'lucide-react';
import { projectApi, usesLiveApi } from '../api/projectApi';
import type {
  ConflictSeverity, CreateProjectInput, CreateTaskInput, Project,
  Task, TaskPriority, TaskStatus, WorkspaceData, WorkConflict,
} from '../features/projects/types';

// Product-specific copy and presentation; shared primitives can be lifted into the larger suite later.
type AppView = 'overview' | 'projects' | 'tasks' | 'timeline' | 'conflicts';
type ModalKind = 'project' | 'task' | null;
type TaskMode = 'list' | 'board';

const viewLabels: Record<AppView, string> = {
  overview: 'نظرة عامة', projects: 'المشاريع', tasks: 'المهام', timeline: 'الجدول الزمني', conflicts: 'التعارضات',
};
const navItems = [
  { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
  { id: 'projects', label: 'المشاريع', icon: FolderKanban },
  { id: 'tasks', label: 'المهام', icon: ListChecks },
  { id: 'timeline', label: 'الجدول الزمني', icon: CalendarDays },
  { id: 'conflicts', label: 'التعارضات', icon: GitBranch },
] as const;
const statusLabels: Record<TaskStatus, string> = {
  planned: 'لم تبدأ', in_progress: 'قيد التنفيذ', blocked: 'متوقفة', done: 'مكتملة',
};
const priorityLabels: Record<TaskPriority, string> = { urgent: 'عاجل', high: 'مرتفع', normal: 'متوسط', low: 'منخفض' };
const priorityRank: Record<TaskPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const statusOrder: TaskStatus[] = ['planned', 'in_progress', 'blocked', 'done'];
const defaultApi = projectApi;

function displayDate(value: string) {
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(new Date(`${value}T12:00:00`));
}
function dateIn(days: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function getProject(data: WorkspaceData, projectId: string) {
  return data.projects.find((project) => project.id === projectId);
}
function daysUntil(value: string) {
  const due = new Date(`${value}T12:00:00`);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('overview');
  const [search, setSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [modalProjectId, setModalProjectId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [loadError, setLoadError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const result = await defaultApi.getWorkspace();
      setWorkspace(result);
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'تعذر تحميل مساحة العمل.');
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') searchInputRef.current?.blur();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const notify = (message: string) => setToast(message);
  const navigate = (next: AppView) => {
    setCurrentView(next);
    setSelectedProjectId(null);
    setDrawerOpen(false);
  };
  const selectProject = (projectId: string) => {
    setCurrentView('projects');
    setSelectedProjectId(projectId);
    setDrawerOpen(false);
  };
  const changeTaskStatus = async (taskId: string, status: TaskStatus) => {
    try {
      await defaultApi.updateTaskStatus(taskId, status);
      await refresh();
      notify('تم تحديث حالة المهمة.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'تعذر تحديث المهمة.');
    }
  };
  const resolveConflict = async (conflictId: string) => {
    try {
      await defaultApi.resolveConflict(conflictId);
      await refresh();
      notify('نُقل التنبيه إلى العناصر المعالجة.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'تعذر تحديث التنبيه.');
    }
  };
  const createProject = async (input: CreateProjectInput) => {
    await defaultApi.createProject(input);
    await refresh();
    setModal(null);
    navigate('projects');
    notify('أُضيف المشروع إلى مساحة العمل.');
  };
  const createTask = async (input: CreateTaskInput) => {
    await defaultApi.createTask(input);
    await refresh();
    setModal(null);
    navigate('tasks');
    notify('أُضيفت المهمة إلى قائمة العمل.');
  };

  const openModal = (kind: Exclude<ModalKind, null>, projectId: string | null = null) => {
    setModalProjectId(projectId);
    setModal(kind);
  };
  const activeConflicts = workspace?.conflicts.filter((item) => !item.resolved) ?? [];

  return (
    <div className="app-shell" dir="rtl">
      {drawerOpen && <button className="drawer-scrim" aria-label="إغلاق القائمة" onClick={() => setDrawerOpen(false)} />}
      <Sidebar
        currentView={currentView}
        drawerOpen={drawerOpen}
        activeConflicts={activeConflicts.length}
        onNavigate={navigate}
      />
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-start">
            <button className="icon-button mobile-menu" aria-label="فتح القائمة" onClick={() => setDrawerOpen(true)}><Menu size={20} /></button>
            <div className="crumbs"><span>مساحة العمل</span><ChevronLeft size={14} /><strong>{selectedProjectId ? workspace?.projects.find((project) => project.id === selectedProjectId)?.name ?? viewLabels[currentView] : viewLabels[currentView]}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input ref={searchInputRef} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن مشروع أو مهمة" aria-label="ابحث عن مشروع أو مهمة" />
              <kbd><Command size={12} /> K</kbd>
            </label>
            <button className="icon-button notification-button" aria-label="الإشعارات" onClick={() => navigate('conflicts')}>
              <Bell size={18} />{activeConflicts.length > 0 && <span className="notification-dot" />}
            </button>
            <div className="profile-button" aria-label="المستخدم الحالي: ريم ناصر">
              <span className="avatar avatar-profile">رن</span><span className="profile-name">ريم ناصر</span>
            </div>
          </div>
        </header>

        <main className="page-content">
          {loadError && <div className="inline-error"><AlertCircle size={17} />{loadError}<button onClick={() => void refresh()}>إعادة المحاولة</button></div>}
          {!workspace ? <LoadingState /> : (
            <>
              {currentView === 'overview' && <OverviewView workspace={workspace} search={search} onNavigate={navigate} onSelectProject={selectProject} onNewTask={() => openModal('task')} onNewProject={() => openModal('project')} onStatusChange={changeTaskStatus} onResolveConflict={resolveConflict} />}
              {currentView === 'projects' && <ProjectsView workspace={workspace} search={search} selectedProjectId={selectedProjectId} onSelectProject={selectProject} onBack={() => setSelectedProjectId(null)} onStatusChange={changeTaskStatus} onNewProject={() => openModal('project')} onNewTask={(projectId) => openModal('task', projectId ?? null)} />}
              {currentView === 'tasks' && <TasksView workspace={workspace} search={search} onNewTask={() => openModal('task')} onStatusChange={changeTaskStatus} />}
              {currentView === 'timeline' && <TimelineView workspace={workspace} search={search} />}
              {currentView === 'conflicts' && <ConflictsView workspace={workspace} search={search} onResolve={resolveConflict} />}
            </>
          )}
        </main>
        <footer className="app-footer"><span><span className={`sync-indicator ${usesLiveApi ? 'is-live' : ''}`} />{usesLiveApi ? 'موائم API مفعّل' : 'بيانات تجريبية محفوظة على هذا الجهاز'}</span><span className="footer-note">واجهة أولية قابلة للربط بالخادم</span></footer>
      </div>

      {modal && workspace && (
        <CreateModal kind={modal} projects={workspace.projects} defaultProjectId={modalProjectId} onClose={() => setModal(null)} onCreateProject={createProject} onCreateTask={createTask} />
      )}
      {toast && <div className="toast" role="status"><CheckCircle2 size={18} />{toast}</div>}
    </div>
  );
}

function Sidebar({ currentView, drawerOpen, activeConflicts, onNavigate }: {
  currentView: AppView; drawerOpen: boolean; activeConflicts: number; onNavigate: (view: AppView) => void;
}) {
  return (
    <aside className={`sidebar ${drawerOpen ? 'is-open' : ''}`}>
      <div className="brand-row">
        <div className="brand-symbol" aria-hidden="true"><i /><i /><i /></div>
        <div><div className="brand-name">مسار</div><div className="brand-caption">إدارة العمل بوضوح</div></div>
        <button className="icon-button close-drawer" aria-label="إغلاق القائمة" onClick={() => onNavigate(currentView)}><X size={18} /></button>
      </div>

      <div className="workspace-switcher" aria-label="مساحة العمل الحالية">
        <span className="workspace-avatar">ن</span>
        <span className="workspace-copy"><strong>نواة الرقمية</strong><small>مساحة الفريق</small></span>
      </div>

      <div className="sidebar-label">مساحة العمل</div>
      <nav className="side-nav" aria-label="التنقل الرئيسي">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-link ${currentView === id ? 'is-active' : ''}`} onClick={() => onNavigate(id)} aria-current={currentView === id ? 'page' : undefined}>
            <Icon size={18} strokeWidth={currentView === id ? 2.1 : 1.8} /><span>{label}</span>
            {id === 'conflicts' && activeConflicts > 0 && <span className="nav-count">{activeConflicts}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-label sidebar-label-row"><span>مساحات المشاريع</span><button aria-label="إضافة مساحة" onClick={() => onNavigate('projects')}><Plus size={15} /></button></div>
      <div className="space-list">
        <button onClick={() => onNavigate('projects')}><span className="space-color color-teal" />المنتج الرقمي<span className="space-number">٤</span></button>
        <button onClick={() => onNavigate('projects')}><span className="space-color color-coral" />تجربة العملاء<span className="space-number">٢</span></button>
        <button onClick={() => onNavigate('projects')}><span className="space-color color-blue" />التشغيل والنمو<span className="space-number">٢</span></button>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={16} /></div><strong>كل شيء في مساره</strong><p>رؤية الترابط بين المهام تساعد الفريق على اكتشاف العوائق مبكرًا.</p><button onClick={() => onNavigate('conflicts')}>استعرض التنبيهات <ArrowLeft size={14} /></button></div>
        <div className="bottom-nav"><Settings2 size={17} />الإعدادات · قريبًا</div>
        <div className="sidebar-footnote">مسار <span>·</span> نسخة تجريبية</div>
      </div>
    </aside>
  );
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}

function OverviewView({ workspace, search, onNavigate, onSelectProject, onNewTask, onNewProject, onStatusChange, onResolveConflict }: {
  workspace: WorkspaceData; search: string; onNavigate: (view: AppView) => void; onSelectProject: (projectId: string) => void; onNewTask: () => void; onNewProject: () => void;
  onStatusChange: (id: string, status: TaskStatus) => void; onResolveConflict: (id: string) => void;
}) {
  const openTasks = workspace.tasks.filter((task) => task.status !== 'done');
  const urgentTasks = [...openTasks].filter((task) => matches(`${task.title} ${task.assignee} ${getProject(workspace, task.projectId)?.name ?? ''}`, search)).sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || a.dueDate.localeCompare(b.dueDate)).slice(0, 4);
  const projects = workspace.projects.filter((project) => matches(`${project.name} ${project.description}`, search)).slice(0, 3);
  const openConflicts = workspace.conflicts.filter((item) => !item.resolved);
  const matchingConflicts = openConflicts.filter((item) => matches(`${item.title} ${item.description}`, search));
  const conflicts = matchingConflicts.slice(0, 2);
  const dueThisWeek = openTasks.filter((task) => daysUntil(task.dueDate) >= 0 && daysUntil(task.dueDate) <= 7).length;
  const completedTasks = workspace.tasks.filter((task) => task.status === 'done').length;
  const completionRate = workspace.tasks.length ? Math.round((completedTasks / workspace.tasks.length) * 100) : 0;
  const teamMembers = [...new Set(workspace.tasks.map((task) => task.assignee))].slice(0, 4);
  const weekdayLabel = new Intl.DateTimeFormat('ar', { weekday: 'long' }).format(new Date());
  const metrics = [
    { label: 'مشاريع نشطة', value: String(workspace.projects.filter((project) => project.status === 'active').length).padStart(2, '0'), note: 'ضمن مساحة الفريق', icon: FolderKanban, tone: 'metric-teal' },
    { label: 'مهام قيد العمل', value: String(workspace.tasks.filter((task) => task.status === 'in_progress').length).padStart(2, '0'), note: `${workspace.tasks.filter((task) => task.status === 'blocked').length} متوقفة حاليًا`, icon: Activity, tone: 'metric-blue' },
    { label: 'تستحق هذا الأسبوع', value: String(dueThisWeek).padStart(2, '0'), note: 'لا تفوّت مواعيدها', icon: CalendarDays, tone: 'metric-gold' },
    { label: 'تحتاج إلى انتباه', value: String(openConflicts.length).padStart(2, '0'), note: 'تعارضات مفتوحة', icon: GitBranch, tone: 'metric-coral' },
  ];

  return (
    <>
      <PageHeading eyebrow={`${weekdayLabel} · نظرة الأسبوع`} title="مساحة العمل" description="صورة واضحة لما يتقدم، وما يحتاج إلى انتباهك اليوم.">
        <button className="button button-secondary" onClick={onNewProject}><Plus size={17} />مشروع جديد</button>
        <button className="button button-primary" onClick={onNewTask}><Plus size={17} />مهمة جديدة</button>
      </PageHeading>

      <section className="metrics-grid" aria-label="مؤشرات مساحة العمل">
        {metrics.map(({ label, value, note, icon: Icon, tone }) => (
          <article className="metric-card" key={label}>
            <div className={`metric-icon ${tone}`}><Icon size={18} /></div>
            <div className="metric-value-row"><strong>{value}</strong><span>{label}</span></div>
            <div className="metric-note">{note}</div>
          </article>
        ))}
      </section>

      <div className="overview-layout">
        <div className="overview-main-column">
          <SectionHeader title="المشاريع التي تتحرك" subtitle="تابع التقدم من دون فقدان الصورة الكاملة" action="كل المشاريع" onAction={() => onNavigate('projects')} />
          <section className="project-card-grid">
            {projects.map((project) => <ProjectCard key={project.id} project={project} onClick={() => onSelectProject(project.id)} />)}
            {projects.length === 0 && <EmptyState title="لا توجد نتائج" copy="جرّب كلمة بحث أخرى أو أضف مشروعًا جديدًا." />}
          </section>

          <SectionHeader title="المهام التالية" subtitle="مرتبة بحسب الأولوية والموعد" action="كل المهام" onAction={() => onNavigate('tasks')} />
          <div className="panel task-panel">
            <div className="panel-toolbar"><div className="panel-caption"><span className="tiny-dot" />أقرب موعد أولًا</div><button className="quiet-button" onClick={() => onNavigate('tasks')}>عرض الكل <ArrowLeft size={14} /></button></div>
            <TaskList tasks={urgentTasks} workspace={workspace} onStatusChange={onStatusChange} compact />
          </div>
        </div>

        <aside className="overview-side-column">
          <div className="section-heading aside-heading"><div><h2>تحتاج تدخلك</h2><p>عناصر قد تؤثر على موعد التسليم</p></div><span className="alert-count">{matchingConflicts.length}</span></div>
          <div className="conflict-stack">
            {conflicts.length ? conflicts.map((conflict) => <ConflictCard key={conflict.id} conflict={conflict} project={getProject(workspace, conflict.projectId)} onResolve={onResolveConflict} compact />) : <div className="panel all-clear"><span><Check size={18} /></span><strong>لا توجد عوائق جديدة</strong><p>المشاريع تسير دون تنبيهات مفتوحة.</p></div>}
          </div>
          <div className="panel team-panel">
            <div className="panel-title-row"><div><span className="eyebrow">إيقاع الفريق</span><h3>إنجاز المهام</h3></div></div>
            <div className="team-progress"><div className="progress-ring" style={{ background: `conic-gradient(var(--teal) 0 ${completionRate}%, #e9e7e0 ${completionRate}% 100%)` }}><span>{completionRate}٪</span></div><div><strong>{completionRate >= 70 ? 'تقدم قوي' : completionRate >= 35 ? 'وتيرة ثابتة' : 'بداية المسار'}</strong><p>أُغلقت <b>{completedTasks}</b> من أصل <b>{workspace.tasks.length}</b> مهمة في مساحة العمل.</p></div></div>
            <div className="team-members"><div className="avatar-stack">{teamMembers.map((member, index) => <span className={`avatar ${['avatar-teal', 'avatar-coral', 'avatar-blue', 'avatar-gold'][index]}`} key={member}>{member.split(' ').slice(0, 2).map((part) => part[0]).join('')}</span>)}</div><span>{teamMembers.length} أعضاء يعملون على <b>{workspace.projects.filter((project) => project.status === 'active').length}</b> مشاريع نشطة</span></div>
          </div>
          <div className="tip-strip"><div className="tip-strip-icon"><Target size={17} /></div><div><strong>خطوة صغيرة تصنع فرقًا</strong><p>ابدأ بالمهمة التي تفتح الطريق لبقية العمل.</p></div><ArrowDownLeft size={16} /></div>
        </aside>
      </div>
    </>
  );
}

function SectionHeader({ title, subtitle, action, onAction }: { title: string; subtitle?: string; action?: string; onAction?: () => void }) {
  return <div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action && <button className="section-action" onClick={onAction}>{action}<ArrowLeft size={15} /></button>}</div>;
}

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  return (
    <button className={`project-card project-${project.color}`} onClick={onClick}>
      <div className="project-card-top"><span className="project-mark"><FolderKanban size={17} /></span><span className={`project-status status-${project.status}`}>{project.status === 'active' ? 'نشط' : project.status === 'paused' ? 'متوقف مؤقتًا' : 'مكتمل'}</span><ChevronLeft size={18} className="more-icon" aria-hidden="true" /></div>
      <h3>{project.name}</h3><p className="project-description">{project.description}</p>
      <div className="project-progress-meta"><span>التقدم</span><strong>{project.progress}٪</strong></div>
      <div className="progress-track"><span style={{ width: `${project.progress}%` }} /></div>
      <div className="project-card-bottom"><div className="avatar-stack small"><span className="avatar avatar-teal">{project.team[0] ?? 'ف'}</span><span className="avatar avatar-coral">{project.team[1] ?? 'ع'}</span>{project.team.length > 2 && <span className="avatar avatar-blue">+{project.team.length - 2}</span>}</div><span className="due-label"><CalendarDays size={13} />{displayDate(project.dueDate)}</span></div>
    </button>
  );
}

function ProjectsView({ workspace, search, selectedProjectId, onSelectProject, onBack, onStatusChange, onNewProject, onNewTask }: {
  workspace: WorkspaceData; search: string; selectedProjectId: string | null; onSelectProject: (projectId: string) => void;
  onBack: () => void; onStatusChange: (id: string, status: TaskStatus) => void; onNewProject: () => void; onNewTask: (projectId?: string) => void;
}) {
  const selectedProject = workspace.projects.find((project) => project.id === selectedProjectId);
  if (selectedProject) return <ProjectDetailView project={selectedProject} workspace={workspace} onBack={onBack} onNewTask={onNewTask} onStatusChange={onStatusChange} />;
  const projects = workspace.projects.filter((project) => matches(`${project.name} ${project.description} ${project.owner}`, search));
  const activeCount = projects.filter((project) => project.status === 'active').length;
  return <>
    <PageHeading eyebrow="محفظة العمل" title="المشاريع" description="اجمع الجهود حول نتائج واضحة، وتابع التقدم في كل مساحة.">
      <button className="button button-secondary" onClick={() => onNewTask()}><Plus size={17} />مهمة جديدة</button><button className="button button-primary" onClick={onNewProject}><Plus size={17} />مشروع جديد</button>
    </PageHeading>
    <div className="page-summary-strip"><div><span className="summary-number">{String(projects.length).padStart(2, '0')}</span><span>مشاريع في المساحة</span></div><div><span className="summary-number">{String(activeCount).padStart(2, '0')}</span><span>تعمل الآن</span></div><div><span className="summary-number">{String(workspace.tasks.filter((task) => task.status === 'blocked').length).padStart(2, '0')}</span><span>مهام متوقفة</span></div><div className="summary-note"><Users size={16} />أربعة أعضاء يتشاركون العمل</div></div>
    <SectionHeader title="كل المشاريع" subtitle="مرتبة حسب التقدم والموعد القادم" />
    <section className="project-card-grid projects-page-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} onClick={() => onSelectProject(project.id)} />)}{projects.length === 0 && <EmptyState title="لم نعثر على مشروع" copy="عدّل البحث أو أنشئ مشروعًا جديدًا." />}</section>
    <div className="panel project-list-panel"><div className="table-heading"><div><span className="eyebrow">ملخص سريع</span><h3>المواعيد القادمة</h3></div><span className="table-note">{projects.length} مشاريع</span></div><div className="table-scroll"><table className="data-table"><thead><tr><th>المشروع</th><th>المسؤول</th><th>التقدم</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>{projects.map((project) => <tr key={project.id}><td><span className={`mini-project-mark mark-${project.color}`} />{project.name}</td><td>{project.owner}</td><td><div className="table-progress"><span className="progress-track"><i style={{ width: `${project.progress}%` }} /></span><small>{project.progress}٪</small></div></td><td>{displayDate(project.dueDate)}</td><td><span className={`project-status status-${project.status}`}>{project.status === 'active' ? 'نشط' : project.status === 'paused' ? 'متوقف مؤقتًا' : 'مكتمل'}</span></td></tr>)}</tbody></table></div></div>
  </>;
}

function TasksView({ workspace, search, onNewTask, onStatusChange }: { workspace: WorkspaceData; search: string; onNewTask: () => void; onStatusChange: (id: string, status: TaskStatus) => void }) {
  const [mode, setMode] = useState<TaskMode>('list');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const tasks = useMemo(() => workspace.tasks.filter((task) => {
    const projectName = getProject(workspace, task.projectId)?.name ?? '';
    return matches(`${task.title} ${task.assignee} ${projectName}`, search) && (statusFilter === 'all' || task.status === statusFilter);
  }).sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]), [workspace, search, statusFilter]);
  return <>
    <PageHeading eyebrow="العمل اليومي" title="المهام" description="رتّب خطواتك، وحدد ما الذي ينتظر وما الذي يحتاج مساعدة."><button className="button button-primary" onClick={onNewTask}><Plus size={17} />مهمة جديدة</button></PageHeading>
    <div className="task-controls"><div className="filter-tabs" role="group" aria-label="تصفية المهام"><button className={statusFilter === 'all' ? 'selected' : ''} onClick={() => setStatusFilter('all')}>الكل <span>{workspace.tasks.length}</span></button><button className={statusFilter === 'planned' ? 'selected' : ''} onClick={() => setStatusFilter('planned')}>لم تبدأ</button><button className={statusFilter === 'in_progress' ? 'selected' : ''} onClick={() => setStatusFilter('in_progress')}>قيد التنفيذ</button><button className={statusFilter === 'blocked' ? 'selected' : ''} onClick={() => setStatusFilter('blocked')}>متوقفة</button><button className={statusFilter === 'done' ? 'selected' : ''} onClick={() => setStatusFilter('done')}>مكتملة</button></div><div className="view-toggle"><button className={mode === 'list' ? 'selected' : ''} onClick={() => setMode('list')} aria-label="عرض قائمة"><ListChecks size={17} /></button><button className={mode === 'board' ? 'selected' : ''} onClick={() => setMode('board')} aria-label="عرض لوحة"><LayoutDashboard size={17} /></button></div></div>
    {mode === 'list' ? <div className="panel task-list-full"><TaskList tasks={tasks} workspace={workspace} onStatusChange={onStatusChange} /></div> : <KanbanBoard tasks={tasks} workspace={workspace} onStatusChange={onStatusChange} />}
    <div className="task-footnote"><span><span className="tiny-dot" />تظهر المهام مرتبة حسب الأولوية</span><span>{tasks.length} نتيجة</span></div>
  </>;
}

function TaskList({ tasks, workspace, onStatusChange, compact = false }: { tasks: Task[]; workspace: WorkspaceData; onStatusChange: (id: string, status: TaskStatus) => void; compact?: boolean }) {
  if (tasks.length === 0) return <EmptyState title="لا توجد مهام مطابقة" copy="لا توجد عناصر في هذا العرض حاليًا." />;
  return <div className={`table-scroll ${compact ? 'compact-scroll' : ''}`}><table className={`data-table task-table ${compact ? 'is-compact' : ''}`}><thead><tr><th>المهمة</th><th>المشروع</th><th>المسؤول</th><th>الأولوية</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>{tasks.map((task) => <tr key={task.id}><td><span className={`task-check ${task.status === 'done' ? 'is-done' : ''}`}>{task.status === 'done' && <Check size={12} />}</span><span className="task-title">{task.title}{task.dependencies.length > 0 && <small className="dependency-hint"><GitBranch size={11} /> تعتمد على {task.dependencies.length}</small>}</span></td><td><span className="project-cell"><span className={`mini-project-mark mark-${getProject(workspace, task.projectId)?.color ?? 'teal'}`} />{getProject(workspace, task.projectId)?.name ?? 'مشروع'}</span></td><td><span className="assignee-cell"><span className="avatar avatar-tiny">{task.assignee.split(' ').slice(0, 2).map((part) => part[0]).join('')}</span>{task.assignee}</span></td><td><PriorityTag priority={task.priority} /></td><td><span className={`date-cell ${daysUntil(task.dueDate) < 0 && task.status !== 'done' ? 'is-late' : ''}`}>{displayDate(task.dueDate)}</span></td><td><select aria-label={`حالة: ${task.title}`} className={`status-select status-${task.status}`} value={task.status} onChange={(event) => onStatusChange(task.id, event.target.value as TaskStatus)}>{statusOrder.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}</select></td></tr>)}</tbody></table></div>;
}

function PriorityTag({ priority }: { priority: TaskPriority }) {
  return <span className={`priority-tag priority-${priority}`}><span />{priorityLabels[priority]}</span>;
}

function KanbanBoard({ tasks, workspace, onStatusChange }: { tasks: Task[]; workspace: WorkspaceData; onStatusChange: (id: string, status: TaskStatus) => void }) {
  const [dragged, setDragged] = useState('');
  return <div className="kanban-board">{statusOrder.map((status) => {
    const columnTasks = tasks.filter((task) => task.status === status);
    return <section className={`kanban-column column-${status}`} key={status} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const taskId = event.dataTransfer.getData('text/plain') || dragged; if (taskId) void onStatusChange(taskId, status); setDragged(''); }}>
      <div className="kanban-column-head"><span className={`kanban-status-dot ${status}`} /><h3>{statusLabels[status]}</h3><span className="kanban-count">{columnTasks.length}</span></div>
      <div className="kanban-cards">{columnTasks.map((task) => <article className="kanban-card" key={task.id} draggable onDragStart={(event) => { setDragged(task.id); event.dataTransfer.setData('text/plain', task.id); }} onDragEnd={() => setDragged('')}><div className="kanban-card-top"><PriorityTag priority={task.priority} /></div><h4>{task.title}</h4><div className="kanban-project"><span className={`mini-project-mark mark-${getProject(workspace, task.projectId)?.color ?? 'teal'}`} />{getProject(workspace, task.projectId)?.name ?? 'مشروع'}</div><div className="kanban-card-foot"><span className={`avatar avatar-tiny ${task.assignee.includes('سارة') ? 'avatar-coral' : ''}`}>{task.assignee.split(' ').slice(0, 2).map((part) => part[0]).join('')}</span><span className={daysUntil(task.dueDate) < 0 && status !== 'done' ? 'is-late' : ''}><CalendarDays size={13} />{displayDate(task.dueDate)}</span><button className="kanban-next" aria-label={`نقل ${task.title} إلى الحالة التالية`} onClick={() => { const index = statusOrder.indexOf(status); if (index < statusOrder.length - 1) onStatusChange(task.id, statusOrder[index + 1]); }}><ChevronLeft size={15} /></button></div></article>)}</div>
    </section>;
  })}</div>;
}

function TimelineView({ workspace, search }: { workspace: WorkspaceData; search: string }) {
  const tasks = workspace.tasks.filter((task) => task.status !== 'done' && matches(`${task.title} ${task.assignee} ${getProject(workspace, task.projectId)?.name ?? ''}`, search)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const days = [...new Set(tasks.map((task) => task.dueDate))];
  return <>
    <PageHeading eyebrow="تسلسل العمل" title="الجدول الزمني" description="اعرف ما الذي يأتي أولًا، وأين تعتمد خطوة على أخرى."><span className="button button-secondary timeline-scope"><CalendarDays size={16} />حسب تاريخ الاستحقاق</span></PageHeading>
    <div className="timeline-summary"><div className="timeline-date-card"><span className="eyebrow">مواعيد الاستحقاق</span><strong>المهام المفتوحة</strong><span>{tasks.length} مهمة مرتبة حسب التاريخ</span></div><div className="timeline-legend"><span><i className="legend-dot dot-teal" />قيد التنفيذ</span><span><i className="legend-dot dot-gold" />لم تبدأ</span><span><i className="legend-dot dot-coral" />متوقفة</span></div></div>
    <section className="timeline-list">{days.length ? days.map((day) => <div className="timeline-day" key={day}><div className="timeline-day-date"><strong>{displayDate(day)}</strong><span>{daysUntil(day) === 0 ? 'اليوم' : daysUntil(day) === 1 ? 'غدًا' : daysUntil(day) < 0 ? 'متأخرة' : `بعد ${daysUntil(day)} أيام`}</span></div><div className="timeline-day-items">{tasks.filter((task) => task.dueDate === day).map((task) => <article className={`timeline-item timeline-${task.status}`} key={task.id}><span className="timeline-line" /><div className="timeline-item-card"><div className="timeline-item-copy"><span className={`kanban-status-dot ${task.status}`} /><div><strong>{task.title}</strong><span>{getProject(workspace, task.projectId)?.name ?? 'مشروع'} <span className="bullet-separator">·</span> {task.assignee}</span></div></div><PriorityTag priority={task.priority} /><span className={`status-pill status-${task.status}`}>{statusLabels[task.status]}</span></div>{task.dependencies.map((dependency) => <div className="dependency-line" key={dependency}><GitBranch size={13} /> مرتبطة بمهمة أخرى <ArrowUpLeft size={13} /></div>)}</article>)}</div></div>) : <EmptyState title="الجدول هادئ الآن" copy="لا توجد مهام مفتوحة تطابق البحث." />}</section>
  </>;
}

function ConflictsView({ workspace, search, onResolve }: { workspace: WorkspaceData; search: string; onResolve: (id: string) => void }) {
  const open = workspace.conflicts.filter((conflict) => !conflict.resolved && matches(`${conflict.title} ${conflict.description}`, search));
  const resolved = workspace.conflicts.filter((conflict) => conflict.resolved);
  return <>
    <PageHeading eyebrow="حماية مواعيد التسليم" title="التعارضات والعوائق" description="إشارات مبكرة إلى الاعتماديات والتداخلات التي قد تؤخر التقدم."><button className="button button-secondary" onClick={() => window.print()}><FilePlus2 size={16} />تصدير الملخص</button></PageHeading>
    <div className="conflict-overview"><div className="conflict-number"><span>{String(open.length).padStart(2, '0')}</span><div><strong>تنبيهات مفتوحة</strong><small>تحتاج إلى مراجعة الفريق</small></div><AlertCircle size={22} /></div><div className="conflict-info"><strong>كيف نقرأ هذه الإشارات؟</strong><p>يظهر التنبيه عندما تتعطل مهمة بانتظار اعتماد، أو تتقاطع مواعيد العمل على الفريق نفسه. راجع السبب ثم سجّل الإجراء المناسب.</p></div></div>
    <SectionHeader title="تحتاج مراجعة" subtitle="ابدأ بالعوائق ذات الأثر الأعلى" />
    <div className="conflict-page-list">{open.length ? open.map((conflict) => <ConflictCard key={conflict.id} conflict={conflict} project={getProject(workspace, conflict.projectId)} onResolve={onResolve} />) : <EmptyState title="كل شيء يسير بوضوح" copy="لا توجد تنبيهات مفتوحة تطابق البحث." />}</div>
    {resolved.length > 0 && <div className="resolved-section"><SectionHeader title="تمت معالجتها" subtitle="سجل التنبيهات التي أُغلقت" /><div className="resolved-list">{resolved.map((item) => <div key={item.id}><CheckCircle2 size={16} /><span>{item.title}</span><small>{getProject(workspace, item.projectId)?.name}</small><span className="resolved-tag">تمت المعالجة</span></div>)}</div></div>}
  </>;
}

function ConflictCard({ conflict, project, onResolve, compact = false }: { conflict: WorkConflict; project?: Project; onResolve: (id: string) => void; compact?: boolean }) {
  const severityText: Record<ConflictSeverity, string> = { high: 'أثر مرتفع', medium: 'مراجعة مطلوبة' };
  return <article className={`conflict-card ${compact ? 'is-compact' : ''} severity-${conflict.severity}`}><div className="conflict-card-head"><span className={`conflict-icon severity-icon-${conflict.severity}`}><AlertCircle size={18} /></span><span className="severity-label">{severityText[conflict.severity]}</span></div><div className="conflict-card-content"><span className="conflict-project">{project?.name ?? 'مشروع'}</span><h3>{conflict.title}</h3><p>{conflict.description}</p>{!compact && <div className="conflict-recommendation"><Sparkles size={15} /><span><b>اقتراح:</b> {conflict.recommendedAction}</span></div>}</div><div className="conflict-card-footer"><span className="conflict-related"><GitBranch size={14} />{conflict.taskIds.length} {conflict.taskIds.length === 1 ? 'مهمة مرتبطة' : 'مهام مرتبطة'}</span><button className="quiet-button" onClick={() => onResolve(conflict.id)}>تسجيل المعالجة <Check size={15} /></button></div></article>;
}

function CreateModal({ kind, projects, defaultProjectId, onClose, onCreateProject, onCreateTask }: {
  kind: Exclude<ModalKind, null>; projects: Project[]; defaultProjectId: string | null; onClose: () => void;
  onCreateProject: (input: CreateProjectInput) => Promise<void>; onCreateTask: (input: CreateTaskInput) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isProject = kind === 'project';
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, saving]);
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true); setError('');
    try {
      if (isProject) {
        await onCreateProject({ name: String(form.get('name')).trim(), description: String(form.get('description')).trim(), dueDate: String(form.get('dueDate')) });
      } else {
        await onCreateTask({ title: String(form.get('title')).trim(), projectId: String(form.get('projectId')), assignee: String(form.get('assignee')).trim(), priority: String(form.get('priority')) as TaskPriority, dueDate: String(form.get('dueDate')) });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'تعذر حفظ العنصر.');
    } finally { setSaving(false); }
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><div><span className="eyebrow">مساحة العمل</span><h2 id="modal-title">{isProject ? 'إنشاء مشروع' : 'إضافة مهمة'}</h2><p>{isProject ? 'حدد النتيجة والموعد، ويمكنك إضافة الفريق لاحقًا.' : 'أضف خطوة واضحة لتظهر للفريق ضمن مسار العمل.'}</p></div><button className="icon-button" aria-label="إغلاق" onClick={onClose}><X size={19} /></button></div><form onSubmit={(event) => void handleSubmit(event)}>
    {isProject ? <><label className="field-label">اسم المشروع<input name="name" required maxLength={70} placeholder="مثال: إطلاق مساحة العملاء" autoFocus /></label><label className="field-label">وصف مختصر<textarea name="description" rows={3} maxLength={180} placeholder="ما النتيجة التي يعمل عليها الفريق؟" /></label><label className="field-label">الموعد المتوقع<input name="dueDate" type="date" defaultValue={dateIn(14)} required /></label></> : <><label className="field-label">عنوان المهمة<input name="title" required maxLength={100} placeholder="ما الخطوة التالية؟" autoFocus /></label><div className="form-row"><label className="field-label">المشروع<select name="projectId" required defaultValue={defaultProjectId ?? projects[0]?.id}>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label><label className="field-label">الأولوية<select name="priority" defaultValue="normal"><option value="urgent">عاجل</option><option value="high">مرتفع</option><option value="normal">متوسط</option><option value="low">منخفض</option></select></label></div><div className="form-row"><label className="field-label">المسؤول<input name="assignee" required defaultValue="ريم ناصر" /></label><label className="field-label">تاريخ الاستحقاق<input name="dueDate" type="date" required defaultValue={dateIn(3)} /></label></div></>}
    {error && <div className="form-error"><AlertCircle size={15} />{error}</div>}<div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>إلغاء</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'جارٍ الحفظ…' : isProject ? 'إنشاء المشروع' : 'إضافة المهمة'}<ArrowLeft size={15} /></button></div>
  </form></section></div>;
}

function EmptyState({ title, copy }: { title: string; copy: string }) {
  return <div className="empty-state"><span><CheckCircle2 size={20} /></span><strong>{title}</strong><p>{copy}</p></div>;
}
function LoadingState() { return <div className="loading-state"><div className="loading-orbit" /><strong>جارٍ ترتيب مساحة العمل…</strong><span>نحمّل المشاريع والمهام المترابطة</span></div>; }
function matches(content: string, search: string) { return !search.trim() || content.toLocaleLowerCase('ar').includes(search.trim().toLocaleLowerCase('ar')); }
function ProjectDetailView({ project, workspace, onBack, onNewTask, onStatusChange }: {
  project: Project; workspace: WorkspaceData; onBack: () => void; onNewTask: (projectId: string) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
}) {
  const tasks = workspace.tasks.filter((task) => task.projectId === project.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const completed = tasks.filter((task) => task.status === 'done').length;
  const blocked = tasks.filter((task) => task.status === 'blocked').length;
  return <>
    <PageHeading eyebrow="ملف المشروع" title={project.name} description="تقدم المشروع وموعده والمهام المرتبطة به في مكان واحد.">
      <button className="button button-secondary" onClick={onBack}><ArrowLeft size={16} />كل المشاريع</button>
      <button className="button button-primary" onClick={() => onNewTask(project.id)}><Plus size={16} />مهمة جديدة</button>
    </PageHeading>
    <section className={`project-detail-card project-${project.color}`}>
      <div className="project-detail-identity"><span className="project-mark"><FolderKanban size={20} /></span><div><span className={`project-status status-${project.status}`}>{project.status === 'active' ? 'نشط' : project.status === 'paused' ? 'متوقف مؤقتًا' : 'مكتمل'}</span><p>{project.description}</p></div></div>
      <div className="project-detail-progress"><div><span>التقدم الكلي</span><strong>{project.progress}٪</strong></div><span className="progress-track"><span style={{ width: `${project.progress}%` }} /></span></div>
      <div className="project-detail-facts"><div><span>المسؤول</span><strong>{project.owner}</strong></div><div><span>موعد التسليم</span><strong>{displayDate(project.dueDate)}</strong></div><div><span>المهام</span><strong>{tasks.length} <small>· {completed} مكتملة · {blocked} متوقفة</small></strong></div></div>
    </section>
    <SectionHeader title="مهام المشروع" subtitle="تابع الخطوات المرتبطة بهذا المشروع فقط" />
    {tasks.length ? <div className="panel task-list-full"><TaskList tasks={tasks} workspace={workspace} onStatusChange={onStatusChange} /></div> : <div className="panel"><EmptyState title="لا توجد مهام لهذا المشروع بعد" copy="أضف أول خطوة حتى يظهر التقدم هنا." /></div>}
  </>;
}

import type { WorkspaceData } from '../features/projects/types';

const dateAfter = (days: number) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const initialWorkspace: WorkspaceData = {
  projects: [
    {
      id: 'p-client-portal',
      name: 'بوابة العملاء الجديدة',
      description: 'تجربة رقمية أبسط لعملائنا من أول تسجيل الدخول وحتى إنجاز الطلب.',
      status: 'active', progress: 72, owner: 'ريم ناصر', team: ['RN', 'SA', 'MH'], dueDate: dateAfter(8), color: 'teal',
    },
    {
      id: 'p-onboarding',
      name: 'تحسين تجربة التهيئة',
      description: 'تقليل الخطوات الأولى ومساعدة المستخدم على الوصول إلى القيمة أسرع.',
      status: 'active', progress: 48, owner: 'سارة أحمد', team: ['SA', 'FK', 'RN'], dueDate: dateAfter(14), color: 'coral',
    },
    {
      id: 'p-components',
      name: 'مكتبة واجهات المنتج',
      description: 'مكونات متناسقة يسهل تطويرها ومشاركتها بين الفرق.',
      status: 'active', progress: 86, owner: 'محمد حسن', team: ['MH', 'RN'], dueDate: dateAfter(5), color: 'blue',
    },
    {
      id: 'p-insights',
      name: 'تقارير النمو',
      description: 'مؤشرات واضحة تساعد الفرق على اتخاذ قرارات أفضل.',
      status: 'paused', progress: 31, owner: 'فهد كمال', team: ['FK', 'SA'], dueDate: dateAfter(22), color: 'gold',
    },
  ],
  tasks: [
    { id: 't-1', projectId: 'p-client-portal', title: 'اعتماد تدفق إنشاء الحساب', assignee: 'ريم ناصر', status: 'in_progress', priority: 'urgent', dueDate: dateAfter(1), dependencies: [] },
    { id: 't-2', projectId: 'p-client-portal', title: 'مراجعة نصوص رسائل الخطأ', assignee: 'سارة أحمد', status: 'blocked', priority: 'high', dueDate: dateAfter(2), dependencies: ['t-1'] },
    { id: 't-3', projectId: 'p-client-portal', title: 'تجهيز حالات صفحة الطلبات', assignee: 'محمد حسن', status: 'planned', priority: 'normal', dueDate: dateAfter(4), dependencies: ['t-1'] },
    { id: 't-4', projectId: 'p-onboarding', title: 'اختبار النموذج مع خمسة مستخدمين', assignee: 'سارة أحمد', status: 'in_progress', priority: 'high', dueDate: dateAfter(3), dependencies: [] },
    { id: 't-5', projectId: 'p-onboarding', title: 'تجميع الملاحظات حسب الأولوية', assignee: 'فهد كمال', status: 'planned', priority: 'normal', dueDate: dateAfter(7), dependencies: ['t-4'] },
    { id: 't-6', projectId: 'p-components', title: 'توثيق حالات أزرار الإجراءات', assignee: 'محمد حسن', status: 'done', priority: 'low', dueDate: dateAfter(-1), dependencies: [] },
    { id: 't-7', projectId: 'p-components', title: 'مراجعة التباين وإمكانية الوصول', assignee: 'ريم ناصر', status: 'in_progress', priority: 'high', dueDate: dateAfter(2), dependencies: [] },
    { id: 't-8', projectId: 'p-insights', title: 'توحيد تعريفات مؤشرات النمو', assignee: 'فهد كمال', status: 'planned', priority: 'normal', dueDate: dateAfter(10), dependencies: [] },
    { id: 't-9', projectId: 'p-components', title: 'مراجعة حزمة التسليم قبل النشر', assignee: 'ريم ناصر', status: 'planned', priority: 'high', dueDate: dateAfter(2), dependencies: ['t-7'] },
  ],
  conflicts: [
    {
      id: 'c-1', projectId: 'p-client-portal', title: 'اعتماد النصوص يسبق إغلاق التصميم',
      description: 'مهمة النصوص معطّلة بانتظار اعتماد تدفق إنشاء الحساب؛ الموعدان متقاربان.',
      recommendedAction: 'ثبّت موعد مراجعة قصيرة مع مالكة التدفق اليوم.', severity: 'high', taskIds: ['t-1', 't-2'], resolved: false,
    },
  ],
};

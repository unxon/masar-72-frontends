/* Data access boundary. Demo mode is local-only; set API_BASE to an API origin to opt into REST. */
const API_BASE = ""; // Example: "https://api.example.com/v1"

const seedAgents = [
  { id: "design-01", name: "ليان مراد", role: "مصممة منتجات", specialty: "تصميم", initials: "لم", color: "lilac", status: "available", rating: 4.9, completed: 128, response: "٣ دقائق", model: "تصميم الأنظمة · Figma", description: "تحوّل الأفكار المعقدة إلى تجارب رقمية واضحة، من البحث ورسم الرحلات إلى أنظمة التصميم القابلة للتوسع.", tags: ["UX research", "واجهات", "أنظمة تصميم"], tasks: 3 },
  { id: "marketing-02", name: "سامي الدوسري", role: "استراتيجي نمو", specialty: "تسويق", initials: "سد", color: "coral", status: "working", rating: 4.8, completed: 94, response: "متاح بعد ٢٥ دقيقة", model: "استراتيجية · محتوى · SEO", description: "يبني خطط نمو عملية تجمع بين فهم الجمهور، المحتوى، وتحسين قنوات الاكتساب.", tags: ["نمو", "SEO", "محتوى"], tasks: 2 },
  { id: "analysis-03", name: "نور العتيبي", role: "محللة بيانات", specialty: "تحليل", initials: "نع", color: "mint", status: "available", rating: 5.0, completed: 76, response: "٥ دقائق", model: "تحليل · لوحات · SQL", description: "تستخرج الإشارات من البيانات وتحوّلها إلى مؤشرات وقرارات يمكن للفريق التحرك عليها.", tags: ["تحليل بيانات", "تقارير", "SQL"], tasks: 1 },
  { id: "dev-04", name: "عمر الخالدي", role: "مهندس برمجيات", specialty: "برمجة", initials: "عخ", color: "blue", status: "available", rating: 4.9, completed: 143, response: "دقيقة واحدة", model: "واجهات · API · مراجعة كود", description: "ينفذ ميزات الويب بسرعة مع عناية بالوضوح، الاعتمادية، وتجربة المطور.", tags: ["JavaScript", "واجهات", "API"], tasks: 4 },
  { id: "security-05", name: "هند السالم", role: "مستشارة أمن رقمي", specialty: "أمن", initials: "هس", color: "amber", status: "busy", rating: 4.9, completed: 61, response: "متاحة غدًا", model: "مراجعة · سياسات · توعية", description: "تساعد على اكتشاف المخاطر وتحسين الممارسات الأمنية ضمن مراجعات آمنة وغير تشغيلية.", tags: ["تقييم مخاطر", "سياسات", "خصوصية"], tasks: 1 },
  { id: "project-06", name: "فهد الحربي", role: "مدير مشاريع", specialty: "إدارة المشاريع", initials: "فح", color: "slate", status: "available", rating: 4.7, completed: 89, response: "٤ دقائق", model: "تخطيط · متابعة · تنسيق", description: "يجمع الفرق حول خطة واقعية، يوضح الأولويات، ويكشف العوائق قبل أن تتضخم.", tags: ["تخطيط", "Agile", "تنسيق"], tasks: 2 }
];

const pause = (ms = 180) => new Promise(resolve => setTimeout(resolve, ms));
const copy = value => JSON.parse(JSON.stringify(value));

const mockAdapter = (() => {
  let agents = copy(seedAgents);
  const assignments = [
    { id: "demo-1", title: "مراجعة رحلة التسجيل", agentId: "design-01", status: "قيد التنسيق", createdAt: "اليوم، ١٠:٢٤" },
    { id: "demo-2", title: "تحليل أداء الحملة الأخيرة", agentId: "analysis-03", status: "مسودة", createdAt: "اليوم، ٠٩:٥١" },
    { id: "demo-3", title: "تحديث واجهة لوحة المؤشرات", agentId: "dev-04", status: "قيد التنسيق", createdAt: "أمس، ١٦:١٨" }
  ];
  return {
    async listAgents() { await pause(); return copy(agents); },
    async getOverview() { await pause(); return { available: agents.filter(a => a.status === "available").length, active: 12, completed: 591, satisfaction: 4.9, activity: [42, 58, 49, 72, 66, 84, 76], assignments: copy(assignments.slice(0, 3)) }; },
    async createAssignment(payload) {
      await pause(260);
      const agent = agents.find(a => a.id === payload.agentId);
      if (!agent) throw new Error("الوكيل المحدد غير موجود.");
      const record = { id: `demo-${Date.now()}`, title: payload.title, agentId: payload.agentId, status: "مسودة تجريبية", createdAt: "الآن" };
      assignments.unshift(record);
      return copy(record);
    },
    async setAvailability(id, status) {
      await pause();
      const agent = agents.find(a => a.id === id);
      if (!agent) throw new Error("تعذر العثور على الوكيل.");
      agent.status = status;
      return copy(agent);
    }
  };
})();

function restAdapter(base) {
  const request = async (path, options = {}) => {
    const response = await fetch(`${base.replace(/\/$/, "")}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    if (!response.ok) {
      let message = `تعذر إكمال الطلب (${response.status}).`;
      try { const body = await response.json(); message = body.message || message; } catch (_) {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  };
  return {
    listAgents: () => request("/agents"),
    getOverview: () => request("/overview"),
    createAssignment: payload => request("/assignments", { method: "POST", body: JSON.stringify(payload) }),
    setAvailability: (id, status) => request(`/agents/${encodeURIComponent(id)}/availability`, { method: "PATCH", body: JSON.stringify({ status }) })
  };
}

const adapter = API_BASE ? restAdapter(API_BASE) : mockAdapter;
export const apiMode = API_BASE ? "rest" : "demo";
export const api = Object.freeze({
  listAgents: () => adapter.listAgents(),
  getOverview: () => adapter.getOverview(),
  createAssignment: payload => adapter.createAssignment(payload),
  setAvailability: (id, status) => adapter.setAvailability(id, status)
});

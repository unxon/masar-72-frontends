/*
 * Data access boundary for the demo UI.
 * Keep API_BASE empty for the safe local mock. To opt into a REST service,
 * set API_BASE to its origin/path in this file. No credentials belong here.
 */
const API_BASE = "";

(function (global) {
  "use strict";

  const seedJobs = [
    { id: "job-2401", name: "رصد أسعار منتجات العناية", source: "catalog.example.test", type: "catalog", fields: ["اسم المنتج", "السعر", "العلامة"], status: "running", frequency: "كل ٦ ساعات", records: 1248, progress: 68, updatedAt: "منذ ٨ دقائق", createdAt: "2026-11-24T09:00:00Z", note: "عرض توضيحي" },
    { id: "job-2402", name: "دليل المبادرات الثقافية", source: "culture.example.test", type: "website", fields: ["اسم المبادرة", "المدينة", "تاريخ الفعالية", "الرابط"], status: "ready", frequency: "يوميًا", records: 386, progress: 100, updatedAt: "منذ ٣٥ دقيقة", createdAt: "2026-11-21T12:00:00Z", note: "عرض توضيحي" },
    { id: "job-2403", name: "تقارير السوق الأسبوعية", source: "research.example.test", type: "document", fields: ["عنوان التقرير", "القطاع", "تاريخ النشر"], status: "paused", frequency: "أسبوعيًا", records: 92, progress: 0, updatedAt: "أمس، ٤:٢٠ م", createdAt: "2026-11-19T08:30:00Z", note: "عرض توضيحي" },
    { id: "job-2404", name: "كتالوج الموردين المحليين", source: "suppliers.example.test", type: "feed", fields: ["اسم المورد", "الفئة", "المنطقة", "التقييم"], status: "ready", frequency: "يوميًا", records: 2104, progress: 100, updatedAt: "أمس، ١١:٠٥ ص", createdAt: "2026-11-16T14:00:00Z", note: "عرض توضيحي" },
    { id: "job-2405", name: "مؤشرات النشر المفتوح", source: "open-data.example.test", type: "website", fields: ["المؤشر", "القيمة", "السنة"], status: "error", frequency: "يدوي", records: 57, progress: 0, updatedAt: "٢ ديسمبر، ١:١٢ م", createdAt: "2026-11-12T10:00:00Z", note: "محاكاة خطأ توضيحية" }
  ];
  const seedActivity = [
    { id: "evt-1", kind: "success", title: "اكتملت محاكاة", jobName: "دليل المبادرات الثقافية", detail: "386 سجلًا تجريبيًا · لا اتصال بمصدر خارجي", time: "منذ ٣٥ دقيقة" },
    { id: "evt-2", kind: "run", title: "بدأت محاكاة محلية", jobName: "رصد أسعار منتجات العناية", detail: "تقدّم افتراضي 68٪ · بيانات مولّدة", time: "منذ ٨ دقائق" },
    { id: "evt-3", kind: "paused", title: "تم إيقاف المهمة", jobName: "تقارير السوق الأسبوعية", detail: "إيقاف يدوي داخل العرض التجريبي", time: "أمس، ٤:٢٠ م" },
    { id: "evt-4", kind: "success", title: "حُدّث مخطط الحقول", jobName: "كتالوج الموردين المحليين", detail: "إضافة حقل التقييم إلى بيانات العرض", time: "أمس، ١١:٠٥ ص" },
    { id: "evt-5", kind: "simulated", title: "حالة توضيحية: تعذّر الاكتمال", jobName: "مؤشرات النشر المفتوح", detail: "خطأ مصطنع لعرض حالة الفشل، لا يوجد طلب شبكي", time: "٢ ديسمبر، ١:١٢ م" }
  ];
  const seedFields = [
    { name: "اسم العنصر", key: "item_name", type: "نص", jobs: 4 },
    { name: "السعر", key: "price", type: "رقم عشري", jobs: 2 },
    { name: "تاريخ النشر", key: "published_at", type: "تاريخ", jobs: 3 },
    { name: "التصنيف", key: "category", type: "قائمة", jobs: 3 },
    { name: "الرابط المرجعي", key: "source_url", type: "رابط نصي", jobs: 5 },
    { name: "المنطقة", key: "region", type: "نص", jobs: 2 },
    { name: "العلامة التجارية", key: "brand", type: "نص", jobs: 1 }
  ];

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function freshState() {
    return { jobs: clone(seedJobs), activity: clone(seedActivity), fields: clone(seedFields) };
  }
  let state = freshState();

  function makeId() {
    return "job-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  }
  function summary(jobs, fields) {
    const active = jobs.filter((job) => job.status === "running" || job.status === "ready").length;
    const records = jobs.reduce((sum, job) => sum + (Number(job.records) || 0), 0);
    const success = jobs.length ? Math.round((jobs.filter((job) => job.status === "ready" || job.status === "running").length / jobs.length) * 100) : 0;
    const types = { website: "مواقع", catalog: "كتالوجات", feed: "تغذيات", document: "مستندات" };
    const sourceCounts = Object.keys(types).map((type) => ({ type, label: types[type], count: jobs.filter((job) => job.type === type).length }));
    return { active, total: jobs.length, records, success, fields: fields.length, sourceCounts };
  }

  const mock = {
    mode: "mock",
    async getOverview() { await delay(90); return summary(state.jobs, state.fields); },
    async listJobs() { await delay(80); return clone(state.jobs); },
    async listFields() { await delay(60); return clone(state.fields); },
    async listActivity() { await delay(60); return clone(state.activity); },
    async createJob(input) {
      await delay(120);
      const job = { id: makeId(), name: input.name.trim(), source: input.source.trim(), type: input.type || "website", fields: (input.fields || []).filter(Boolean), status: "ready", frequency: input.frequency || "يدوي", records: 0, progress: 0, updatedAt: "الآن", createdAt: new Date().toISOString(), note: "مهمة تجريبية جديدة" };
      state.jobs.unshift(job);
      state.activity.unshift({ id: "evt-" + makeId(), kind: "success", title: "أُنشئت مهمة تجريبية", jobName: job.name, detail: "أُضيفت محليًا؛ لم يتم الاتصال بالمصدر", time: "الآن" });
      return clone(job);
    },
    async updateJob(id, changes) {
      await delay(90);
      const job = state.jobs.find((item) => item.id === id);
      if (!job) throw new Error("المهمة غير موجودة في البيانات التجريبية.");
      Object.assign(job, changes, { updatedAt: "الآن" });
      state.activity.unshift({ id: "evt-" + makeId(), kind: "paused", title: changes.status === "paused" ? "أُوقفت المهمة" : "حُدّثت المهمة", jobName: job.name, detail: "تغيير محلي ضمن العرض التجريبي", time: "الآن" });
      return clone(job);
    },
    async runJob(id) {
      await delay(140);
      const job = state.jobs.find((item) => item.id === id);
      if (!job) throw new Error("المهمة غير موجودة في البيانات التجريبية.");
      job.status = "running"; job.progress = 18; job.updatedAt = "الآن";
      state.activity.unshift({ id: "evt-" + makeId(), kind: "run", title: "بدأت محاكاة تشغيل", jobName: job.name, detail: "محاكاة محلية فقط؛ لم يتم إرسال أي طلب", time: "الآن" });
      return clone(job);
    }
  };

  function request(path, options = {}) {
    return fetch(API_BASE.replace(/\/$/, "") + path, {
      method: options.method || "GET",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(async (response) => {
      const payload = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error((payload && payload.message) || `تعذّر إكمال الطلب (${response.status}).`);
      return payload;
    });
  }
  const rest = {
    mode: "rest",
    getOverview: () => request("/api/overview"),
    listJobs: () => request("/api/jobs"),
    listFields: () => request("/api/fields"),
    listActivity: () => request("/api/activity"),
    createJob: (input) => request("/api/jobs", { method: "POST", body: input }),
    updateJob: (id, changes) => request(`/api/jobs/${encodeURIComponent(id)}`, { method: "PATCH", body: changes }),
    runJob: (id) => request(`/api/jobs/${encodeURIComponent(id)}/run`, { method: "POST", body: {} })
  };

  // API_BASE is intentionally empty by default. REST calls are only enabled
  // after an operator explicitly edits the constant above and configures a service.
  global.DataExtractorAPI = Object.freeze(API_BASE ? rest : mock);
})(window);

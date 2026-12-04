/*
 * مِداد — واجهة البيانات
 * الوضع الافتراضي محاكاة محلية في الذاكرة فقط. لتفعيل REST عدّل API_BASE أدناه.
 * لا توجد مفاتيح أو اتصالات بمنصات تسويق خارجية في هذا الملف.
 */
const API_BASE = ""; // مثال: "https://api.example.test" — تركه فارغاً يبقي الوضع التجريبي

(() => {
  "use strict";

  const initialCampaigns = [
    { id: "cmp-2401", name: "حكاية الشتاء تبدأ هنا", objective: "وعي العلامة", channels: ["instagram", "tiktok"], status: "active", reach: 28400, conversions: 312, updatedAt: "منذ ساعتين", color: "coral", symbol: "✳" },
    { id: "cmp-2398", name: "رسالة ترحيب — العملاء الجدد", objective: "تفعيل العملاء", channels: ["email"], status: "active", reach: 12650, conversions: 486, updatedAt: "اليوم، ٩:١٥ ص", color: "amber", symbol: "✉" },
    { id: "cmp-2392", name: "دليل الهدايا المختارة", objective: "جذب الزيارات", channels: ["instagram", "email", "linkedin"], status: "scheduled", reach: 0, conversions: 0, updatedAt: "تبدأ ١٥ نوفمبر", color: "lilac", symbol: "◇" },
    { id: "cmp-2387", name: "دقيقة إلهام مع خبرائنا", objective: "وعي العلامة", channels: ["tiktok", "linkedin"], status: "active", reach: 19820, conversions: 174, updatedAt: "أمس، ٤:٣٠ م", color: "teal", symbol: "◉" },
    { id: "cmp-2379", name: "عودة دافئة إلى المتجر", objective: "استعادة العملاء", channels: ["email", "instagram"], status: "paused", reach: 7340, conversions: 92, updatedAt: "١٠ نوفمبر", color: "rose", symbol: "↗" },
    { id: "cmp-2372", name: "نشرة أفكار نوفمبر", objective: "الاحتفاظ بالعملاء", channels: ["email", "linkedin"], status: "active", reach: 15280, conversions: 205, updatedAt: "٩ نوفمبر", color: "blue", symbol: "▤" }
  ];
  const demoOverview = {
    reach: 68420,
    conversions: 1269,
    costPerConversion: 18.7,
    roas: 4.8,
    peak: "١٢٫٤ ألف",
    channels: [
      { id: "instagram", label: "إنستغرام", symbol: "◎", share: 78, color: "#f7e9e8", foreground: "#c06e72" },
      { id: "email", label: "البريد الإلكتروني", symbol: "✉", share: 64, color: "#f5efdf", foreground: "#ad8c43" },
      { id: "tiktok", label: "تيك توك", symbol: "♪", share: 49, color: "#e8eff0", foreground: "#476d6d" },
      { id: "linkedin", label: "لينكدإن", symbol: "in", share: 32, color: "#e8eef5", foreground: "#527ba4" }
    ]
  };

  let localCampaigns = initialCampaigns.map((item) => ({ ...item, channels: [...item.channels] }));
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const wait = (ms = 160) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const isRest = () => API_BASE.trim().length > 0;

  async function request(path, options = {}) {
    if (!isRest()) throw new Error("REST adapter is not enabled");
    const response = await fetch(`${API_BASE.replace(/\/$/, "")}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    if (!response.ok) {
      let message = `تعذر إتمام الطلب (${response.status})`;
      try { const body = await response.json(); if (body.message) message = body.message; } catch (_) { /* رسالة الحالة الافتراضية */ }
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  }

  const mockAdapter = {
    async getOverview() {
      await wait();
      return copy(demoOverview);
    },
    async listCampaigns(filters = {}) {
      await wait();
      let items = [...localCampaigns];
      if (filters.status && filters.status !== "all") items = items.filter((item) => item.status === filters.status);
      if (filters.q) {
        const query = filters.q.trim().toLocaleLowerCase("ar");
        items = items.filter((item) => item.name.toLocaleLowerCase("ar").includes(query) || item.objective.toLocaleLowerCase("ar").includes(query));
      }
      if (filters.sort === "reach") items.sort((a, b) => b.reach - a.reach);
      return copy(items);
    },
    async createCampaign(input) {
      await wait(220);
      const item = {
        id: `cmp-${Date.now()}`,
        name: input.name.trim(),
        objective: ({ awareness: "وعي العلامة", traffic: "جذب الزيارات", conversions: "رفع التحويلات", retention: "الاحتفاظ بالعملاء" })[input.objective] || "وعي العلامة",
        channels: [...input.channels],
        status: "scheduled",
        reach: 0,
        conversions: 0,
        updatedAt: "مسودة · الآن",
        color: "teal",
        symbol: "✳"
      };
      localCampaigns = [item, ...localCampaigns];
      return copy(item);
    },
    async setCampaignStatus(id, status) {
      await wait(160);
      const item = localCampaigns.find((campaign) => campaign.id === id);
      if (!item) throw new Error("لم نعثر على هذه الحملة.");
      item.status = status;
      item.updatedAt = "تم التحديث الآن";
      return copy(item);
    }
  };

  const restAdapter = {
    getOverview: () => request("/api/marketing/overview"),
    listCampaigns: (filters = {}) => {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== "all") params.set("status", filters.status);
      if (filters.q) params.set("q", filters.q);
      if (filters.sort) params.set("sort", filters.sort);
      const query = params.toString();
      return request(`/api/marketing/campaigns${query ? `?${query}` : ""}`);
    },
    createCampaign: (input) => request("/api/marketing/campaigns", { method: "POST", body: JSON.stringify(input) }),
    setCampaignStatus: (id, status) => request(`/api/marketing/campaigns/${encodeURIComponent(id)}/status`, { method: "PUT", body: JSON.stringify({ status }) })
  };

  const adapter = isRest() ? restAdapter : mockAdapter;
  window.MarketingAPI = Object.freeze({
    mode: isRest() ? "rest" : "mock",
    getOverview: () => adapter.getOverview(),
    listCampaigns: (filters) => adapter.listCampaigns(filters),
    createCampaign: (input) => adapter.createCampaign(input),
    setCampaignStatus: (id, status) => adapter.setCampaignStatus(id, status)
  });
})();

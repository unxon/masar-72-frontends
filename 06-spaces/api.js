/*
 * Spaces data boundary. Demo adapter is the default and never performs network I/O.
 * Set API_BASE to a service URL to opt into the documented REST adapter.
 */
(function (global) {
  "use strict";

  const API_BASE = ""; // مثال: "https://spaces-api.example.com/v1" — اتركه فارغًا لبيانات العرض المحلية.

  const seedSpaces = [
    { id:"sp-aurora", name:"مشروع أفق", type:"project", description:"إطلاق تجربة العميل الجديدة من البحث الأولي حتى الإطلاق.", color:"coral", icon:"أ", members:[{name:"مازن العتيبي",initial:"م",role:"قائد المشروع",color:"#cb8c75"},{name:"ريم الحربي",initial:"ر",role:"تصميم المنتج",color:"#62836e"},{name:"لينا فهد",initial:"ل",role:"البحث",color:"#9a88b6"},{name:"سالم ناصر",initial:"س",role:"التسويق",color:"#7796a0"}], memberCount:8, activity:"نشط قبل ١٢ دقيقة", favorite:true, updatedAt:"2025-06-18T10:20:00Z" },
    { id:"sp-brand", name:"هوية العلامة", type:"project", description:"تطوير الهوية البصرية ونبرة الصوت لعلامة نواة الجديدة.", color:"lilac", icon:"هـ", members:[{name:"لينا فهد",initial:"ل",role:"مصممة العلامة",color:"#9a88b6"},{name:"ريم الحربي",initial:"ر",role:"مديرة إبداعية",color:"#62836e"},{name:"دانة يوسف",initial:"د",role:"كاتبة المحتوى",color:"#cf967f"}], memberCount:5, activity:"نشط قبل ساعة", favorite:false, updatedAt:"2025-06-18T09:00:00Z" },
    { id:"sp-content", name:"فريق المحتوى", type:"team", description:"تقويم التحرير، الأفكار، ومراجعات المحتوى الأسبوعية.", color:"sage", icon:"م", members:[{name:"عمر ناصر",initial:"ع",role:"قائد الفريق",color:"#849251"},{name:"دانة يوسف",initial:"د",role:"محررة",color:"#cf967f"},{name:"ريم الحربي",initial:"ر",role:"استراتيجية",color:"#62836e"},{name:"سارة علي",initial:"س",role:"كاتبة",color:"#9989bd"}], memberCount:12, activity:"نشط قبل ٣ ساعات", favorite:true, updatedAt:"2025-06-18T07:00:00Z" },
    { id:"sp-research", name:"مختبر الأبحاث", type:"team", description:"مساحة لمشاركة الرؤى وملاحظات مقابلات المستخدمين.", color:"blue", icon:"ب", members:[{name:"نوف خالد",initial:"ن",role:"باحثة تجربة",color:"#648c9c"},{name:"مازن العتيبي",initial:"م",role:"تحليل",color:"#cb8c75"},{name:"ليث منصور",initial:"ل",role:"باحث",color:"#8b7daf"}], memberCount:6, activity:"نشط أمس", favorite:false, updatedAt:"2025-06-17T14:00:00Z" },
    { id:"sp-ops", name:"العمليات والنمو", type:"team", description:"متابعة المبادرات ومؤشرات النمو والتجارب الجارية.", color:"gold", icon:"ن", members:[{name:"سالم ناصر",initial:"س",role:"قائد العمليات",color:"#7796a0"},{name:"عمر ناصر",initial:"ع",role:"محلل نمو",color:"#849251"}], memberCount:9, activity:"نشط أمس", favorite:false, updatedAt:"2025-06-16T12:00:00Z" },
    { id:"sp-notes", name:"مساحتي الخاصة", type:"personal", description:"قائمة الأفكار والملاحظات التي أعود إليها كل يوم.", color:"rose", icon:"ر", members:[{name:"ريم الحربي",initial:"ر",role:"المالكة",color:"#62836e"}], memberCount:1, activity:"تحديث قبل يومين", favorite:false, updatedAt:"2025-06-16T08:00:00Z" }
  ];
  let demoSpaces = seedSpaces.map(function (space) { return Object.assign({}, space, { members: space.members.map(function (m) { return Object.assign({}, m); }) }); });

  function matches(space, options) {
    const query = (options.query || "").trim().toLocaleLowerCase("ar");
    const category = options.category || "all";
    return (category === "all" || space.type === category) && (!query || (space.name + " " + space.description).toLocaleLowerCase("ar").includes(query));
  }

  async function request(path, options) {
    const response = await fetch(API_BASE.replace(/\/$/, "") + path, Object.assign({ headers: { "Content-Type": "application/json" } }, options || {}));
    if (!response.ok) {
      const error = new Error("تعذّر تنفيذ الطلب (" + response.status + ").");
      error.status = response.status;
      throw error;
    }
    if (response.status === 204) return null;
    return response.json();
  }

  const mockAdapter = {
    async listSpaces(options) { return demoSpaces.filter(function (space) { return matches(space, options || {}); }).map(function (space) { return Object.assign({}, space); }); },
    async getSummary() { return { total: demoSpaces.length, members: demoSpaces.reduce(function (sum, space) { return sum + space.memberCount; }, 0), active: demoSpaces.filter(function (space) { return space.updatedAt >= "2025-06-17"; }).length }; },
    async createSpace(input) {
      const space = { id:"sp-" + Date.now().toString(36), name:input.name, type:input.type, description:input.description || "مساحة جديدة لتنظيم العمل ومشاركة التحديثات.", color:{team:"sage",project:"coral",personal:"lilac"}[input.type] || "sage", icon:input.name.trim().charAt(0), members:[{name:"ريم الحربي",initial:"ر",role:"المالكة",color:"#62836e"}], memberCount:1, activity:"أُنشئت للتو", favorite:false, updatedAt:new Date().toISOString() };
      demoSpaces.unshift(space);
      return Object.assign({}, space);
    },
    async updateSpace(id, changes) {
      const space = demoSpaces.find(function (item) { return item.id === id; });
      if (!space) throw new Error("لم نعثر على هذه المساحة.");
      Object.assign(space, changes);
      return Object.assign({}, space);
    },
    async listMembers(id) {
      const space = demoSpaces.find(function (item) { return item.id === id; });
      if (!space) throw new Error("لم نعثر على هذه المساحة.");
      return space.members.map(function (member) { return Object.assign({}, member); });
    }
  };

  const restAdapter = {
    async listSpaces(options) {
      const params = new URLSearchParams();
      if (options && options.query) params.set("q", options.query);
      if (options && options.category && options.category !== "all") params.set("type", options.category);
      const suffix = params.toString() ? "?" + params.toString() : "";
      return request("/spaces" + suffix);
    },
    async getSummary() { return request("/spaces/summary"); },
    async createSpace(input) { return request("/spaces", { method:"POST", body:JSON.stringify(input) }); },
    async updateSpace(id, changes) { return request("/spaces/" + encodeURIComponent(id), { method:"PATCH", body:JSON.stringify(changes) }); },
    async listMembers(id) { return request("/spaces/" + encodeURIComponent(id) + "/members"); }
  };

  global.SpacesAPI = Object.freeze({
    mode: API_BASE ? "rest" : "demo",
    listSpaces: function (options) { return (API_BASE ? restAdapter : mockAdapter).listSpaces(options || {}); },
    getSummary: function () { return (API_BASE ? restAdapter : mockAdapter).getSummary(); },
    createSpace: function (input) { return (API_BASE ? restAdapter : mockAdapter).createSpace(input); },
    updateSpace: function (id, changes) { return (API_BASE ? restAdapter : mockAdapter).updateSpace(id, changes); },
    listMembers: function (id) { return (API_BASE ? restAdapter : mockAdapter).listMembers(id); }
  });
})(window);

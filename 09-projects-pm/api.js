/* طبقة بيانات Projects PM. الافتراضي: محاكاة محلية فقط. لتفعيل REST عدّل API_BASE إلى عنوان خدمة مصرح بها. */
const API_BASE = ""; // مثال: "https://api.example.com/v1" — اتركه فارغًا للمحول التجريبي.

(() => {
  const demoProjects = [
    {id:"p-101",name:"منصة البيانات الموحدة",team:"منصة البيانات",lead:"سارة العتيبي",dueDate:"2026-12-18",progress:78,status:"on-track",symbol:"◈",tone:"teal",updated:"قبل ٢٥ دقيقة",detail:"مستودع البيانات والتحليلات"},
    {id:"p-102",name:"تجربة العميل الرقمية",team:"تجربة العميل",lead:"عمر الحربي",dueDate:"2026-12-12",progress:54,status:"at-risk",symbol:"✳",tone:"blue",updated:"قبل ساعة",detail:"توحيد رحلة العميل عبر القنوات"},
    {id:"p-103",name:"أتمتة دورة المشتريات",team:"العمليات الرقمية",lead:"نورة القحطاني",dueDate:"2026-12-26",progress:36,status:"on-track",symbol:"⤴",tone:"orange",updated:"قبل ٣ ساعات",detail:"تسريع الاعتماد وطلبات الشراء"},
    {id:"p-104",name:"تطبيق الموظف الداخلي",team:"المنتج والنمو",lead:"فيصل الدوسري",dueDate:"2026-12-08",progress:82,status:"delayed",symbol:"▣",tone:"violet",updated:"أمس",detail:"خدمات الموظفين في تطبيق موحد"},
    {id:"p-105",name:"مركز المعرفة المؤسسي",team:"تجربة العميل",lead:"ريم الشهري",dueDate:"2026-12-30",progress:21,status:"on-track",symbol:"✦",tone:"rose",updated:"أمس",detail:"بحث ومحتوى داخلي منظم"},
    {id:"p-106",name:"بوابة الموردين",team:"العمليات الرقمية",lead:"عبدالله منصور",dueDate:"2026-11-29",progress:100,status:"completed",symbol:"⌘",tone:"teal",updated:"٢٨ نوفمبر",detail:"خدمات التسجيل وإدارة المورد"}
  ];
  const demoTasks = [
    {id:"t-1",title:"مراجعة نموذج حوكمة البيانات",projectId:"p-101",dueDate:"2026-12-04",status:"in-progress",assignee:"سارة العتيبي"},
    {id:"t-2",title:"اعتماد تصميم الصفحة الرئيسية",projectId:"p-102",dueDate:"2026-12-05",status:"todo",assignee:"عمر الحربي"},
    {id:"t-3",title:"اختبار تكامل نظام المشتريات",projectId:"p-103",dueDate:"2026-12-07",status:"todo",assignee:"نورة القحطاني"}
  ];
  const demoDeadlines = [
    {id:"d-1",day:"٠٤",month:"ديسمبر",title:"مراجعة حوكمة البيانات",project:"منصة البيانات الموحدة",urgency:"قريبًا"},
    {id:"d-2",day:"٠٥",month:"ديسمبر",title:"اعتماد التصميم النهائي",project:"تجربة العميل الرقمية",urgency:"قريبًا"},
    {id:"d-3",day:"٠٨",month:"ديسمبر",title:"إطلاق تطبيق الموظف",project:"تطبيق الموظف الداخلي",urgency:"متأخر",late:true}
  ];
  const demoActivity = [
    {id:"a-1",initials:"سع",tone:"",name:"سارة العتيبي",verb:"حدّثت تقدم",project:"منصة البيانات الموحدة",time:"قبل ٢٥ دقيقة",detail:"رفعت التقدم إلى ٧٨٪"},
    {id:"a-2",initials:"عح",tone:"blue",name:"عمر الحربي",verb:"أضاف مهمة إلى",project:"تجربة العميل الرقمية",time:"قبل ساعة",detail:"مراجعة اختبار قابلية الاستخدام"},
    {id:"a-3",initials:"ند",tone:"orange",name:"نورة القحطاني",verb:"أغلقت مرحلة في",project:"أتمتة دورة المشتريات",time:"قبل ٣ ساعات",detail:"اعتماد مخطط العمليات"}
  ];
  const demoTeams = [
    {name:"منصة البيانات",count:3,progress:78,tone:""},
    {name:"تجربة العميل",count:2,progress:63,tone:"blue"},
    {name:"العمليات الرقمية",count:2,progress:54,tone:"orange"},
    {name:"المنتج والنمو",count:1,progress:82,tone:"violet"}
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  let projects = clone(demoProjects);
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const request = async (path, options = {}) => {
    const response = await fetch(`${API_BASE.replace(/\/$/, "")}${path}`, {
      ...options,
      headers: {"Content-Type":"application/json", ...(options.headers || {})}
    });
    if (!response.ok) {
      let message = `HTTP ${response.status}`;
      try { const body = await response.json(); message = body.message || message; } catch (_) {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  };
  const mock = {
    mode: "demo",
    async listProjects({query = "", status = "all"} = {}) {
      await pause(120);
      const q = query.trim().toLocaleLowerCase("ar");
      return clone(projects.filter(p => (status === "all" || p.status === status) && (!q || `${p.name} ${p.team} ${p.lead} ${p.detail}`.toLocaleLowerCase("ar").includes(q))));
    },
    async listTasks() { await pause(60); return clone(demoTasks); },
    async listDeadlines() { await pause(60); return clone(demoDeadlines); },
    async listActivity() { await pause(60); return clone(demoActivity); },
    async listTeams() { await pause(60); return clone(demoTeams); },
    async createProject(input) {
      await pause(100);
      const project = {id:`p-${Date.now()}`,name:input.name.trim(),team:input.team,lead:input.lead.trim(),dueDate:input.dueDate,progress:Number(input.progress || 0),status:"on-track",symbol:"✦",tone:"teal",updated:"الآن",detail:"مشروع جديد"};
      projects = [project, ...projects];
      return clone(project);
    },
    async updateProject(id, changes) {
      await pause(80);
      const index = projects.findIndex(p => p.id === id);
      if (index < 0) throw new Error("المشروع غير موجود");
      projects[index] = {...projects[index], ...changes};
      return clone(projects[index]);
    },
    async resetDemo() { projects = clone(demoProjects); }
  };
  const rest = {
    mode: "rest",
    listProjects({query = "", status = "all"} = {}) {
      const params = new URLSearchParams(); if(query) params.set("q", query); if(status !== "all") params.set("status", status);
      return request(`/projects${params.size ? `?${params}` : ""}`);
    },
    listTasks() { return request("/tasks"); },
    listDeadlines() { return request("/deadlines"); },
    listActivity() { return request("/activity"); },
    listTeams() { return request("/teams"); },
    createProject(input) { return request("/projects", {method:"POST",body:JSON.stringify(input)}); },
    updateProject(id, changes) { return request(`/projects/${encodeURIComponent(id)}`, {method:"PATCH",body:JSON.stringify(changes)}); },
    resetDemo() { return Promise.resolve(); }
  };
  window.ProjectsAPI = API_BASE ? rest : mock;
})();

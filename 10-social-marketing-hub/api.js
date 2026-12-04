/* طبقة البيانات الوحيدة للواجهة. تبقى API_BASE فارغة لتشغيل Mock محليًا. */
const API_BASE = ""; // لتفعيل REST: ضع عنوان الخدمة هنا، مثل https://api.example.test/v1

(() => {
  'use strict';
  const STORAGE_KEY = 'medad-demo-posts-v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const initialPosts = [
    {id:'p-101',text:'ثلاث عادات صغيرة تجعل بداية أسبوعك أخف وأكثر تركيزًا ✨',accountId:'ig-nawa',platform:'instagram',status:'scheduled',scheduledAt:'2024-11-13T18:30:00',createdAt:'2024-11-11T10:15:00',engagement:'—',tone:'green',icon:'✳'},
    {id:'p-102',text:'من خلف الكواليس: كيف تحوّل الفكرة إلى تجربة تستحق المشاركة؟',accountId:'li-nawa',platform:'linkedin',status:'scheduled',scheduledAt:'2024-11-14T12:00:00',createdAt:'2024-11-11T12:20:00',engagement:'—',tone:'blue',icon:'▧'},
    {id:'p-103',text:'دليل سريع: ٤ طرق لإعادة شحن طاقتك في منتصف يوم مزدحم',accountId:'ig-nawa',platform:'instagram',status:'draft',scheduledAt:null,createdAt:'2024-11-11T14:00:00',engagement:'—',tone:'coral',icon:'✎'},
    {id:'p-104',text:'شكرًا لكل من شاركنا رأيه في إطلاق مجموعة «بدايات» الجديدة',accountId:'x-nawa',platform:'x',status:'published',scheduledAt:'2024-11-10T17:00:00',createdAt:'2024-11-10T09:00:00',engagement:'١٢٨',tone:'coral',icon:'♡'},
    {id:'p-105',text:'مساحتنا الجديدة للأفكار الهادئة أصبحت جاهزة — أهلًا بكم!',accountId:'li-nawa',platform:'linkedin',status:'published',scheduledAt:'2024-11-09T11:30:00',createdAt:'2024-11-09T08:00:00',engagement:'٢٤٦',tone:'blue',icon:'▤'},
    {id:'p-106',text:'لحظات من استوديو نواة: تفاصيل صغيرة تصنع فرقًا كبيرًا',accountId:'ig-nawa',platform:'instagram',status:'scheduled',scheduledAt:'2024-11-15T18:00:00',createdAt:'2024-11-11T16:45:00',engagement:'—',tone:'green',icon:'✿'}
  ];
  const accounts = [
    {id:'ig-nawa',platform:'instagram',name:'نواة | مساحة إبداع',handle:'@nawa.studio',followers:'١٢٫٤ ألف',reach:'٢٨٫٦ ألف',engagement:'٤٫٨٪',status:'connected',icon:'◎',tone:'social-instagram'},
    {id:'li-nawa',platform:'linkedin',name:'نواة للاستوديو الإبداعي',handle:'Nawa Creative Studio',followers:'٨٫٢ ألف',reach:'١٤٫١ ألف',engagement:'٣٫٦٪',status:'connected',icon:'in',tone:'social-linkedin'},
    {id:'x-nawa',platform:'x',name:'نواة — أفكار يومية',handle:'@nawa_notes',followers:'٥٫٧ ألف',reach:'٩٫٣ ألف',engagement:'٢٫٩٪',status:'connected',icon:'𝕏',tone:'social-x'}
  ];
  const messages = [
    {id:'m-1',name:'سارة العتيبي',initials:'سع',platform:'instagram',handle:'@sara.creates',age:'١٢ د',preview:'هل ستكون الورشة متاحة للمبتدئين؟',unread:true,body:'مرحبًا! أعجبني إعلان الورشة القادمة. هل ستكون مناسبة للمبتدئين الذين لم يسبق لهم استخدام أدوات التصميم؟',reply:'أهلًا سارة، يسعدنا اهتمامك! نعم، الورشة مناسبة للمبتدئين وسنبدأ بالأساسيات خطوة بخطوة.'},
    {id:'m-2',name:'خالد منصور',initials:'خم',platform:'linkedin',handle:'LinkedIn',age:'٤٥ د',preview:'شكرًا على مشاركة هذا الدليل المفيد.',unread:true,body:'شكرًا على مشاركة هذا الدليل المفيد. هل يمكنكم اقتراح مصادر إضافية عن بناء الهوية للمشاريع الناشئة؟',reply:'شكرًا لاهتمامك يا خالد. جهزنا قائمة مصادر قصيرة وسنشاركها قريبًا.'},
    {id:'m-3',name:'نورة الحربي',initials:'نح',platform:'x',handle:'@noura_h',age:'٢ س',preview:'فكرة جميلة، متى نقدر نسجل؟',unread:true,body:'فكرة جميلة جدًا! متى نقدر نسجل في اللقاء التعريفي؟',reply:'التسجيل يفتح الأسبوع القادم، تابعينا لنشارك التفاصيل.'},
    {id:'m-4',name:'ريم إبراهيم',initials:'رإ',platform:'instagram',handle:'@reem.design',age:'أمس',preview:'وصلتني الحزمة، التغليف جميل جدًا!',unread:false,body:'وصلتني الحزمة، التغليف جميل جدًا! شكرًا لكم على هذه التفاصيل اللطيفة.',reply:'يسعدنا أنها أعجبتك يا ريم، شكرًا لمشاركتنا انطباعك.'}
  ];
  const analytics = {reach:'٤٨,٢٩٠',engagement:'٣,٦٤٢',followers:'+٢٨٦',rate:'٤٫٢٪',change:'+١٢٫٨٪',channels:[{platform:'instagram',label:'إنستغرام',value:'٢٨,٦٠٠',width:82},{platform:'linkedin',label:'لينكدإن',value:'١٤,١٠٠',width:57},{platform:'x',label:'إكس',value:'٩,٣٠٠',width:34}]};

  function readPosts() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed; }
    } catch (error) { /* التخزين غير متاح؛ نستخدم بيانات الجلسة */ }
    return clone(initialPosts);
  }
  let sessionPosts = readPosts();
  function savePosts(posts) {
    sessionPosts = clone(posts);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionPosts)); } catch (error) { /* الواجهة تستمر في الجلسة الحالية */ }
  }
  const mock = {
    async getDashboard() { return {stats:{reach:analytics.reach,engagement:analytics.engagement,followers:analytics.followers},posts:sessionPosts,accounts:clone(accounts),inbox:clone(messages)}; },
    async getPosts() { return clone(sessionPosts); },
    async createPost(payload) {
      const post = {id:`local-${Date.now()}`,text:String(payload.text).trim(),accountId:payload.accountId,platform:(accounts.find(a=>a.id===payload.accountId)||{}).platform||'instagram',status:payload.status==='scheduled'?'scheduled':'draft',scheduledAt:payload.status==='scheduled'?(payload.scheduledAt||null):null,createdAt:new Date().toISOString(),engagement:'—',tone:'green',icon:'✎'};
      savePosts([post,...sessionPosts]); return clone(post);
    },
    async getAccounts() { return clone(accounts); },
    async getInbox() { return clone(messages); },
    async getAnalytics() { return clone(analytics); }
  };
  async function request(path, options={}) {
    const response = await fetch(`${API_BASE.replace(/\/$/,'')}${path}`, {headers:{'Content-Type':'application/json',...(options.headers||{})},...options});
    if (!response.ok) { let body; try { body=await response.json(); } catch (_) {} throw new Error(body?.message || `تعذر إكمال الطلب (${response.status})`); }
    if (response.status===204) return null;
    return response.json();
  }
  const rest = {
    getDashboard:()=>request('/dashboard'),
    getPosts:()=>request('/posts'),
    createPost:payload=>request('/posts',{method:'POST',body:JSON.stringify(payload)}),
    getAccounts:()=>request('/accounts'),
    getInbox:()=>request('/inbox'),
    getAnalytics:()=>request('/analytics')
  };
  window.MedadAPI = Object.freeze({...((API_BASE && API_BASE.trim())?rest:mock),mode:(API_BASE && API_BASE.trim())?'rest':'mock'});
})();

/* طبقة البيانات الوحيدة للتطبيق. اترك API_BASE فارغًا لاستخدام المحاكي المحلي. */
const API_BASE = ""; // فعّل REST بتعيين عنوان الخدمة، مثل: "https://api.example.test/v1"
(function (root) {
  'use strict';
  const categories = [
    { id: 'design', name: 'تصميم وإلهام', color: '#d18b68' },
    { id: 'learn', name: 'تعلّم وتطوير', color: '#7d9e82' },
    { id: 'read', name: 'للقراءة لاحقًا', color: '#8292b0' },
    { id: 'tools', name: 'أدوات مفيدة', color: '#b29a61' }
  ];
  const initialLinks = [
    { id:'l1', title:'Awwwards — مواقع تلهمك', url:'https://www.awwwards.com', categoryId:'design', note:'مختارات يومية من تجارب الويب والهوية الرقمية.', favorite:true, addedAt:'2026-12-02T10:25:00Z', icon:'A', tone:'#f5eae4', ink:'#aa6648' },
    { id:'l2', title:'Figma Community', url:'https://www.figma.com/community', categoryId:'design', note:'ملفات ومكوّنات مفتوحة تساعد في استكشاف أفكار جديدة.', favorite:false, addedAt:'2026-12-01T15:10:00Z', icon:'F', tone:'#f0e9fa', ink:'#7956a5' },
    { id:'l3', title:'The Browser Company — Arc', url:'https://arc.net', categoryId:'read', note:'مقال طويل عن إعادة التفكير في تجربة التصفح.', favorite:false, addedAt:'2026-11-30T08:40:00Z', icon:'A', tone:'#e9edf7', ink:'#65789e' },
    { id:'l4', title:'MDN Web Docs', url:'https://developer.mozilla.org', categoryId:'learn', note:'مرجع واضح لواجهات الويب ومعايير HTML وCSS وJavaScript.', favorite:true, addedAt:'2026-11-28T12:00:00Z', icon:'M', tone:'#f3e9e7', ink:'#a25d52' },
    { id:'l5', title:'Readwise Reader', url:'https://readwise.io/read', categoryId:'tools', note:'أداة لتجميع المقالات والنشرات وقراءتها بهدوء.', favorite:false, addedAt:'2026-11-27T17:30:00Z', icon:'R', tone:'#e8f1ee', ink:'#4f8271' },
    { id:'l6', title:'Are.na — مساحة للأفكار', url:'https://www.are.na', categoryId:'design', note:'اجمع الصور والملاحظات والروابط في قنوات مترابطة.', favorite:true, addedAt:'2026-11-25T09:15:00Z', icon:'a', tone:'#f6eee5', ink:'#a47a51' },
    { id:'l7', title:'Nielsen Norman Group', url:'https://www.nngroup.com', categoryId:'learn', note:'أبحاث ومقالات عملية عن تجربة المستخدم وإمكانية الوصول.', favorite:false, addedAt:'2026-11-22T11:40:00Z', icon:'N', tone:'#e8edf2', ink:'#5d7892' },
    { id:'l8', title:'Swiss Style — أرشيف بصري', url:'https://www.swissted.com', categoryId:'read', note:'مرجع بصري للطباعة والملصقات ذات الشبكات الواضحة.', favorite:false, addedAt:'2026-11-20T13:05:00Z', icon:'S', tone:'#f5e7e6', ink:'#b7554c' },
    { id:'l9', title:'Tiny Helpers', url:'https://tiny-helpers.dev', categoryId:'tools', note:'أدوات صغيرة ومركزة للمصممين ومطوري الويب.', favorite:false, addedAt:'2026-11-18T07:55:00Z', icon:'✳', tone:'#f2f0df', ink:'#8d8447' }
  ];
  let localLinks = initialLinks.map(item => ({...item}));
  let localCategories = categories.map(item => ({...item}));

  async function request(path, options = {}) {
    const response = await fetch(`${API_BASE.replace(/\/$/, '')}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    if (!response.ok) {
      let message = `تعذر إكمال الطلب (${response.status})`;
      try { const body = await response.json(); if (body.message) message = body.message; } catch (_) {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  }
  const local = {
    async listLinks() { return localLinks.map(item => ({...item})); },
    async listCategories() { return localCategories.map(item => ({...item})); },
    async createLink(data) {
      const item = { id:`local-${Date.now()}`, title:data.title.trim(), url:data.url, categoryId:data.categoryId || '', note:(data.note || '').trim(), favorite:false, addedAt:new Date().toISOString(), icon:(new URL(data.url)).hostname.replace(/^www\./,'').slice(0,1).toUpperCase(), tone:'#eaf0e8', ink:'#557257' };
      localLinks.unshift(item); return {...item};
    },
    async toggleFavorite(id, favorite) {
      const item = localLinks.find(link => link.id === id); if (!item) throw new Error('لم نعثر على هذا الرابط.');
      item.favorite = typeof favorite === 'boolean' ? favorite : !item.favorite; return {...item};
    },
    async createCategory(name) {
      const clean = name.trim(); if (!clean) throw new Error('اكتب اسمًا للتصنيف.');
      if (localCategories.some(item => item.name.toLowerCase() === clean.toLowerCase())) throw new Error('هذا التصنيف موجود بالفعل.');
      const item = { id:`cat-${Date.now()}`, name:clean, color:'#7d9e82' }; localCategories.push(item); return {...item};
    }
  };
  const rest = {
    listLinks: () => request('/links'),
    listCategories: () => request('/categories'),
    createLink: data => request('/links', { method:'POST', body:JSON.stringify(data) }),
    toggleFavorite: (id, favorite) => request(`/links/${encodeURIComponent(id)}`, { method:'PATCH', body:JSON.stringify({ favorite }) }),
    createCategory: name => request('/categories', { method:'POST', body:JSON.stringify({ name }) })
  };
  root.BookmarkAPI = Object.freeze({ mode: API_BASE ? 'rest' : 'mock', ...(API_BASE ? rest : local) });
})(window);

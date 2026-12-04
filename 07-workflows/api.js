/* Data access only. Mock is active while API_BASE is empty. Never put secrets in browser code. */
(function (global) {
  'use strict';
  const API_BASE = ''; // Optional REST mode: set to your service URL, e.g. 'https://api.example.test/v1'
  const STORAGE_KEY = 'masar-workflows-demo-v1';
  const seed = [
    {id:'wf-101',name:'تهيئة عميل جديد',category:'المبيعات',owner:'سارة الخطيب',initials:'سخ',tone:'tone-peach',symbol:'✳',color:'violet',status:'active',runs:42,updatedAt:'2026-12-03T16:10:00+03:00',steps:5},
    {id:'wf-102',name:'اعتماد طلبات الإجازة',category:'الموارد البشرية',owner:'عمر ناصر',initials:'عن',tone:'tone-blue',symbol:'♧',color:'blue',status:'active',runs:28,updatedAt:'2026-12-03T14:25:00+03:00',steps:4},
    {id:'wf-103',name:'مراجعة المصروفات الشهرية',category:'المالية',owner:'ريم حمد',initials:'رح',tone:'tone-rose',symbol:'▤',color:'green',status:'paused',runs:19,updatedAt:'2026-12-02T11:45:00+03:00',steps:6},
    {id:'wf-104',name:'نشر محتوى القنوات',category:'التسويق',owner:'فهد علي',initials:'فع',tone:'tone-green',symbol:'◉',color:'orange',status:'active',runs:31,updatedAt:'2026-12-02T09:20:00+03:00',steps:3},
    {id:'wf-105',name:'طلب تجهيز جهاز جديد',category:'تقنية المعلومات',owner:'مها سالم',initials:'مس',tone:'tone-lilac',symbol:'⌘',color:'rose',status:'draft',runs:0,updatedAt:'2026-12-01T16:35:00+03:00',steps:2},
    {id:'wf-106',name:'متابعة طلبات الدعم الداخلي',category:'العمليات',owner:'سارة الخطيب',initials:'سخ',tone:'tone-peach',symbol:'↗',color:'blue',status:'active',runs:8,updatedAt:'2026-11-30T13:05:00+03:00',steps:4}
  ];
  const seedActivity = [
    {id:'ac-1',icon:'✓',text:'أكملت <b>تهيئة عميل جديد</b> عملية بنجاح.',time:'منذ ١٢ دقيقة'},
    {id:'ac-2',icon:'↗',text:'بدأت <b>سارة الخطيب</b> مسار تهيئة عميل جديد.',time:'منذ ٣٥ دقيقة'},
    {id:'ac-3',icon:'✎',text:'تم تحديث <b>اعتماد طلبات الإجازة</b>.',time:'منذ ساعتين'}
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  let memory = clone(seed);
  function readMock() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY)); if (Array.isArray(data)) { memory = data; return clone(data); } } catch (_) { /* file:// or storage disabled: use in-memory demo */ }
    return clone(memory);
  }
  function saveMock(items) { memory = clone(items); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (_) { /* in-memory fallback */ } }
  function mockCall(operation) {
    return new Promise(resolve => setTimeout(() => { const items = readMock(); resolve(operation(items)); }, 120));
  }
  async function request(path, options) {
    const response = await fetch(API_BASE.replace(/\/$/, '') + path, Object.assign({headers:{'Content-Type':'application/json'}}, options || {}));
    if (!response.ok) { let message = 'تعذر إتمام الطلب (' + response.status + ')'; try { const body = await response.json(); if (body.message) message = body.message; } catch (_) {} throw new Error(message); }
    if (response.status === 204) return null;
    return response.json();
  }
  const mock = {
    listWorkflows: () => mockCall(items => clone(items)),
    getWorkflow: id => mockCall(items => { const item = items.find(x => x.id === id); if (!item) throw new Error('المسار غير موجود'); return clone(item); }),
    createWorkflow: data => mockCall(items => { const item = Object.assign({id:'wf-' + Date.now(),owner:'ليان مراد',initials:'لم',tone:'tone-lilac',symbol:'✳',color:'violet',status:'draft',runs:0,updatedAt:new Date().toISOString(),steps:0}, data); items.unshift(item); saveMock(items); return clone(item); }),
    updateWorkflow: (id, patch) => mockCall(items => { const index = items.findIndex(x => x.id === id); if (index < 0) throw new Error('المسار غير موجود'); items[index] = Object.assign({}, items[index], patch, {updatedAt:new Date().toISOString()}); saveMock(items); return clone(items[index]); }),
    deleteWorkflow: id => mockCall(items => { const next = items.filter(x => x.id !== id); if (next.length === items.length) throw new Error('المسار غير موجود'); saveMock(next); return {id}; }),
    listActivity: () => mockCall(() => clone(seedActivity)),
    runWorkflow: id => mockCall(items => { const item = items.find(x => x.id === id); if (!item) throw new Error('المسار غير موجود'); return {workflowId:id,runId:'demo-run-' + Date.now(),status:'simulated',message:'تم تسجيل تشغيل تجريبي محلياً؛ لم تُنفّذ أي خطوات فعلية.'}; })
  };
  const rest = {
    listWorkflows: () => request('/workflows'),
    getWorkflow: id => request('/workflows/' + encodeURIComponent(id)),
    createWorkflow: data => request('/workflows', {method:'POST',body:JSON.stringify(data)}),
    updateWorkflow: (id, patch) => request('/workflows/' + encodeURIComponent(id), {method:'PATCH',body:JSON.stringify(patch)}),
    deleteWorkflow: id => request('/workflows/' + encodeURIComponent(id), {method:'DELETE'}),
    listActivity: () => request('/activity'),
    runWorkflow: id => request('/workflows/' + encodeURIComponent(id) + '/runs', {method:'POST',body:JSON.stringify({mode:'dry-run'})})
  };
  const adapter = API_BASE.trim() ? rest : mock;
  global.WorkflowsAPI = Object.freeze({mode:API_BASE.trim() ? 'rest' : 'mock',listWorkflows:adapter.listWorkflows,getWorkflow:adapter.getWorkflow,createWorkflow:adapter.createWorkflow,updateWorkflow:adapter.updateWorkflow,deleteWorkflow:adapter.deleteWorkflow,listActivity:adapter.listActivity,runWorkflow:adapter.runWorkflow});
})(window);

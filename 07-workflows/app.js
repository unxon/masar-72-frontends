(function () {
  'use strict';
  const api = window.WorkflowsAPI;
  const $ = selector => document.querySelector(selector);
  const listEl = $('#workflow-list'), emptyEl = $('#empty-state'), errorEl = $('#error-state');
  const state = {items:[],filter:'all',query:'',sort:'recent',limit:5};
  const labels = {active:'نشطة',draft:'مسودة',paused:'متوقفة'};
  const escapeHTML = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function render() {
    let items = state.items.filter(item => (state.filter === 'all' || item.status === state.filter) && (item.name + ' ' + item.category + ' ' + item.owner).toLocaleLowerCase('ar').includes(state.query.toLocaleLowerCase('ar')));
    if (state.sort === 'name') items.sort((a,b) => a.name.localeCompare(b.name,'ar'));
    else if (state.sort === 'runs') items.sort((a,b) => b.runs-a.runs);
    else items.sort((a,b) => new Date(b.updatedAt)-new Date(a.updatedAt));
    const visible = items.slice(0,state.limit);
    listEl.innerHTML = visible.map(item => `<article class="workflow-row" data-id="${escapeHTML(item.id)}"><span class="flow-symbol symbol-${escapeHTML(item.color)}" aria-hidden="true">${escapeHTML(item.symbol)}</span><div class="flow-main"><div class="flow-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</div><div class="flow-category">${escapeHTML(item.category)} · ${escapeHTML(item.steps)} خطوات</div></div><div class="flow-owner"><span class="tiny-avatar ${escapeHTML(item.tone)}">${escapeHTML(item.initials)}</span>${escapeHTML(item.owner)}</div><div class="flow-runs"><span class="run-number">${Number(item.runs).toLocaleString('ar')}</span> تشغيل</div><div class="status-cell"><span class="status-badge status-${escapeHTML(item.status)}">${labels[item.status] || 'غير معروف'}</span></div><button class="row-action" data-action="menu" aria-label="خيارات ${escapeHTML(item.name)}" title="خيارات المسار">···</button></article>`).join('');
    listEl.hidden = visible.length === 0; emptyEl.hidden = visible.length !== 0; errorEl.hidden = true;
    $('#showing-count').textContent = `عرض ${visible.length.toLocaleString('ar')} من ${items.length.toLocaleString('ar')} مسارات`;
    $('#load-more').hidden = visible.length >= items.length;
    $('#stat-total').textContent = state.items.length.toLocaleString('ar');
    $('#stat-active').textContent = state.items.filter(x=>x.status==='active').length.toLocaleString('ar');
    $('#nav-count').textContent = state.items.length.toLocaleString('ar');
    $('#filter-count-all').textContent = state.items.length.toLocaleString('ar');
  }
  function toast(message, kind='success') {
    const region = $('#toast-region'), node = document.createElement('div'); node.className = 'toast ' + kind; node.textContent = message; region.appendChild(node); setTimeout(()=>node.remove(),3600);
  }
  async function load() {
    listEl.setAttribute('aria-busy','true'); errorEl.hidden=true;
    try { state.items = await api.listWorkflows(); render(); }
    catch (error) { listEl.hidden=true; emptyEl.hidden=true; errorEl.hidden=false; $('#showing-count').textContent=''; console.error('Workflow list error',error); }
    finally { listEl.setAttribute('aria-busy','false'); }
  }
  document.querySelectorAll('.filter-btn').forEach(button => button.addEventListener('click', () => {
    state.filter=button.dataset.filter; state.limit=5;
    document.querySelectorAll('.filter-btn').forEach(b=>{const selected=b===button;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}); render();
  }));
  $('#search').addEventListener('input', event => {state.query=event.target.value.trim();state.limit=5;render();});
  $('#sort').addEventListener('change', event => {state.sort=event.target.value;render();});
  $('#view-all').addEventListener('click',()=>{state.filter='all';state.limit=state.items.length;document.querySelectorAll('.filter-btn').forEach(b=>{let selected=b.dataset.filter==='all';b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});render();});
  $('#load-more').addEventListener('click',()=>{state.limit+=5;render();});
  $('#clear-filters').addEventListener('click',()=>{$('#search').value='';state.query='';state.filter='all';state.limit=5;document.querySelectorAll('.filter-btn').forEach(b=>{let selected=b.dataset.filter==='all';b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});render();});
  $('#retry-load').addEventListener('click',load);
  const dialog=$('#workflow-dialog'), form=$('#workflow-form');
  $('#new-workflow').addEventListener('click',()=>{form.reset();dialog.showModal();setTimeout(()=>$('#workflow-name').focus(),0);});
  function closeDialog(){dialog.close();}
  $('.close-dialog').addEventListener('click',closeDialog);$('#cancel-dialog').addEventListener('click',closeDialog);
  dialog.addEventListener('click',event=>{if(event.target===dialog)closeDialog();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();const submit=form.querySelector('[type="submit"]');if(!form.reportValidity())return;
    submit.disabled=true;
    try {const item=await api.createWorkflow({name:$('#workflow-name').value.trim(),category:$('#workflow-category').value,steps:0});state.items.unshift(item);state.filter='all';state.query='';state.limit=5;$('#search').value='';document.querySelectorAll('.filter-btn').forEach(b=>{let selected=b.dataset.filter==='all';b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});closeDialog();render();toast('أُنشئت المسودة محلياً. يمكنك إضافة خطواتها لاحقاً.');}
    catch(error){toast('تعذر إنشاء المسار: '+error.message,'warning');}finally{submit.disabled=false;}
  });
  listEl.addEventListener('click',async event=>{
    const button=event.target.closest('[data-action="menu"]');if(!button)return;
    const row=button.closest('[data-id]'),item=state.items.find(x=>x.id===row.dataset.id);if(!item)return;
    const action=window.prompt(`خيارات «${item.name}»\nاكتب: تشغيل، ${item.status==='active'?'إيقاف':'تفعيل'}، حذف`,'تشغيل');if(!action)return;
    const choice=action.trim();
    try {
      if(choice==='تشغيل') {const result=await api.runWorkflow(item.id);toast(result.message || 'تم تسجيل تشغيل تجريبي.');}
      else if(choice==='إيقاف'&&item.status==='active'||choice==='تفعيل'&&item.status!=='active') {const next=await api.updateWorkflow(item.id,{status:item.status==='active'?'paused':'active'});Object.assign(item,next);render();toast(`تم تحديث حالة «${item.name}» محلياً.`);}
      else if(choice==='حذف') {if(window.confirm(`حذف مسار «${item.name}» من بيانات العرض المحلية؟`)){await api.deleteWorkflow(item.id);state.items=state.items.filter(x=>x.id!==item.id);render();toast('حُذف المسار من بيانات العرض المحلية.');}}
      else toast('لم يُنفّذ أي إجراء. اختر أحد الخيارات الظاهرة.','warning');
    } catch(error){toast('تعذر إتمام الإجراء: '+error.message,'warning');}
  });
  $('#all-activity').addEventListener('click',()=>toast('هذا السجل المعروض ملخص تجريبي محلي.','warning'));
  api.listActivity().then(items=>{$('#activity-list').innerHTML=items.map(item=>`<li class="activity-item"><span class="activity-icon" aria-hidden="true">${escapeHTML(item.icon)}</span><div class="activity-copy">${item.text}<span class="activity-time">${escapeHTML(item.time)}</span></div></li>`).join('');}).catch(()=>{$('#activity-list').innerHTML='<li class="activity-copy">تعذر تحميل النشاط التجريبي.</li>';});
  load();
})();

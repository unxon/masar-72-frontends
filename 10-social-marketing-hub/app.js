(() => {
  'use strict';
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const api = window.MedadAPI;
  const names = {overview:'نظرة عامة',content:'المحتوى والنشر',inbox:'صندوق الوارد',analytics:'التحليلات',accounts:'الحسابات'};
  const platformInfo = {
    instagram:{label:'إنستغرام',symbol:'◎',className:'social-instagram'},
    linkedin:{label:'لينكدإن',symbol:'in',className:'social-linkedin'},
    x:{label:'إكس',symbol:'𝕏',className:'social-x'},
    tiktok:{label:'تيك توك',symbol:'♪',className:'social-tiktok'}
  };
  let posts=[], accounts=[], inbox=[], analytics=null, activeFilter='all', selectedMessage=null;
  const escapeHTML = value => String(value??'').replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function showToast(message, type='success') {
    const toast=document.createElement('div'); toast.className=`toast ${type==='error'?'error':''}`; toast.textContent=message;
    $('#toast-region').append(toast); window.setTimeout(()=>toast.remove(),3600);
  }
  function showNotice(title, copy) { $('#notice-title').textContent=title; $('#notice-copy').textContent=copy; $('#notice-dialog').showModal(); }
  function platformIcon(platform, extra='') { const info=platformInfo[platform]||platformInfo.instagram; return `<span class="social-icon ${info.className} ${extra}" aria-label="${escapeHTML(info.label)}">${info.symbol}</span>`; }
  function getAccountName(id) { return accounts.find(account=>account.id===id)?.name || platformInfo[posts.find(post=>post.accountId===id)?.platform]?.label || 'قناة التواصل'; }
  function statusText(status) { return ({scheduled:'مجدول',draft:'مسودة',published:'منشور'})[status]||'مسودة'; }
  function formatDate(value) {
    if (!value) return 'لم يحدد موعد';
    const date=new Date(value); if (Number.isNaN(date.getTime())) return 'موعد تجريبي';
    try { return new Intl.DateTimeFormat('ar',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(date); } catch (_) { return date.toLocaleString(); }
  }
  function timeOnly(value) { if (!value) return 'مسودة'; const d=new Date(value); if(Number.isNaN(d.getTime())) return 'موعد تجريبي'; return new Intl.DateTimeFormat('ar',{hour:'numeric',minute:'2-digit'}).format(d); }
  function renderChannels() {
    $('#channel-list').innerHTML=accounts.map(account=>`<div class="channel-row">${platformIcon(account.platform)}<div class="channel-copy"><strong>${escapeHTML(platformInfo[account.platform]?.label||account.platform)}</strong><small>${escapeHTML(account.handle)}</small></div><span class="online-status" aria-label="متصل تجريبيًا"></span></div>`).join('');
  }
  function renderUpcoming() {
    const upcoming=posts.filter(post=>post.status==='scheduled').sort((a,b)=>new Date(a.scheduledAt||0)-new Date(b.scheduledAt||0)).slice(0,3);
    const host=$('#upcoming-list');
    if(!upcoming.length){host.innerHTML='<div class="search-empty">لا توجد منشورات قادمة — أنشئي منشورًا لتخطيط الأسبوع.</div>';return;}
    host.innerHTML=upcoming.map(post=>`<div class="upcoming-item"><span class="post-thumb thumb-${escapeHTML(post.tone||'green')}">${escapeHTML(post.icon||'✎')}</span><div class="post-summary"><strong>${escapeHTML(post.text)}</strong><small>${escapeHTML(platformInfo[post.platform]?.label||'قناة اجتماعية')} · ${escapeHTML(getAccountName(post.accountId))}</small></div><span class="post-time">${escapeHTML(timeOnly(post.scheduledAt))}</span></div>`).join('');
  }
  function renderPosts() {
    const query=$('#post-search').value.trim().toLocaleLowerCase('ar');
    const visible=posts.filter(post=>(activeFilter==='all'||post.status===activeFilter)&&(!query||post.text.toLocaleLowerCase('ar').includes(query)||getAccountName(post.accountId).toLocaleLowerCase('ar').includes(query)));
    $('#all-count').textContent=String(posts.length);
    const host=$('#posts-list');
    if(!visible.length){host.innerHTML=`<div class="search-empty">${query?'لم نعثر على منشورات تطابق بحثك. جرّبي كلمات أخرى.':'لا توجد منشورات في هذا التصنيف بعد.'}</div>`;return;}
    host.innerHTML=visible.map(post=>`<article class="post-table-row"><div class="table-post"><span class="post-thumb thumb-${escapeHTML(post.tone||'green')}">${escapeHTML(post.icon||'✎')}</span><div><strong>${escapeHTML(post.text)}</strong><small>${post.status==='draft'?'آخر تعديل تجريبي':`معرّف محلي · ${escapeHTML(post.id)}`}</small></div></div><span class="table-channel">${platformIcon(post.platform)}${escapeHTML(platformInfo[post.platform]?.label||'قناة')}</span><span class="table-date">${escapeHTML(post.status==='draft'?'—':formatDate(post.scheduledAt))}</span><span class="status-pill status-${escapeHTML(post.status)}">${statusText(post.status)}</span><span class="table-engagement">${escapeHTML(post.engagement||'—')}</span><button class="row-menu" data-post-id="${escapeHTML(post.id)}" aria-label="خيارات المنشور" title="خيارات المنشور">•••</button></article>`).join('');
  }
  function renderAnalytics() {
    if(!analytics)return;
    const metrics=[['الوصول',analytics.reach,analytics.change],['التفاعل',analytics.engagement,'↑ ٨٫٤٪'],['متابعون جدد',analytics.followers,'↑ ٥٫٢٪'],['معدل التفاعل',analytics.rate,'↑ ٠٫٦ نقطة']];
    $('#analytics-kpis').innerHTML=metrics.map(([label,value,change])=>`<article class="analytics-kpi"><span>${label}</span><strong>${escapeHTML(value)}</strong><small>${escapeHTML(change)} عن الأسبوع الماضي</small></article>`).join('');
    $('#channel-breakdown').innerHTML=analytics.channels.map(channel=>`<div class="breakdown-row"><div class="breakdown-label">${platformIcon(channel.platform)}<span>${escapeHTML(channel.label)}</span><span>${escapeHTML(channel.value)}</span></div><div class="breakdown-track"><i style="width:${Math.max(0,Math.min(100,Number(channel.width)||0))}%"></i></div></div>`).join('');
  }
  function renderAccounts() {
    $('#accounts-grid').innerHTML=accounts.map(account=>`<article class="account-card"><div class="account-card-head">${platformIcon(account.platform)}<div><strong>${escapeHTML(account.name)}</strong><small>${escapeHTML(account.handle)}</small></div><span class="account-status">متصل تجريبيًا</span></div><div class="account-stats"><div><strong>${escapeHTML(account.followers)}</strong><small>متابعون</small></div><div><strong>${escapeHTML(account.reach)}</strong><small>وصول أسبوعي</small></div><div><strong>${escapeHTML(account.engagement)}</strong><small>معدل التفاعل</small></div></div><div class="account-card-foot"><span>آخر تحديث: اليوم، ٩:١٥ ص</span><button type="button" data-account-details="${escapeHTML(account.id)}">تفاصيل تجريبية</button></div></article>`).join('');
    $('#post-account').innerHTML=accounts.map(account=>`<option value="${escapeHTML(account.id)}">${escapeHTML(platformInfo[account.platform]?.label||account.platform)} — ${escapeHTML(account.handle)}</option>`).join('');
  }
  function renderInbox() {
    $('#message-list').innerHTML=inbox.map(message=>`<button class="message-row ${message.unread?'unread':''} ${selectedMessage===message.id?'selected':''}" data-message-id="${escapeHTML(message.id)}"><span class="message-avatar">${escapeHTML(message.initials)}</span><span class="message-meta"><span class="message-name">${escapeHTML(message.name)} ${platformIcon(message.platform)} ${message.unread?'<i class="message-unread-dot" aria-label="غير مقروء"></i>':''}</span><span class="message-preview">${escapeHTML(message.preview)}</span></span><span class="message-age">${escapeHTML(message.age)}</span></button>`).join('');
    if(selectedMessage) renderMessageDetail(selectedMessage);
  }
  function renderMessageDetail(id) {
    const message=inbox.find(item=>item.id===id); if(!message)return;
    $('#message-detail').innerHTML=`<div class="message-detail-head"><span class="message-avatar">${escapeHTML(message.initials)}</span><div><strong>${escapeHTML(message.name)}</strong><small>${escapeHTML(message.handle)} · ${escapeHTML(platformInfo[message.platform]?.label||'اجتماعي')}</small></div></div><div class="message-thread"><div class="bubble">${escapeHTML(message.body)}</div><div class="bubble outgoing">${escapeHTML(message.reply)}</div></div><form class="reply-box" id="reply-form"><input id="reply-input" type="text" aria-label="اكتب ردًا تجريبيًا" placeholder="اكتب ردًا تجريبيًا..." maxlength="200"><button type="submit">إضافة رد</button></form><p class="reply-note">محاكاة محلية: لن يُرسل الرد إلى أي شبكة.</p>`;
    const entry=inbox.find(item=>item.id===id); if(entry)entry.unread=false;
    $('#reply-form').addEventListener('submit',event=>{event.preventDefault();const input=$('#reply-input');const text=input.value.trim();if(!text){input.focus();showToast('اكتبي نصًا قبل إضافة الرد التجريبي.','error');return;}const bubble=document.createElement('div');bubble.className='bubble outgoing';bubble.textContent=text;$('.message-thread').append(bubble);input.value='';showToast('أُضيف الرد إلى المعاينة فقط؛ لم يتم إرساله.');});
  }
  function setView(view) {
    if(!names[view])return;
    $$('.view-section').forEach(section=>{const active=section.dataset.panel===view;section.classList.toggle('active',active);section.setAttribute('aria-hidden',String(!active));});
    $$('.nav-item[data-view]').forEach(button=>{const active=button.dataset.view===view;button.classList.toggle('active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
    $('#page-label').textContent=names[view];
    if(location.hash!==`#${view}`)history.replaceState(null,'',`#${view}`);
    closeMobileNav(); window.scrollTo({top:0,behavior:'smooth'});
    if(view==='content')$('#post-search').focus({preventScroll:true});
  }
  function openCompose() {
    $('#post-text').value='';$('#char-count').textContent='٠ / ٥٠٠';$('#post-status').value='draft';$('#post-date').value='';
    $('#compose-dialog').showModal();$('#post-text').focus();
  }
  function closeMobileNav() { $('#sidebar').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');const overlay=$('.mobile-overlay');if(overlay)overlay.classList.remove('visible'); }
  function openMobileNav() { $('#sidebar').classList.add('open');$('#menu-toggle').setAttribute('aria-expanded','true');let overlay=$('.mobile-overlay');if(!overlay){overlay=document.createElement('button');overlay.className='mobile-overlay';overlay.type='button';overlay.setAttribute('aria-label','إغلاق قائمة التنقل');overlay.addEventListener('click',closeMobileNav);document.body.append(overlay);}requestAnimationFrame(()=>overlay.classList.add('visible')); }
  function bindEvents() {
    $$('.nav-item[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
    $$('[data-go]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.go)));
    $('#create-post').addEventListener('click',openCompose);$('#create-post-content').addEventListener('click',openCompose);
    $('#menu-toggle').addEventListener('click',()=>$('#sidebar').classList.contains('open')?closeMobileNav():openMobileNav());
    $('#post-search').addEventListener('input',renderPosts);
    $$('.filter-tab').forEach(button=>button.addEventListener('click',()=>{$$('.filter-tab').forEach(tab=>{const isActive=tab===button;tab.classList.toggle('active',isActive);tab.setAttribute('aria-selected',String(isActive));});activeFilter=button.dataset.filter;renderPosts();}));
    $('#posts-list').addEventListener('click',event=>{const button=event.target.closest('[data-post-id]');if(!button)return;const post=posts.find(item=>item.id===button.dataset.postId);if(post)showNotice('إجراءات المنشور',`«${post.text}» — في النسخة التجريبية يمكنك مراجعة الحالة والموعد من القائمة. لا يوجد نشر أو إرسال فعلي.`);});
    $('#accounts-grid').addEventListener('click',event=>{const button=event.target.closest('[data-account-details]');if(!button)return;const account=accounts.find(item=>item.id===button.dataset.accountDetails);if(account)showNotice(account.name,`الحساب ${account.handle} وحالته متصل تجريبيًا. هذه المعلومات معروضة للشرح فقط ولا يوجد ربط حقيقي.`);});
    $('#message-list').addEventListener('click',event=>{const button=event.target.closest('[data-message-id]');if(!button)return;selectedMessage=button.dataset.messageId;renderInbox();});
    $('#post-text').addEventListener('input',event=>{$('#char-count').textContent=`${new Intl.NumberFormat('ar').format(event.target.value.length)} / ٥٠٠`;});
    $('#post-status').addEventListener('change',event=>{const input=$('#post-date');input.required=event.target.value==='scheduled';if(input.required&&!input.value){const now=new Date(Date.now()+3600000);now.setMinutes(Math.ceil(now.getMinutes()/15)*15,0,0);input.value=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,16);}});
    $('#compose-form').addEventListener('submit',async event=>{event.preventDefault();const text=$('#post-text').value.trim();if(text.length<3){showToast('أضيفي نصًا قصيرًا على الأقل قبل الحفظ.','error');$('#post-text').focus();return;}const status=$('#post-status').value;const scheduledAt=$('#post-date').value;if(status==='scheduled'&&!scheduledAt){showToast('اختاري موعدًا تجريبيًا للجدولة.','error');$('#post-date').focus();return;}try{const post=await api.createPost({text,accountId:$('#post-account').value,status,scheduledAt:scheduledAt||null});posts=[post,...posts.filter(item=>item.id!==post.id)];$('#compose-dialog').close();renderPosts();renderUpcoming();$('#draft-count').textContent=String(posts.filter(item=>item.status==='draft').length);showToast(status==='scheduled'?'حُفظ الموعد التجريبي محليًا — لم يُنشر شيء.':'حُفظت المسودة محليًا في هذا المتصفح.');}catch(error){showToast(`تعذر حفظ المنشور: ${error.message}`,'error');}});
    $('#connect-account').addEventListener('click',()=>showNotice('إضافة حساب','ربط الحسابات غير مفعّل في هذه النسخة. لا تسجّلي الدخول أو تدخلي بيانات اعتماد؛ لا توجد أي خدمة خارجية متصلة.'));
    $('#help-button').addEventListener('click',()=>showNotice('مركز المساعدة','هذه لوحة عرض مستقلة ببيانات تجريبية. جرّبي التنقل من القائمة، البحث والتصفية، وإنشاء مسودة محلية. لا يتم النشر أو إرسال الرسائل فعليًا.'));
    $('#notifications-button').addEventListener('click',()=>showNotice('الإشعارات','لا توجد إشعارات خدمية حقيقية. لديك ٣ رسائل تجريبية غير مقروءة في صندوق الوارد.'));
    $('#date-button').addEventListener('click',()=>showNotice('الفترة الحالية','المؤشرات المعروضة توضيحية لفترة ٧ أيام، ولا تقرأ بيانات حسابات حقيقية.'));
    $$('.close-dialog').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
    $$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();}));
    window.addEventListener('keydown',event=>{if(event.key==='Escape')closeMobileNav();if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setView('content');$('#post-search').focus();}});
    window.addEventListener('hashchange',()=>{const view=location.hash.slice(1);if(names[view])setView(view);});
  }
  async function init() {
    bindEvents();
    try {
      const [dashboard, postData, accountData, inboxData, analyticsData]=await Promise.all([api.getDashboard(),api.getPosts(),api.getAccounts(),api.getInbox(),api.getAnalytics()]);
      posts=Array.isArray(postData)?postData:(dashboard.posts||[]);accounts=Array.isArray(accountData)?accountData:(dashboard.accounts||[]);inbox=Array.isArray(inboxData)?inboxData:(dashboard.inbox||[]);analytics=analyticsData;
      renderChannels();renderUpcoming();renderPosts();renderAccounts();renderInbox();renderAnalytics();$('#draft-count').textContent=String(posts.filter(post=>post.status==='draft').length);
      if(api.mode==='mock')document.body.dataset.dataMode='mock';
      const initial=location.hash.slice(1);if(names[initial])setView(initial);
    } catch(error) { showToast(`تعذر تحميل البيانات: ${error.message} — تحققي من الاتصال أو إعداد API_BASE.`,'error');$('#upcoming-list').innerHTML='<div class="search-empty">تعذر تحميل المنشورات. أعدي المحاولة بعد التحقق من إعداد الواجهة.</div>'; }
  }
  document.addEventListener('DOMContentLoaded',init);
})();

(function () {
  'use strict';
  const API = window.FileOrganizerAPI;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const state = { files: [], folders: [], activities: [], mode: 'home', folder: null, type: 'all', query: '', sort: 'updatedAt', asc: false, view: 'list', visible: 6, selectedId: null, dialogAction: 'create', currentFile: null };
  const dialog = $('#actionDialog');
  const form = $('#actionForm');
  const nameInput = $('#folderName');

  function toast(message, error = false) {
    const node = document.createElement('div'); node.className = `toast${error ? ' error' : ''}`; node.textContent = message; $('#toastRegion').append(node);
    window.setTimeout(() => { node.style.opacity = '0'; node.style.transform = 'translateY(5px)'; window.setTimeout(() => node.remove(), 220); }, 3200);
  }
  function showError(error) { toast(error?.message || 'حدث خطأ غير متوقع. حاول مرة أخرى.', true); }
  function getFolderCount() { return state.folders.length + 6; }
  function renderFolders() {
    const cards = state.folders.slice(0, 4);
    $('#folderCards').innerHTML = cards.map((folder, index) => `<button class="folder-card" data-open-folder="${esc(folder.name)}" aria-label="فتح مجلد ${esc(folder.name)}"><span class="folder-card-top"><span class="folder-art ${esc(folder.color || 'green-tint')}">▰</span><span class="folder-menu" aria-hidden="true">···</span></span><h3>${esc(folder.name)}</h3><p>${Number(folder.items) || 0} ملفًا</p><span class="folder-card-meta"><small>${esc(folder.updated || 'أُضيف للتو')}</small><span class="folder-avatars" aria-hidden="true"><i>س</i><i>ر</i>${index < 2 ? '<i>ف</i>' : ''}</span></span></button>`).join('');
    $('#metricFolders').textContent = getFolderCount();
  }
  function currentRows() {
    let files = [...state.files];
    if (state.mode === 'starred') files = files.filter((file) => file.starred);
    if (state.mode === 'recent') files = files.slice(0, 6);
    if (state.folder) files = files.filter((file) => file.folder === state.folder);
    if (state.type !== 'all') files = files.filter((file) => file.type === state.type);
    const query = state.query.trim().toLocaleLowerCase();
    if (query) files = files.filter((file) => `${file.name} ${file.folder}`.toLocaleLowerCase().includes(query));
    const key = state.sort;
    files.sort((a, b) => {
      let result = key === 'name' ? a.name.localeCompare(b.name, 'ar') : (Number(b[key] || 0) - Number(a[key] || 0));
      return state.asc ? -result : result;
    });
    return files;
  }
  function renderRows() {
    const rows = currentRows();
    const shown = rows.slice(0, state.visible);
    const table = $('.file-table');
    table.classList.toggle('grid-view', state.view === 'grid');
    $('#fileRows').innerHTML = shown.map((file) => `<tr data-file-id="${esc(file.id)}"><td><div class="file-name-cell"><span class="file-type-icon type-${esc(file.color || 'doc')}">${esc(file.ext || '')}</span><span><span class="file-primary">${esc(file.name)}${file.starred ? ' <span aria-label="ملف مميز" title="مميز" style="color:#d2ae60">★</span>' : ''}</span><span class="file-secondary">${esc(file.owner || 'سارة العتيبي')}</span></span></div></td><td>${esc(file.modified)}</td><td>${esc(file.size)}</td><td><span class="file-location"><i class="location-dot"></i>${esc(file.folder)}</span></td><td><details class="row-menu-wrap"><summary class="row-menu" aria-label="إجراءات ${esc(file.name)}">···</summary><div class="row-menu-pop"><button data-action="details" data-id="${esc(file.id)}">عرض التفاصيل</button><button data-action="rename" data-id="${esc(file.id)}">إعادة تسمية</button><button data-action="move" data-id="${esc(file.id)}">نقل إلى مجلد</button><button class="danger-action" data-action="delete" data-id="${esc(file.id)}">حذف من العرض</button></div></details></td></tr>`).join('');
    $('#emptyState').hidden = rows.length > 0;
    table.hidden = rows.length === 0;
    const label = state.folder ? `ملفات مجلد ${state.folder}` : state.mode === 'starred' ? 'ملفاتك المميزة' : state.mode === 'recent' ? 'آخر الملفات التي عملت عليها' : state.query || state.type !== 'all' ? 'نتائج البحث والتصفية' : 'كل ما عملت عليه مؤخرًا';
    $('#fileCountLabel').textContent = label;
    $('#resultsSummary').textContent = rows.length ? `يعرض ${shown.length} من ${rows.length} ملفًا` : 'لا توجد نتائج';
    $('#loadMore').hidden = rows.length <= state.visible;
    $('#loadMore').textContent = 'عرض المزيد ↓';
    $('#breadcrumbs').innerHTML = `<span>مساحتي</span><span class="crumb-sep">/</span><b>${esc(state.folder || ({ starred: 'المميزة', recent: 'الأخيرة', all: 'كل الملفات' }[state.mode] || 'نظرة عامة'))}</b>`;
    $$('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.nav === state.mode));
  }
  function renderActivities() {
    $('#activityList').innerHTML = state.activities.slice(0, 4).map((item) => {
      const icon = item.kind === 'edit' ? '✎' : item.kind === 'share' ? '↗' : '↑';
      return `<article class="activity-item"><span class="activity-icon ${esc(item.kind)}">${icon}</span><div class="activity-copy"><p><b>${esc(item.person)}</b> ${esc(item.action)} <b>${esc(item.target)}</b>${item.ext ? ` <span style="color:#9ba39a">.${esc(item.ext.toLowerCase())}</span>` : ''}</p><small>${esc(item.time)}</small></div></article>`;
    }).join('');
  }
  async function reloadDashboard() {
    try {
      const data = await API.getDashboard();
      state.files = data.files || [];
      state.folders = data.folders || [];
      state.activities = data.activities || [];
      $('#metricFiles').textContent = data.summary?.fileCount ?? state.files.length;
      renderFolders(); renderActivities(); renderRows();
    } catch (error) { showError(error); }
  }
  function setMode(mode) {
    state.mode = mode; state.folder = null; state.type = 'all'; state.query = ''; state.visible = 6;
    $('#typeFilter').value = 'all'; $('#searchInput').value = ''; renderRows();
  }
  function openAction(action, file) {
    state.dialogAction = action; state.currentFile = file || null;
    const title = $('#dialogTitle'); const label = $('.field-label', form); const hint = $('.field-hint', form); const submit = $('#submitAction');
    nameInput.required = action !== 'move';
    nameInput.hidden = action === 'move';
    const oldSelect = $('#targetFolder', form); if (oldSelect) oldSelect.remove();
    if (action === 'create') {
      title.textContent = 'إضافة مجلد'; label.textContent = 'اسم المجلد'; hint.textContent = 'سيُضاف المجلد إلى مساحة العرض التجريبية فقط.'; submit.textContent = 'إنشاء المجلد'; nameInput.placeholder = 'مثال: ملفات العميل'; nameInput.value = '';
    } else if (action === 'rename') {
      title.textContent = 'إعادة تسمية الملف'; label.textContent = 'الاسم الجديد'; hint.textContent = 'سيظهر التغيير ضمن بيانات العرض المحلية فقط.'; submit.textContent = 'حفظ الاسم'; nameInput.placeholder = 'اكتب اسمًا واضحًا'; nameInput.value = file.name;
    } else if (action === 'move') {
      title.textContent = 'نقل إلى مجلد'; label.textContent = 'اختر وجهة'; hint.textContent = 'النقل محاكاة محلية ولا يغيّر أي ملفات على جهازك.'; submit.textContent = 'نقل الملف';
      const select = document.createElement('select'); select.className = 'text-input'; select.id = 'targetFolder'; select.required = true;
      select.innerHTML = state.folders.map((folder) => `<option value="${esc(folder.name)}" ${folder.name === file.folder ? 'selected' : ''}>${esc(folder.name)}</option>`).join('');
      label.after(select);
    }
    dialog.showModal();
    if (action !== 'move') nameInput.focus();
  }
  function openDetails(file) {
    state.selectedId = file.id;
    $('#detailsTitle').textContent = file.name;
    $('#detailsContent').innerHTML = `<div class="detail-line"><span>النوع</span><b>${esc(file.ext)}</b></div><div class="detail-line"><span>الحجم</span><b>${esc(file.size)}</b></div><div class="detail-line"><span>المجلد</span><b>${esc(file.folder)}</b></div><div class="detail-line"><span>آخر تعديل</span><b>${esc(file.modified)}</b></div><div class="detail-line"><span>آخر من عمل عليه</span><b>${esc(file.owner)}</b></div><p style="font-size:9px;color:#99a097;margin:12px 0 0">هذه بيانات توضيحية محفوظة في الذاكرة أثناء الجلسة.</p>`;
    $('#detailsDialog').showModal();
  }

  $('#searchInput').addEventListener('input', (event) => { state.query = event.target.value; state.folder = null; state.visible = 6; renderRows(); });
  $('#typeFilter').addEventListener('change', (event) => { state.type = event.target.value; state.visible = 6; renderRows(); });
  document.addEventListener('click', async (event) => {
    const nav = event.target.closest('[data-nav]');
    if (nav) { setMode(nav.dataset.nav); return; }
    const folderNav = event.target.closest('[data-folder]');
    if (folderNav) { state.folder = folderNav.dataset.folder; state.mode = 'all'; state.visible = 6; renderRows(); return; }
    const folderCard = event.target.closest('[data-open-folder]');
    if (folderCard) { state.folder = folderCard.dataset.openFolder; state.mode = 'all'; state.visible = 6; renderRows(); document.querySelector('.files-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const action = event.target.closest('[data-action]');
    if (action) {
      const file = state.files.find((item) => item.id === action.dataset.id); if (!file) return;
      if (action.dataset.action === 'details') openDetails(file);
      else if (action.dataset.action === 'rename' || action.dataset.action === 'move') openAction(action.dataset.action, file);
      else if (action.dataset.action === 'delete') {
        if (window.confirm(`إزالة «${file.name}» من قائمة العرض التجريبية؟`)) {
          try { await API.deleteFile(file.id); state.files = state.files.filter((item) => item.id !== file.id); renderRows(); toast('تمت إزالة الملف من العرض المحلي.'); } catch (error) { showError(error); }
        }
      }
    }
  });
  $('#sidebarAddFolder').addEventListener('click', () => openAction('create'));
  $('#seeAllFolders').addEventListener('click', () => toast(`مساحتك تضم ${getFolderCount()} مجلدًا؛ المعروض هنا هو الأحدث.`));
  $('#uploadButton').addEventListener('click', () => $('#fileInput').click());
  $('#fileInput').addEventListener('change', (event) => {
    const count = event.target.files?.length || 0;
    if (count) toast(`تم اختيار ${count} ملف${count > 1 ? 'ات' : ''} للعرض فقط؛ لا يتم رفعها أو قراءتها.`);
    event.target.value = '';
  });
  $('#loadMore').addEventListener('click', () => { state.visible += 6; renderRows(); });
  $('#clearFilters').addEventListener('click', () => { state.query = ''; state.type = 'all'; state.folder = null; state.mode = 'all'; state.visible = 6; $('#searchInput').value = ''; $('#typeFilter').value = 'all'; renderRows(); });
  $$('.view-button').forEach((button) => button.addEventListener('click', () => { state.view = button.dataset.view; $$('.view-button').forEach((item) => item.classList.toggle('selected', item === button)); toast(state.view === 'grid' ? 'تم تفعيل عرض الشبكة.' : 'تم تفعيل عرض القائمة.'); }));
  $('.sort-button').addEventListener('click', () => { state.sort = 'name'; state.asc = !state.asc; $('.sort-button span').textContent = state.asc ? '↑' : '↓'; renderRows(); });
  $('#actionForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      if (state.dialogAction === 'create') { await API.createFolder({ name: nameInput.value }); toast('أُضيف المجلد إلى قائمة العرض.'); await reloadDashboard(); }
      else if (state.dialogAction === 'rename') { const updated = await API.renameFile(state.currentFile.id, nameInput.value); state.files = state.files.map((file) => file.id === updated.id ? updated : file); renderRows(); toast('تم تحديث الاسم محليًا.'); }
      else if (state.dialogAction === 'move') { const updated = await API.moveFile(state.currentFile.id, $('#targetFolder').value); state.files = state.files.map((file) => file.id === updated.id ? updated : file); renderRows(); toast('تم نقل الملف في بيانات العرض.'); }
      dialog.close();
    } catch (error) { showError(error); }
  });
  $$('[data-close]').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()));
  $('#detailRename').addEventListener('click', () => { const file = state.files.find((item) => item.id === state.selectedId); $('#detailsDialog').close(); if (file) openAction('rename', file); });
  $('#organizeButton').addEventListener('click', () => { state.type = 'all'; state.mode = 'all'; state.folder = null; state.query = ''; $('#typeFilter').value = 'all'; $('#searchInput').value = ''; state.visible = 12; renderRows(); document.querySelector('.files-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); toast('عُرضت الملفات التجريبية لترتيبها يدويًا.'); });
  $('#storageInfo').addEventListener('click', () => toast('المساحة والأرقام المعروضة توضيحية وليست قياسًا لجهازك.'));
  $('#notifications').addEventListener('click', () => toast('لا توجد إشعارات فعلية؛ النشاط المعروض بيانات تجريبية.'));
  $('#activityMore').addEventListener('click', () => toast('سجل النشاط محلي وتجريبي.'));
  $('#allActivity').addEventListener('click', () => toast('لا توجد خدمة نشاط متصلة في هذا النموذج.'));
  $('#userMenu').addEventListener('click', () => toast('هذه مساحة شخصية تجريبية.'));
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#searchInput').focus(); }
    if (event.key === 'Escape') $$('.row-menu-wrap[open]').forEach((menu) => { menu.open = false; });
  });
  document.addEventListener('click', (event) => { if (!event.target.closest('.row-menu-wrap')) $$('.row-menu-wrap[open]').forEach((menu) => { menu.open = false; }); });

  if (API.mode === 'mock') toast('وضع العرض التجريبي — لا اتصال بملفات الجهاز أو بخدمة خارجية.');
  reloadDashboard();
})();

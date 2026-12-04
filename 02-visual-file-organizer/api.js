/* واجهة البيانات التجريبية. لتفعيل REST فقط غيّر API_BASE إلى عنوان خادمك. */
(function (global) {
  'use strict';

  const API_BASE = ''; // مثال: 'https://api.example.com/v1' — قيمة فارغة تعني Mock محلي.
  const DEMO_DELAY = 120;

  const state = {
    folders: [
      { id: 'f-projects', name: 'المشاريع', color: 'green-tint', items: 18, updated: 'منذ ١٢ دقيقة', parentId: null },
      { id: 'f-noor', name: 'هوية نَوْر', color: 'purple-tint', items: 24, updated: 'منذ ساعة', parentId: 'f-projects' },
      { id: 'f-impact', name: 'تقرير الأثر', color: 'amber-tint', items: 12, updated: 'أمس', parentId: 'f-projects' },
      { id: 'f-design', name: 'التصميم', color: 'rose-tint', items: 31, updated: 'أمس', parentId: null },
      { id: 'f-docs', name: 'المستندات', color: 'green-tint', items: 27, updated: 'منذ يومين', parentId: null },
      { id: 'f-archive', name: 'الأرشيف', color: 'amber-tint', items: 16, updated: '١٨ سبتمبر', parentId: null }
    ],
    files: [
      { id: 'd1', name: 'ملخص المشروع — الربع الثالث.pdf', type: 'document', ext: 'PDF', size: '2.4 MB', modified: 'اليوم، ١١:٤٢ ص', folder: 'المشاريع', updatedAt: 6, color: 'pdf', starred: true, owner: 'سارة العتيبي' },
      { id: 'd2', name: 'لوحة الألوان — نَوْر.fig', type: 'design', ext: 'FIG', size: '18.6 MB', modified: 'اليوم، ١٠:١٨ ص', folder: 'هوية نَوْر', updatedAt: 5, color: 'fig', starred: true, owner: 'سارة العتيبي' },
      { id: 'd3', name: 'صورة الحملة الرئيسية.png', type: 'image', ext: 'PNG', size: '4.1 MB', modified: 'أمس، ٤:٣٠ م', folder: 'التصميم', updatedAt: 4, color: 'img', starred: false, owner: 'ريم الحربي' },
      { id: 'd4', name: 'ميزانية المحتوى 2024.xlsx', type: 'spreadsheet', ext: 'XLS', size: '860 KB', modified: 'أمس، ١:١٥ م', folder: 'المستندات', updatedAt: 3, color: 'xls', starred: false, owner: 'سارة العتيبي' },
      { id: 'd5', name: 'ملاحظات اجتماع الفريق.docx', type: 'document', ext: 'DOC', size: '320 KB', modified: '٢٢ سبتمبر، ٩:٠٥ ص', folder: 'المشاريع', updatedAt: 2, color: 'doc', starred: false, owner: 'فيصل ناصر' },
      { id: 'd6', name: 'مخطط إطلاق نَوْر.pdf', type: 'document', ext: 'PDF', size: '1.2 MB', modified: '٢١ سبتمبر، ٣:٤٨ م', folder: 'هوية نَوْر', updatedAt: 1, color: 'pdf', starred: false, owner: 'سارة العتيبي' },
      { id: 'd7', name: 'ملف تعريف العلامة التجارية.pptx', type: 'document', ext: 'PPT', size: '7.8 MB', modified: '٢٠ سبتمبر، ١٢:٣٠ م', folder: 'التصميم', updatedAt: 0, color: 'ppt', starred: true, owner: 'ريم الحربي' },
      { id: 'd8', name: 'لقطات مرجعية للحملة.jpg', type: 'image', ext: 'JPG', size: '3.2 MB', modified: '١٩ سبتمبر، ٢:١٠ م', folder: 'الأرشيف', updatedAt: -1, color: 'img', starred: false, owner: 'فيصل ناصر' },
      { id: 'd9', name: 'قائمة مراجعة النشر.docx', type: 'document', ext: 'DOC', size: '210 KB', modified: '١٨ سبتمبر، ١٠:١٥ ص', folder: 'المشاريع', updatedAt: -2, color: 'doc', starred: false, owner: 'سارة العتيبي' },
      { id: 'd10', name: 'بيانات استطلاع العملاء.xlsx', type: 'spreadsheet', ext: 'XLS', size: '1.7 MB', modified: '١٧ سبتمبر، ٤:٢٠ م', folder: 'تقرير الأثر', updatedAt: -3, color: 'xls', starred: false, owner: 'ريم الحربي' },
      { id: 'd11', name: 'غلاف التقرير النهائي.png', type: 'image', ext: 'PNG', size: '2.9 MB', modified: '١٦ سبتمبر، ١٢:٠٠ م', folder: 'تقرير الأثر', updatedAt: -4, color: 'img', starred: false, owner: 'فيصل ناصر' },
      { id: 'd12', name: 'عرض نتائج الربع الثالث.pptx', type: 'document', ext: 'PPT', size: '5.6 MB', modified: '١٥ سبتمبر، ٩:٣٠ ص', folder: 'المستندات', updatedAt: -5, color: 'ppt', starred: false, owner: 'سارة العتيبي' }
    ],
    activities: [
      { id: 'a1', kind: 'upload', person: 'سارة', action: 'أضافت ملفًا جديدًا', target: 'ملخص المشروع — الربع الثالث', time: 'منذ ١٢ دقيقة', ext: 'PDF' },
      { id: 'a2', kind: 'edit', person: 'ريم', action: 'حدّثت ملف', target: 'صورة الحملة الرئيسية', time: 'منذ ساعة', ext: 'PNG' },
      { id: 'a3', kind: 'share', person: 'فيصل', action: 'رتّب مجلد', target: 'تقرير الأثر', time: 'أمس، ٤:٣٠ م', ext: '' }
    ]
  };

  const wait = (value) => new Promise((resolve) => setTimeout(() => resolve(value), DEMO_DELAY));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const mock = {
    async getDashboard() {
      return wait({ summary: { fileCount: 128, folderCount: 12, usedGb: 6.8, totalGb: 10, updatedThisWeek: 24 }, folders: clone(state.folders), files: clone(state.files), activities: clone(state.activities), demo: true });
    },
    async listFiles({ query = '', type = 'all', folder = null, starred = false, limit = 100 } = {}) {
      const q = query.trim().toLocaleLowerCase();
      let files = state.files.filter((f) => (!q || `${f.name} ${f.folder}`.toLocaleLowerCase().includes(q)) && (type === 'all' || f.type === type) && (!folder || f.folder === folder) && (!starred || f.starred));
      return wait(clone(files.slice(0, limit)));
    },
    async getFile(id) { const item = state.files.find((f) => f.id === id); if (!item) throw new Error('الملف غير موجود'); return wait(clone(item)); },
    async createFolder({ name, parentId = null }) {
      const clean = String(name || '').trim();
      if (!clean) throw new Error('اكتب اسمًا للمجلد');
      if (state.folders.some((f) => f.name === clean)) throw new Error('يوجد مجلد بهذا الاسم بالفعل');
      const folder = { id: `f-${Date.now()}`, name: clean, color: 'green-tint', items: 0, updated: 'الآن', parentId };
      state.folders.unshift(folder); return wait(clone(folder));
    },
    async renameFile(id, name) {
      const file = state.files.find((f) => f.id === id); if (!file) throw new Error('الملف غير موجود');
      const clean = String(name || '').trim(); if (!clean) throw new Error('اكتب اسمًا للملف');
      file.name = clean; file.modified = 'الآن'; return wait(clone(file));
    },
    async moveFile(id, folder) {
      const file = state.files.find((f) => f.id === id); if (!file) throw new Error('الملف غير موجود');
      file.folder = folder; file.modified = 'الآن'; return wait(clone(file));
    },
    async deleteFile(id) { const index = state.files.findIndex((f) => f.id === id); if (index < 0) throw new Error('الملف غير موجود'); const removed = state.files.splice(index, 1)[0]; return wait({ id: removed.id, deleted: true }); }
  };

  async function request(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
    if (!response.ok) { let message = `تعذر إكمال الطلب (${response.status})`; try { const body = await response.json(); message = body.message || message; } catch (_) {} throw new Error(message); }
    if (response.status === 204) return null;
    return response.json();
  }
  const rest = {
    getDashboard: () => request('/dashboard'),
    listFiles: ({ query = '', type = 'all', folder = null, starred = false, limit = 100 } = {}) => {
      const params = new URLSearchParams({ q: query, type, limit: String(limit) });
      if (folder) params.set('folder', folder); if (starred) params.set('starred', 'true');
      return request(`/files?${params}`);
    },
    getFile: (id) => request(`/files/${encodeURIComponent(id)}`),
    createFolder: (body) => request('/folders', { method: 'POST', body: JSON.stringify(body) }),
    renameFile: (id, name) => request(`/files/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
    moveFile: (id, folder) => request(`/files/${encodeURIComponent(id)}/move`, { method: 'POST', body: JSON.stringify({ folder }) }),
    deleteFile: (id) => request(`/files/${encodeURIComponent(id)}`, { method: 'DELETE' })
  };

  global.FileOrganizerAPI = Object.freeze({
    mode: API_BASE ? 'rest' : 'mock',
    getDashboard: (...args) => (API_BASE ? rest : mock).getDashboard(...args),
    listFiles: (...args) => (API_BASE ? rest : mock).listFiles(...args),
    getFile: (...args) => (API_BASE ? rest : mock).getFile(...args),
    createFolder: (...args) => (API_BASE ? rest : mock).createFolder(...args),
    renameFile: (...args) => (API_BASE ? rest : mock).renameFile(...args),
    moveFile: (...args) => (API_BASE ? rest : mock).moveFile(...args),
    deleteFile: (...args) => (API_BASE ? rest : mock).deleteFile(...args)
  });
})(window);

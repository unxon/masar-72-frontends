(function () {
  "use strict";
  const api = window.DataExtractorAPI;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const state = { view: "overview", jobs: [], fields: [], activity: [], overview: null, filter: "all", search: "" };
  const statusInfo = {
    running: { label: "قيد التشغيل", cls: "status-running" },
    ready: { label: "جاهزة", cls: "status-ready" },
    paused: { label: "متوقفة", cls: "status-paused" },
    error: { label: "تعذّر الاكتمال", cls: "status-error" }
  };
  const sourceTypes = { website: { icon: "⌘", label: "موقع ويب" }, catalog: { icon: "▦", label: "كتالوج" }, feed: { icon: "⇄", label: "تغذية" }, document: { icon: "▤", label: "مستند" } };
  let toastTimer;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function fieldsText(fields) { return Array.isArray(fields) ? fields.join("، ") : ""; }
  function filteredJobs() {
    const query = state.search.trim().toLocaleLowerCase("ar");
    return state.jobs.filter((job) => {
      const statusMatch = state.filter === "all" || job.status === state.filter;
      const queryMatch = !query || `${job.name} ${job.source} ${fieldsText(job.fields)}`.toLocaleLowerCase("ar").includes(query);
      return statusMatch && queryMatch;
    });
  }
  function jobRow(job, full = false) {
    const type = sourceTypes[job.type] || sourceTypes.website;
    const status = statusInfo[job.status] || statusInfo.ready;
    const fields = Array.isArray(job.fields) ? job.fields : [];
    const buttonText = job.status === "running" ? "إيقاف" : "تشغيل تجريبي";
    const action = job.status === "running" ? "pause" : "run";
    return `<article class="job-row" data-job-id="${escapeHtml(job.id)}">
      <div class="job-main"><span class="job-type-icon ${escapeHtml(job.type)}" aria-hidden="true">${type.icon}</span><div class="job-copy"><div class="job-name" title="${escapeHtml(job.name)}">${escapeHtml(job.name)}</div><div class="job-source" title="${escapeHtml(job.source)}">${escapeHtml(job.source)}</div></div></div>
      <div class="job-fields"><span class="field-count">${fields.length} حقول</span><span class="field-sample" title="${escapeHtml(fieldsText(fields))}">${escapeHtml(fieldsText(fields))}</span></div>
      <span class="job-state ${status.cls}"><i></i>${status.label}</span>
      <span class="job-updated">${escapeHtml(job.updatedAt || "—")}</span>
      <div class="row-menu"><button class="row-action" data-action="menu" aria-label="خيارات ${escapeHtml(job.name)}" aria-haspopup="true" title="خيارات المهمة">···</button><div class="row-menu-pop hidden"><button data-action="${action}">${buttonText}</button><button data-action="details">عرض التفاصيل</button></div></div>
      ${full ? `<span class="job-updated">${Number(job.records || 0).toLocaleString("ar-EG")} سجل</span>` : ""}
    </article>`;
  }
  function renderJobs() {
    const jobs = filteredJobs();
    const shortList = jobs.slice(0, 5);
    const compactTarget = $("#jobs-list");
    const fullTarget = $("#all-jobs-list");
    if (compactTarget) compactTarget.innerHTML = shortList.map((job) => jobRow(job)).join("");
    if (fullTarget) fullTarget.innerHTML = jobs.length ? jobs.map((job) => jobRow(job, true)).join("") : '<div class="empty-state"><div class="empty-art">⌕</div><h3>لا توجد مهام مطابقة</h3><p>جرّبي عبارة بحث مختلفة أو اختاري حالة أخرى.</p></div>';
    const empty = jobs.length === 0;
    $("#jobs-empty").classList.toggle("hidden", !empty);
    if (compactTarget) compactTarget.classList.toggle("hidden", empty);
    $("#results-count").textContent = `מוצגות ${Math.min(jobs.length, 5).toLocaleString("ar-EG")} من ${state.jobs.length.toLocaleString("ar-EG")} مهام`;
    $("#jobs-heading-count").textContent = String(Math.min(jobs.length, 5)).toLocaleString("ar-EG");
    $("#jobs-page-count").textContent = String(jobs.length).toLocaleString("ar-EG");
    $("#nav-job-count").textContent = String(state.jobs.length).toLocaleString("ar-EG");
  }
  function renderOverview() {
    const data = state.overview || {};
    $("#metric-active").textContent = Number(data.active || 0).toLocaleString("ar-EG");
    $("#metric-total").textContent = Number(data.total || 0).toLocaleString("ar-EG");
    $("#metric-records").textContent = Number(data.records || 0).toLocaleString("ar-EG");
    $("#metric-success").textContent = Number(data.success || 0).toLocaleString("ar-EG");
    $("#metric-fields").textContent = Number(data.fields || 0).toLocaleString("ar-EG");
    const palette = { website: "#4f8e70", catalog: "#a9c778", feed: "#dbb46c", document: "#8b7ab2" };
    const sources = data.sourceCounts || [];
    const total = sources.reduce((sum, item) => sum + item.count, 0);
    $("#source-total").textContent = total.toLocaleString("ar-EG");
    let cursor = 0;
    const parts = sources.map((item) => {
      const start = cursor; cursor += total ? item.count / total * 100 : 0;
      return `${palette[item.type] || "#8b9c92"} ${start}% ${cursor}%`;
    });
    $("#source-donut").style.background = `conic-gradient(${parts.join(", ") || "#e8eee9 0 100%"})`;
    $("#source-legend").innerHTML = sources.map((item) => `<div class="legend-item"><i style="background:${palette[item.type] || "#8b9c92"}"></i>${escapeHtml(item.label)}<b>${item.count.toLocaleString("ar-EG")}</b></div>`).join("");
  }
  function renderFields() {
    $("#fields-table").innerHTML = state.fields.map((field) => `<tr><td>${escapeHtml(field.name)}</td><td><span class="field-key">${escapeHtml(field.key)}</span></td><td><span class="type-badge">${escapeHtml(field.type)}</span></td><td class="field-jobs">${Number(field.jobs || 1).toLocaleString("ar-EG")} مهام</td><td><span class="job-state status-ready"><i></i>منظّم</span></td></tr>`).join("");
  }
  function renderActivity() {
    const markup = state.activity.map((item) => {
      const symbol = item.kind === "run" ? "↗" : item.kind === "simulated" ? "!" : item.kind === "paused" ? "Ⅱ" : "✓";
      return `<div class="activity-item"><span class="activity-symbol ${item.kind === "simulated" ? "simulated" : ""}">${symbol}</span><div class="activity-text"><strong>${escapeHtml(item.title)}</strong> · ${escapeHtml(item.jobName)}<small>${escapeHtml(item.detail)}</small></div><time class="activity-time">${escapeHtml(item.time)}</time></div>`;
    }).join("");
    $("#activity-preview-list").innerHTML = markup.slice(0, 3) || '<p class="page-intro">لا توجد تغييرات بعد.</p>';
    $("#activity-full-list").innerHTML = markup || '<p class="page-intro">لا توجد تغييرات بعد.</p>';
  }
  function render() { renderOverview(); renderJobs(); renderFields(); renderActivity(); }
  function setView(view) {
    state.view = view;
    const labels = { overview: "نظرة عامة", jobs: "مهام الاستخراج", fields: "مكتبة الحقول", activity: "سجل التشغيل" };
    $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
    $("#breadcrumb-current").textContent = labels[view] || labels.overview;
    $("#overview-panel").classList.toggle("hidden", view !== "overview");
    $("#jobs-page").classList.toggle("hidden", view !== "jobs");
    $("#fields-page").classList.toggle("hidden", view !== "fields");
    $("#activity-page").classList.toggle("hidden", view !== "activity");
    $("#heading-overview").classList.toggle("hidden", view !== "overview");
    $("#heading-other").classList.toggle("hidden", view === "overview");
    $("#other-title").textContent = labels[view] || labels.overview;
    const subtitles = { jobs: "إدارة مجموعات الجمع التجريبية وحقولها.", fields: "قاموس حقول منظم لبيانات العرض في مساحة العمل.", activity: "متابعة أحداث المحاكاة المحلية وتغييرات المهام." };
    $("#other-subtitle").textContent = subtitles[view] || "إدارة مساحة العمل التجريبية.";
    if (view === "jobs") renderJobs();
    window.location.hash = view === "overview" ? "overview" : view;
  }
  function showToast(message) {
    const node = $("#toast"); node.textContent = message; node.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove("show"), 2800);
  }
  function syncFilters() {
    $$(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip.dataset.filter === state.filter));
    $$("#job-search, #job-search-full").forEach((input) => { if (input.value !== state.search) input.value = state.search; });
  }
  function openModal() {
    $("#job-modal").classList.remove("hidden"); $("#form-error").classList.add("hidden");
    $("#job-form").reset(); setTimeout(() => $("#job-name").focus(), 20);
  }
  function closeModal() { $("#job-modal").classList.add("hidden"); $("#new-job-button").focus(); }
  function handleJobAction(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const row = button.closest("[data-job-id]");
    const job = state.jobs.find((item) => item.id === row?.dataset.jobId);
    if (button.dataset.action === "menu") {
      const menu = button.nextElementSibling;
      $$(".row-menu-pop").forEach((node) => { if (node !== menu) node.classList.add("hidden"); });
      menu.classList.toggle("hidden"); return;
    }
    if (!job) return;
    button.closest(".row-menu-pop")?.classList.add("hidden");
    if (button.dataset.action === "details") {
      showToast(`${job.name} · ${job.fields.length} حقول · ${job.records.toLocaleString("ar-EG")} سجل تجريبي`); return;
    }
    const work = button.dataset.action === "pause" ? api.updateJob(job.id, { status: "paused", progress: 0 }) : button.dataset.action === "run" ? api.runJob(job.id) : Promise.resolve(null);
    work.then((updated) => {
      if (!updated) return;
      const idx = state.jobs.findIndex((item) => item.id === updated.id); if (idx >= 0) state.jobs[idx] = updated;
      return Promise.all([api.getOverview(), api.listActivity()]);
    }).then((data) => { if (!data) return; [state.overview, state.activity] = data; render(); showToast("تم تحديث الحالة في المحاكاة المحلية فقط."); }).catch((error) => showToast(error.message || "تعذّر تحديث المهمة."));
  }
  function bindEvents() {
    $$(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    $$('[data-view-link]').forEach((button) => button.addEventListener("click", () => setView(button.dataset.viewLink)));
    $("#new-job-button").addEventListener("click", openModal);
    $("#new-job-button-alt").addEventListener("click", openModal);
    $("#modal-close").addEventListener("click", closeModal);
    $("#cancel-modal").addEventListener("click", closeModal);
    $("#job-modal").addEventListener("click", (event) => { if (event.target === $("#job-modal")) closeModal(); });
    $("#notice-close").addEventListener("click", () => $(".notice-bar").remove());
    $("#help-button").addEventListener("click", () => showToast("بيانات هذا العرض مولّدة محليًا؛ الروابط توضيحية ولا يتم فتحها."));
    $("#clear-search").addEventListener("click", () => { state.search = ""; state.filter = "all"; syncFilters(); renderJobs(); });
    $$(".filter-chip").forEach((button) => button.addEventListener("click", () => { state.filter = button.dataset.filter; syncFilters(); renderJobs(); }));
    [$("#job-search"), $("#job-search-full")].forEach((input) => input.addEventListener("input", () => { state.search = input.value; syncFilters(); renderJobs(); }));
    $("#jobs-list").addEventListener("click", handleJobAction);
    $("#all-jobs-list").addEventListener("click", handleJobAction);
    $("#export-button").addEventListener("click", () => {
      const csv = ["الاسم,المصدر,الحالة,عدد الحقول,السجلات", ...filteredJobs().map((job) => [job.name, job.source, statusInfo[job.status]?.label || job.status, job.fields.length, job.records].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))].join("\n");
      const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })); link.download = "مرصد-المهام-التجريبية.csv"; link.click(); URL.revokeObjectURL(link.href); showToast("تم تصدير بيانات العرض الحالية إلى CSV.");
    });
    $("#job-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const input = { name: String(form.get("name") || "").trim(), source: String(form.get("source") || "").trim(), type: form.get("type"), frequency: form.get("frequency"), fields: String(form.get("fields") || "").split(/[،,]/).map((item) => item.trim()).filter(Boolean) };
      if (!input.name || !input.source) { $("#form-error").textContent = "يرجى إدخال اسم المهمة ومصدرها التوضيحي."; $("#form-error").classList.remove("hidden"); return; }
      const save = $("#save-job"); save.disabled = true; save.textContent = "جارٍ الحفظ…";
      try {
        const created = await api.createJob(input);
        if (!state.jobs.some((job) => job.id === created.id)) state.jobs.unshift(created);
        [state.overview, state.activity, state.fields] = await Promise.all([api.getOverview(), api.listActivity(), api.listFields()]);
        render(); closeModal(); setView("jobs"); showToast("أُضيفت المهمة إلى العرض التجريبي المحلي.");
      } catch (error) { $("#form-error").textContent = error.message || "تعذّر حفظ المهمة."; $("#form-error").classList.remove("hidden"); }
      finally { save.disabled = false; save.innerHTML = 'حفظ المهمة <span>←</span>'; }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !$("#job-modal").classList.contains("hidden")) closeModal();
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); const input = state.view === "jobs" ? $("#job-search-full") : $("#job-search"); if (state.view === "overview" || state.view === "jobs") input.focus(); }
      if (event.key === "Escape") $$(".row-menu-pop").forEach((menu) => menu.classList.add("hidden"));
    });
    const initial = location.hash.replace("#", "");
    if (["overview", "jobs", "fields", "activity"].includes(initial)) setView(initial);
  }
  async function init() {
    bindEvents();
    try {
      [state.overview, state.jobs, state.fields, state.activity] = await Promise.all([api.getOverview(), api.listJobs(), api.listFields(), api.listActivity()]);
      render();
    } catch (error) {
      $("#jobs-list").innerHTML = `<div class="empty-state"><div class="empty-art">!</div><h3>تعذّر تحميل بيانات العرض</h3><p>${escapeHtml(error.message || "حدث خطأ غير متوقع")}</p><button class="text-button" id="retry-load">إعادة المحاولة</button></div>`;
      $("#retry-load")?.addEventListener("click", init);
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();

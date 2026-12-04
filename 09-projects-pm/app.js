(() => {
  "use strict";
  const api = window.ProjectsAPI;
  const $ = selector => document.querySelector(selector);
  const projectList = $("#projectList");
  const statusNames = {"on-track":"حسب الخطة","at-risk":"معرّض للتأخير","delayed":"متأخر","completed":"مكتمل"};
  const projectDate = value => {
    if (!value) return "بدون موعد";
    const d = new Date(`${value}T12:00:00`);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat("ar-SA", {day:"numeric",month:"short"}).format(d);
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const toArabic = value => new Intl.NumberFormat("ar-SA", {maximumFractionDigits:0}).format(value);
  let projectsCache = [];
  let requestTimer;

  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2800);
  }
  function updateMetrics(projects) {
    $("#navProjectCount").textContent = toArabic(projects.filter(p => p.status !== "completed").length);
    $("#metricTotal").textContent = toArabic(projects.length);
    $("#metricOnTrack").textContent = toArabic(projects.filter(p => p.status === "on-track").length);
    $("#metricAttention").textContent = toArabic(projects.filter(p => p.status === "at-risk" || p.status === "delayed").length);
    $("#metricTasks").textContent = toArabic(23);
    const avg = projects.length ? Math.round(projects.reduce((sum,p) => sum + Number(p.progress || 0),0) / projects.length) : 0;
    $("#overallProgressBar").style.width = `${avg}%`;
    $("#visibleProjectCount").textContent = toArabic(projects.length);
  }
  function renderProjects(projects) {
    projectsCache = projects;
    $("#errorState").hidden = true;
    const empty = $("#emptyState");
    empty.hidden = projects.length !== 0;
    projectList.hidden = projects.length === 0;
    if (!projects.length) { projectList.innerHTML = ""; return; }
    projectList.innerHTML = projects.map((p,index) => {
      const pct = Math.max(0,Math.min(100,Number(p.progress)||0));
      return `<article class="project-row" style="animation-delay:${Math.min(index*35,160)}ms">
        <div class="project-info"><span class="project-symbol symbol-${esc(p.tone||"teal")}" aria-hidden="true">${esc(p.symbol||"◈")}</span><div class="project-info-text"><strong title="${esc(p.name)}">${esc(p.name)}</strong><small>${esc(p.lead)} · ${esc(p.detail || p.team)}</small></div></div>
        ${statusPill(p.status)}
        <div class="row-progress" aria-label="التقدم ${toArabic(pct)} بالمئة"><span class="progress-label"><span>التقدم</span><b>${toArabic(pct)}٪</b></span><span class="progress-track"><i style="width:${pct}%"></i></span></div>
        <span class="row-date">${projectDate(p.dueDate)}</span>
        <button class="row-menu" type="button" data-cycle="${esc(p.id)}" aria-label="تغيير حالة ${esc(p.name)}">•••</button>
      </article>`;
    }).join("");
  }
  async function loadProjects() {
    const query = $("#searchInput").value;
    const status = $("#statusFilter").value;
    projectList.setAttribute("aria-busy","true");
    try {
      const [data, allData] = await Promise.all([api.listProjects({query,status}), api.listProjects({})]);
      const filtered = Array.isArray(data) ? data : (data.items || []);
      const all = Array.isArray(allData) ? allData : (allData.items || []);
      renderProjects(filtered); updateMetrics(all);
    } catch (error) {
      projectList.innerHTML = ""; projectList.hidden = true;
      $("#emptyState").hidden = true; $("#errorState").hidden = false;
      $("#errorMessage").textContent = error.message || "تعذر الوصول إلى مصدر البيانات.";
    } finally { projectList.removeAttribute("aria-busy"); }
  }
  function statusPill(status) {
    return `<span class="status-pill status-${esc(status)}">${esc(statusNames[status]||"حسب الخطة")}</span>`;
  }
  async function loadDeadlines() {
    try {
      const items = await api.listDeadlines();
      $("#deadlineList").innerHTML = items.map(d => `<div class="deadline-item"><span class="date-block"><b>${esc(d.day)}</b><small>${esc(d.month)}</small></span><div class="deadline-info"><strong>${esc(d.title)}</strong><small>${esc(d.project)}</small></div><span class="deadline-tag ${d.late?"":"normal"}">${esc(d.urgency)}</span></div>`).join("");
    } catch (_) { $("#deadlineList").innerHTML = '<p class="section-kicker">تعذر تحميل المواعيد التجريبية.</p>'; }
  }
  async function loadActivity() {
    try {
      const items = await api.listActivity();
      $("#activityList").innerHTML = items.map(a => `<div class="activity-item"><span class="activity-avatar ${esc(a.tone||"")}">${esc(a.initials)}</span><div class="activity-copy"><strong>${esc(a.name)}</strong> ${esc(a.verb)} <strong>${esc(a.project)}</strong><small>${esc(a.detail)} · ${esc(a.time)}</small></div><i class="activity-dot" aria-hidden="true"></i></div>`).join("");
    } catch (_) { $("#activityList").innerHTML = '<p class="section-kicker">لا توجد تحديثات متاحة حاليًا.</p>'; }
  }
  async function loadTeams() {
    try {
      const teams = await api.listTeams();
      $("#teamRows").innerHTML = teams.map(t => `<div class="team-row"><span class="team-name"><i class="team-color ${esc(t.tone||"")}"></i>${esc(t.name)}</span><span class="team-progress"><i class="${esc(t.tone||"")}" style="width:${Math.max(0,Math.min(100,Number(t.progress)||0))}%"></i></span><span class="team-project-count">${toArabic(t.count)} مشاريع</span></div>`).join("");
    } catch (_) { $("#teamRows").innerHTML = '<p class="section-kicker">تعذر تحميل الفرق.</p>'; }
  }
  const dialog = $("#projectDialog");
  function openDialog() {
    $("#formFeedback").hidden = true;
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open","");
    setTimeout(() => dialog.querySelector('[name="name"]').focus(), 40);
  }
  function closeDialog() { if (dialog.close) dialog.close(); else dialog.removeAttribute("open"); }
  $("#addProjectBtn").addEventListener("click", openDialog);
  $("#closeDialog").addEventListener("click", closeDialog);
  $("#cancelDialog").addEventListener("click", closeDialog);
  dialog.addEventListener("click", event => { if (event.target === dialog) closeDialog(); });
  $("#projectForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const input = Object.fromEntries(new FormData(form).entries());
    try {
      await api.createProject(input); form.reset(); closeDialog();
      $("#searchInput").value = ""; $("#statusFilter").value = "all";
      await loadProjects(); showToast("أُضيف المشروع إلى العرض التجريبي.");
    } catch (error) {
      const feedback = $("#formFeedback"); feedback.textContent = error.message || "تعذر إضافة المشروع."; feedback.hidden = false;
    }
  });
  $("#searchInput").addEventListener("input", () => { clearTimeout(requestTimer); requestTimer = setTimeout(loadProjects, 180); });
  $("#statusFilter").addEventListener("change", loadProjects);
  $("#clearFilters").addEventListener("click", () => { $("#searchInput").value = ""; $("#statusFilter").value = "all"; loadProjects(); });
  $("#retryBtn").addEventListener("click", loadProjects);
  projectList.addEventListener("click", async event => {
    const button = event.target.closest("[data-cycle]"); if (!button) return;
    const current = projectsCache.find(p => p.id === button.dataset.cycle); if (!current) return;
    const sequence = ["on-track","at-risk","delayed","completed"];
    const next = sequence[(sequence.indexOf(current.status)+1) % sequence.length];
    try { await api.updateProject(current.id,{status:next}); await loadProjects(); showToast(`تم تحديث الحالة إلى «${statusNames[next]}».`); }
    catch (error) { showToast(error.message || "تعذر تحديث الحالة."); }
  });
  $("#viewAllProjects").addEventListener("click", () => { $("#statusFilter").value="all"; $("#searchInput").value=""; loadProjects(); $("#projects").scrollIntoView({behavior:"smooth",block:"start"}); });
  $("#showDeadlines").addEventListener("click", () => showToast("المواعيد المعروضة تجريبية ومحلية."));
  $("#teamsLink").addEventListener("click", () => { $("#team").scrollIntoView({behavior:"smooth",block:"center"}); showToast("ملخص الفرق ضمن بيانات العرض التجريبي."); });
  $(".notification-button").addEventListener("click", () => showToast("لا توجد إشعارات فعلية؛ هذه واجهة تجريبية."));
  $(".workspace-switch").addEventListener("click", () => showToast("مساحة العمل ثابتة ضمن بيانات العينة."));
  document.querySelectorAll("[data-nav]").forEach(link => link.addEventListener("click", () => {
    document.querySelectorAll("[data-nav]").forEach(item => item.classList.toggle("active", item === link));
    $("#breadcrumbCurrent").textContent = link.textContent.replace(/[0-9٠-٩]/g,"").trim();
  }));
  $("#dataModeLabel").textContent = api.mode === "demo" ? "بيانات تجريبية" : "واجهة REST";
  loadProjects(); loadDeadlines(); loadActivity(); loadTeams();
})();

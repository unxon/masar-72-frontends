(() => {
  "use strict";
  const { api, apiMode } = window.SpecialistNetworkAPI;
  const state = { agents: [], overview: null, filter: "الكل", query: "", sort: "recommended", lastFocus: null };
  const $ = selector => document.querySelector(selector);
  const grid = $("#agentGrid");
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  const statusLabel = status => ({ available: "متاح الآن", working: "في مهمة", busy: "غير متاح" }[status] || "الحالة غير محددة");
  const statusClass = status => status === "available" ? "" : status;

  async function init() {
    try {
      const [agents, overview] = await Promise.all([api.listAgents(), api.getOverview()]);
      state.agents = agents;
      state.overview = overview;
      renderOverview();
      renderActivity();
      renderAgents();
      populateAgentOptions();
    } catch (error) {
      renderLoadError(error);
    }
    bindEvents();
  }

  function renderOverview() {
    const data = state.overview;
    $("#metricAvailable").textContent = data.available;
    $("#metricActive").textContent = data.active;
    $("#metricCompleted").textContent = data.completed;
    $("#metricSatisfaction").textContent = `${data.satisfaction} / 5`;
  }

  function renderActivity() {
    const host = $("#activityList");
    const rows = state.overview?.assignments || [];
    if (!rows.length) {
      host.innerHTML = '<div class="empty-state"><div class="empty-icon" aria-hidden="true">▤</div><strong>لا توجد تنسيقات بعد</strong><p>ابدأ بطاقة مهمة تجريبية لتظهر هنا.</p></div>';
      return;
    }
    host.innerHTML = rows.slice(0, 3).map((row, index) => {
      const agent = state.agents.find(item => item.id === row.agentId);
      const symbols = ["✳", "⌁", "◈"];
      return `<article class="activity-card"><div class="activity-symbol" aria-hidden="true">${symbols[index % symbols.length]}</div><div class="activity-main"><div class="activity-title">${escapeHTML(row.title)}</div><div class="activity-meta">${escapeHTML(agent?.name || "وكيل الشبكة")} · ${escapeHTML(row.createdAt)}</div></div><span class="activity-status">${escapeHTML(row.status)}</span></article>`;
    }).join("");
  }

  function visibleAgents() {
    const needle = state.query.trim().toLocaleLowerCase("ar");
    const result = state.agents.filter(agent => {
      const categoryMatch = state.filter === "الكل" || agent.specialty === state.filter;
      const searchable = [agent.name, agent.role, agent.specialty, agent.description, ...(agent.tags || [])].join(" ").toLocaleLowerCase("ar");
      return categoryMatch && (!needle || searchable.includes(needle));
    });
    if (state.sort === "rating") result.sort((a, b) => b.rating - a.rating);
    if (state.sort === "available") result.sort((a, b) => Number(b.status === "available") - Number(a.status === "available"));
    return result;
  }

  function renderAgents() {
    const filtered = visibleAgents();
    grid.setAttribute("aria-busy", "false");
    $("#resultsCount").textContent = `عرض ${filtered.length} من ${state.agents.length} وكلاء متخصصين`;
    $("#clearFilters").hidden = state.filter === "الكل" && !state.query;
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon" aria-hidden="true">⌕</div><strong>لم نعثر على وكيل مطابق</strong><p>جرّب كلمة مختلفة أو أزل أحد الفلاتر لتوسيع نتائج البحث.</p><button class="inline-btn" type="button" data-action="clear">مسح البحث والفلاتر</button></div>`;
      return;
    }
    grid.innerHTML = filtered.map(agent => `
      <article class="agent-card" aria-label="${escapeHTML(agent.name)}، ${escapeHTML(agent.role)}">
        <div class="card-top"><div class="agent-avatar ${escapeHTML(agent.color)}" aria-hidden="true">${escapeHTML(agent.initials)}</div><span class="status-badge ${statusClass(agent.status)}">${statusLabel(agent.status)}</span></div>
        <h3 class="agent-name">${escapeHTML(agent.name)}</h3><div class="agent-role">${escapeHTML(agent.role)} <span aria-hidden="true">·</span> ${escapeHTML(agent.specialty)}</div>
        <p class="agent-desc">${escapeHTML(agent.description)}</p>
        <div class="tags">${(agent.tags || []).slice(0, 3).map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</div>
        <div class="card-meta"><span class="rating" aria-label="التقييم ${escapeHTML(agent.rating)} من 5">★ ${escapeHTML(agent.rating)}</span><span>${escapeHTML(agent.completed)} مهمة</span><span>${escapeHTML(agent.response)}</span></div>
        <div class="card-actions"><button class="assign-small" type="button" data-action="assign" data-id="${escapeHTML(agent.id)}">نسّق معه</button><button class="details-small" type="button" data-action="details" data-id="${escapeHTML(agent.id)}" aria-label="تفاصيل ${escapeHTML(agent.name)}">⋯</button></div>
      </article>`).join("");
  }

  function populateAgentOptions(selectedId = "") {
    const select = $("#agentSelect");
    select.innerHTML = '<option value="">اختر خبيرًا من الشبكة</option>' + state.agents.map(agent => `<option value="${escapeHTML(agent.id)}" ${agent.id === selectedId ? "selected" : ""}>${escapeHTML(agent.name)} — ${escapeHTML(agent.specialty)}${agent.status === "available" ? " · متاح" : " · " + statusLabel(agent.status)}</option>`).join("");
  }

  function renderLoadError(error) {
    grid.setAttribute("aria-busy", "false");
    grid.innerHTML = `<div class="error-state"><div class="empty-icon" aria-hidden="true">!</div><strong>تعذر تحميل بيانات الشبكة</strong><p>${escapeHTML(error?.message || "حدث خطأ غير متوقع.")}</p><button class="inline-btn" type="button" data-action="retry">إعادة المحاولة</button></div>`;
    $("#activityList").innerHTML = '<div class="error-state"><strong>بيانات النشاط غير متاحة الآن</strong></div>';
  }

  function openOverlay(id) {
    const overlay = document.getElementById(id);
    state.lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    const target = overlay.querySelector("input, select, textarea, button");
    window.setTimeout(() => target?.focus(), 20);
  }
  function closeOverlay(id) {
    const overlay = document.getElementById(id);
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.style.overflow = "";
    state.lastFocus?.focus?.();
  }
  function toast(message, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = message;
    $("#toastRegion").append(el);
    window.setTimeout(() => el.remove(), 3700);
  }

  function showDetails(id) {
    const agent = state.agents.find(item => item.id === id);
    if (!agent) return;
    $("#detailTitle").textContent = `ملف ${agent.name}`;
    $("#detailBody").innerHTML = `<div class="detail-profile"><div class="agent-avatar ${escapeHTML(agent.color)}" aria-hidden="true">${escapeHTML(agent.initials)}</div><div><h3>${escapeHTML(agent.name)}</h3><p>${escapeHTML(agent.role)} · ${escapeHTML(agent.specialty)}</p></div></div><div class="detail-section"><h4>نبذة تخصصية</h4><p>${escapeHTML(agent.description)}</p><div class="tags" style="margin-top:12px">${(agent.tags || []).map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</div></div><div class="detail-section"><h4>مجالات المساندة</h4><p>${escapeHTML(agent.model)}</p></div><div class="detail-stats"><div class="detail-stat"><strong>★ ${escapeHTML(agent.rating)}</strong><span>متوسط التقييم</span></div><div class="detail-stat"><strong>${escapeHTML(agent.completed)}</strong><span>مهمة منجزة</span></div><div class="detail-stat"><strong>${escapeHTML(agent.response)}</strong><span>زمن الاستجابة</span></div></div><div class="form-actions"><button class="secondary-btn" type="button" data-close="detailOverlay">إغلاق</button><button class="primary-btn" type="button" data-action="assign" data-id="${escapeHTML(agent.id)}">تنسيق مهمة</button></div>`;
    openOverlay("detailOverlay");
  }

  function openAssignment(agentId = "") {
    $("#assignForm").reset();
    $("#formError").textContent = "";
    populateAgentOptions(agentId);
    openOverlay("assignOverlay");
    window.setTimeout(() => $("#taskTitle").focus(), 30);
  }

  async function refreshActivity() {
    try {
      state.overview = await api.getOverview();
      renderOverview();
      renderActivity();
    } catch (_) {
      toast("أُضيفت البطاقة، لكن تعذر تحديث ملخص النشاط.", "error");
    }
  }

  function bindEvents() {
    $("#searchInput").addEventListener("input", event => { state.query = event.target.value; renderAgents(); });
    $("#sortSelect").addEventListener("change", event => { state.sort = event.target.value; renderAgents(); });
    $("#filters").addEventListener("click", event => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      state.filter = button.dataset.filter;
      document.querySelectorAll(".chip").forEach(chip => {
        const active = chip === button;
        chip.classList.toggle("active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
      renderAgents();
    });
    $("#clearFilters").addEventListener("click", clearFilters);
    $("#agentGrid").addEventListener("click", async event => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      if (button.dataset.action === "assign") openAssignment(button.dataset.id);
      if (button.dataset.action === "details") showDetails(button.dataset.id);
      if (button.dataset.action === "clear") clearFilters();
      if (button.dataset.action === "retry") {
        grid.setAttribute("aria-busy", "true");
        grid.innerHTML = '<div class="loading">جارٍ إعادة المحاولة…</div>';
        try {
          const [agents, overview] = await Promise.all([api.listAgents(), api.getOverview()]);
          state.agents = agents; state.overview = overview;
          renderOverview(); renderActivity(); renderAgents(); populateAgentOptions();
        } catch (error) { renderLoadError(error); }
      }
    });
    $("#openAssign").addEventListener("click", () => openAssignment());
    $("#assignForm").addEventListener("submit", async event => {
      event.preventDefault();
      const title = $("#taskTitle").value.trim();
      const agentId = $("#agentSelect").value;
      const error = $("#formError");
      if (title.length < 4) { error.textContent = "أدخل عنوانًا من ٤ أحرف على الأقل."; $("#taskTitle").focus(); return; }
      if (!agentId) { error.textContent = "اختر وكيلًا متخصصًا للمتابعة."; $("#agentSelect").focus(); return; }
      error.textContent = "";
      const submit = $("#submitAssignment");
      submit.disabled = true;
      submit.textContent = "جارٍ الحفظ التجريبي…";
      try {
        await api.createAssignment({ title, agentId, brief: $("#taskBrief").value.trim() });
        closeOverlay("assignOverlay");
        await refreshActivity();
        toast(apiMode === "demo" ? "أُضيفت بطاقة التنسيق إلى بيانات العرض المحلية." : "تم إنشاء بطاقة التنسيق.");
      } catch (failure) {
        error.textContent = failure.message || "تعذر حفظ بطاقة التنسيق. حاول مجددًا.";
      } finally {
        submit.disabled = false;
        submit.innerHTML = 'إضافة إلى التنسيقات <span aria-hidden="true">←</span>';
      }
    });
    document.addEventListener("click", event => {
      const closer = event.target.closest("[data-close]");
      if (closer) closeOverlay(closer.dataset.close);
      if (event.target.classList?.contains("overlay")) closeOverlay(event.target.id);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        ["assignOverlay", "detailOverlay"].forEach(closeOverlay);
        $("#sidebar").classList.remove("menu-open");
        $("#mobileMenu").setAttribute("aria-expanded", "false");
      }
      if (event.key === "Tab") {
        const overlay = ["assignOverlay", "detailOverlay"].map(id => document.getElementById(id)).find(item => !item.hidden);
        if (!overlay) return;
        const focusable = [...overlay.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')];
        if (!focusable.length) return;
        if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
      }
    });
    $("#mobileMenu").addEventListener("click", () => {
      const expanded = $("#mobileMenu").getAttribute("aria-expanded") === "true";
      $("#mobileMenu").setAttribute("aria-expanded", String(!expanded));
      $("#sidebar").classList.toggle("menu-open", !expanded);
    });
    $("#sidebar").querySelectorAll(".nav a").forEach(link => link.addEventListener("click", () => {
      $("#sidebar").classList.remove("menu-open"); $("#mobileMenu").setAttribute("aria-expanded", "false");
    }));
  }

  function clearFilters() {
    state.query = ""; state.filter = "الكل"; $("#searchInput").value = "";
    document.querySelectorAll(".chip").forEach(chip => {
      const active = chip.dataset.filter === "الكل";
      chip.classList.toggle("active", active); chip.setAttribute("aria-pressed", String(active));
    });
    renderAgents();
  }
  init();
})();

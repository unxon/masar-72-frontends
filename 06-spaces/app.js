(function () {
  "use strict";
  const api = window.SpacesAPI;
  const $ = function (selector, root) { return (root || document).querySelector(selector); };
  const $$ = function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); };
  const listNode = $("#spaces-list"), emptyNode = $("#empty-state"), errorNode = $("#error-state");
  let activeCategory = "all", currentSpaces = [], toastTimer;
  const typeNames = { team:"فريق", project:"مشروع", personal:"شخصية" };
  const colors = { sage:"logo-sage", coral:"logo-coral", lilac:"logo-lilac", gold:"logo-gold", blue:"logo-blue", rose:"logo-rose" };
  const avatarColors = ["#cb8c75","#678875","#9989bd","#7996a0","#b79b5c"];

  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]; }); }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("visible");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove("visible"); }, 2600);
  }
  function setBusy(busy) { listNode.setAttribute("aria-busy", String(busy)); }
  function memberAvatars(space) {
    const avatars = (space.members || []).slice(0, 3).map(function (member, index) { return '<span class="member-avatar" title="' + esc(member.name) + '" style="background:' + esc(member.color || avatarColors[index % avatarColors.length]) + '">' + esc(member.initial || member.name.charAt(0)) + '</span>'; }).join("");
    const extra = Math.max(0, Number(space.memberCount || (space.members || []).length) - Math.min(3, (space.members || []).length));
    return '<div class="member-stack" aria-label="' + esc(space.memberCount || (space.members || []).length) + ' أعضاء">' + avatars + (extra ? '<span class="member-more">+' + extra + '</span>' : "") + '</div>';
  }
  function renderCard(space, index) {
    return '<article class="space-card" style="animation-delay:' + Math.min(index, 5) * 35 + 'ms">' +
      '<div class="card-top"><button class="space-identity open-space" type="button" data-id="' + esc(space.id) + '" aria-label="فتح مساحة ' + esc(space.name) + '"><span class="space-logo ' + (colors[space.color] || colors.sage) + '">' + esc(space.icon || space.name.charAt(0)) + '</span><span class="space-title-wrap"><h3 class="space-title">' + esc(space.name) + '</h3><span class="space-type">' + esc(typeNames[space.type] || "مساحة") + '</span></span></button><button class="favorite-button ' + (space.favorite ? "is-favorite" : "") + '" type="button" data-favorite="' + esc(space.id) + '" aria-label="' + (space.favorite ? "إزالة من" : "إضافة إلى") + ' المفضلة" aria-pressed="' + Boolean(space.favorite) + '">' + (space.favorite ? "★" : "☆") + '</button></div>' +
      '<p class="space-description">' + esc(space.description || "مساحة جديدة لتنظيم العمل ومشاركة التحديثات.") + '</p>' +
      '<div class="card-footer">' + memberAvatars(space) + '<span class="card-activity">' + esc(space.activity || "مساحة جديدة") + '</span></div></article>';
  }
  function renderFavorites() {
    const favorites = currentSpaces.filter(function (space) { return space.favorite; });
    $("#favorites-list").innerHTML = favorites.length ? favorites.slice(0, 4).map(function (space) { return '<button class="favorite-row open-space" type="button" data-id="' + esc(space.id) + '"><span class="space-nav-dot"></span>' + esc(space.name) + '</button>'; }).join("") : '<span class="favorites-empty">لا توجد مساحات محفوظة حاليًا.</span>';
  }
  function renderSidebar() {
    $("#space-nav").innerHTML = currentSpaces.slice(0, 6).map(function (space) { return '<a class="space-nav-link" href="#spaces" data-open-space="' + esc(space.id) + '"><span class="space-nav-dot"></span><span>' + esc(space.name) + '</span></a>'; }).join("");
  }
  async function loadSpaces() {
    setBusy(true); emptyNode.hidden = true; errorNode.hidden = true; listNode.innerHTML = "";
    try {
      currentSpaces = await api.listSpaces({ query: $("#search-input").value, category: activeCategory });
      listNode.innerHTML = currentSpaces.map(renderCard).join("");
      emptyNode.hidden = currentSpaces.length > 0;
      $("#spaces-count").textContent = currentSpaces.length;
      $("#nav-space-count").textContent = currentSpaces.length;
      renderFavorites(); renderSidebar();
    } catch (error) {
      listNode.innerHTML = ""; errorNode.hidden = false;
      $("#error-message").textContent = error && error.message ? error.message : "تحقق من الاتصال ثم أعد المحاولة.";
    } finally { setBusy(false); }
  }
  async function loadSummary() {
    try {
      const summary = await api.getSummary();
      $("#stat-total").textContent = summary.total;
      $("#stat-members").textContent = summary.members;
      $("#stat-active").textContent = summary.active;
    } catch (_) { $("#stat-total").textContent = "—"; $("#stat-members").textContent = "—"; $("#stat-active").textContent = "—"; }
  }
  function openCreate() {
    $("#form-error").hidden = true; $("#create-form").reset(); $("#create-dialog").showModal(); setTimeout(function () { $("#space-name").focus(); }, 50);
  }
  function openDetails(space) {
    const dialog = $("#detail-dialog"), members = space.members || [];
    $("#detail-content").innerHTML = '<div class="detail-cover"><span class="space-logo ' + (colors[space.color] || colors.sage) + '">' + esc(space.icon || space.name.charAt(0)) + '</span></div><h2 class="detail-title" id="detail-title">' + esc(space.name) + '</h2><p class="detail-subtitle">' + esc(typeNames[space.type] || "مساحة") + ' · ' + esc(space.memberCount || members.length) + ' أعضاء</p><p class="detail-description">' + esc(space.description || "مساحة جديدة لتنظيم العمل ومشاركة التحديثات.") + '</p><div class="detail-meta"><span class="detail-chip">' + esc(space.activity || "مساحة جديدة") + '</span><span class="detail-chip">' + (space.favorite ? "★ محفوظة" : "مساحة عمل") + '</span></div><section class="detail-members"><h3>أعضاء المساحة</h3>' + (members.length ? members.map(function (member, i) { return '<div class="member-line"><span class="member-avatar" style="background:' + esc(member.color || avatarColors[i % avatarColors.length]) + '">' + esc(member.initial || member.name.charAt(0)) + '</span><span>' + esc(member.name) + '</span><small>' + esc(member.role || "عضو") + '</small></div>'; }).join("") : '<p class="detail-description">لا يوجد أعضاء لعرضهم بعد.</p>') + '</section>';
    dialog.showModal();
  }
  document.addEventListener("click", async function (event) {
    const create = event.target.closest("#create-space, #create-inline, #sidebar-add");
    if (create) { openCreate(); return; }
    const close = event.target.closest("[data-close-dialog]"); if (close) { close.closest("dialog").close(); return; }
    const favorite = event.target.closest("[data-favorite]");
    if (favorite) {
      event.stopPropagation(); const space = currentSpaces.find(function (item) { return item.id === favorite.dataset.favorite; });
      if (!space) return;
      try { await api.updateSpace(space.id, { favorite: !space.favorite }); await loadSpaces(); showToast(space.favorite ? "أُزيلت من المحفوظة" : "أُضيفت إلى المحفوظة"); } catch (error) { showToast(error.message || "تعذر تحديث المفضلة"); }
      return;
    }
    const open = event.target.closest(".open-space, [data-open-space]");
    if (open) {
      const id = open.dataset.id || open.dataset.openSpace;
      try { let space = currentSpaces.find(function (item) { return item.id === id; }); if (!space) { const all = await api.listSpaces({}); space = all.find(function (item) { return item.id === id; }); } if (space) openDetails(space); else showToast("لم نعثر على هذه المساحة"); } catch (error) { showToast(error.message || "تعذر فتح المساحة"); }
      return;
    }
    if (event.target.closest("#clear-filters")) { $("#search-input").value = ""; activeCategory = "all"; updateTabs(); loadSpaces(); return; }
    if (event.target.closest("#retry-load")) { loadSpaces(); loadSummary(); return; }
    if (event.target.closest("#view-all")) { activeCategory = "all"; $("#search-input").value = ""; updateTabs(); loadSpaces(); return; }
    if (event.target.closest("#activity-more")) { showToast("سجل النشاط المعروض تجريبي ومحلي."); return; }
    if (event.target.closest("#help-btn")) { showToast("رتّب الفرق والمشاريع في مساحات مستقلة."); return; }
    if (event.target.closest(".notification-button")) { showToast("لا توجد إشعارات حقيقية — هذه بيانات عرض."); return; }
    if (event.target.closest(".tip-dismiss")) { event.target.closest(".tip-card").remove(); }
  });
  function updateTabs() { $$(".filter-tab").forEach(function (tab) { const active = tab.dataset.filter === activeCategory; tab.classList.toggle("active", active); tab.setAttribute("aria-pressed", String(active)); }); }
  $$(".filter-tab").forEach(function (tab) { tab.addEventListener("click", function () { activeCategory = tab.dataset.filter; updateTabs(); loadSpaces(); }); });
  let searchTimer;
  $("#search-input").addEventListener("input", function () { clearTimeout(searchTimer); searchTimer = setTimeout(loadSpaces, 130); });
  $("#create-form").addEventListener("submit", async function (event) {
    event.preventDefault(); const form = event.currentTarget, name = $("#space-name").value.trim(), error = $("#form-error"), button = $("#submit-space");
    if (name.length < 2) { error.textContent = "اكتب اسمًا من حرفين على الأقل."; error.hidden = false; $("#space-name").focus(); return; }
    const input = { name:name, description:$("#space-description").value.trim(), type:new FormData(form).get("type") };
    error.hidden = true; button.disabled = true; button.textContent = "جارٍ الإنشاء…";
    try { await api.createSpace(input); form.closest("dialog").close(); activeCategory = "all"; updateTabs(); $("#search-input").value = ""; await loadSpaces(); await loadSummary(); showToast("تم إنشاء المساحة التجريبية بنجاح"); }
    catch (failure) { error.textContent = failure.message || "تعذر إنشاء المساحة. حاول مجددًا."; error.hidden = false; }
    finally { button.disabled = false; button.innerHTML = 'إنشاء المساحة <span>←</span>'; }
  });
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") $$("dialog[open]").forEach(function (dialog) { dialog.close(); }); });
  $$("dialog").forEach(function (dialog) { dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); }); });
  if (api.mode === "demo") $(".demo-pill").setAttribute("title", "Mock محلي؛ لا توجد اتصالات بخدمات خارجية");
  loadSpaces(); loadSummary();
})();

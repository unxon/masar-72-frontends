(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const number = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat("ar-EG", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const channels = {
    instagram: { name: "إنستغرام", glyph: "◎", bg: "#f7e9e8", fg: "#bd6c71" },
    email: { name: "البريد الإلكتروني", glyph: "✉", bg: "#f5efdf", fg: "#ad8c43" },
    tiktok: { name: "تيك توك", glyph: "♪", bg: "#e8eff0", fg: "#476d6d" },
    linkedin: { name: "لينكدإن", glyph: "in", bg: "#e8eef5", fg: "#527ba4" }
  };
  const statusLabels = { active: "نشطة", scheduled: "مجدولة", paused: "متوقفة" };
  const colorStyles = {
    coral: ["#f8e9e3", "#c87961"], amber: ["#f5efdf", "#b78e40"],
    lilac: ["#eeeafb", "#8277b1"], teal: ["#e5f1eb", "#448b73"],
    rose: ["#f6e9ed", "#b96e82"], blue: ["#e8eef5", "#6485a8"]
  };
  const state = { search: "", status: "all", sort: "recent", campaigns: [], busy: false };
  let searchTimer;

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function toast(message, isError = false) {
    const node = document.createElement("div");
    node.className = `toast${isError ? " error" : ""}`;
    node.textContent = message;
    $("#toastRegion").append(node);
    window.setTimeout(() => node.remove(), 3600);
  }
  function setError(message) {
    $("#errorMessage").textContent = message || "تحققي من الاتصال ثم أعيدي المحاولة.";
    $("#errorState").hidden = false;
    $("#emptyState").hidden = true;
    $("#campaignRows").innerHTML = "";
  }
  function updateCount() {
    const active = state.campaigns.filter((campaign) => campaign.status === "active").length;
    $("#activeCampaignCount").textContent = number.format(active);
    $("#navCampaignCount").textContent = number.format(state.campaigns.length).padStart(2, "٠");
  }
  function platformMarkup(ids) {
    const visible = ids.slice(0, 3).map((id) => {
      const channel = channels[id];
      if (!channel) return "";
      return `<span class="platform-badge" title="${escapeHTML(channel.name)}" aria-label="${escapeHTML(channel.name)}" style="background:${channel.bg};color:${channel.fg}">${channel.glyph}</span>`;
    }).join("");
    const extra = ids.length > 3 ? `<span class="platform-extra">+${number.format(ids.length - 3)}</span>` : "";
    return `<span class="platform-stack">${visible}${extra}</span>`;
  }
  function renderCampaigns() {
    const rows = $("#campaignRows");
    $("#emptyState").hidden = true;
    $("#errorState").hidden = true;
    if (!state.campaigns.length) {
      rows.innerHTML = "";
      $("#emptyState").hidden = false;
      $("#resultCount").textContent = "يعرض ٠ حملات";
      return;
    }
    rows.innerHTML = state.campaigns.map((campaign) => {
      const [background, foreground] = colorStyles[campaign.color] || colorStyles.teal;
      const isActive = campaign.status === "active";
      const actionLabel = isActive ? `إيقاف مؤقت لحملة ${campaign.name}` : `تفعيل حملة ${campaign.name}`;
      const actionText = isActive ? "⏸" : "▶";
      return `<tr>
        <td><div class="campaign-name"><span class="campaign-mark" style="background:${background};color:${foreground}" aria-hidden="true">${escapeHTML(campaign.symbol || "✳")}</span><span class="campaign-copy"><b>${escapeHTML(campaign.name)}</b><small>${escapeHTML(campaign.objective)}</small></span></div></td>
        <td>${platformMarkup(campaign.channels)}</td>
        <td><span class="status-badge status-${escapeHTML(campaign.status)}">${statusLabels[campaign.status] || "مسودة"}</span></td>
        <td>${number.format(campaign.reach)}</td><td>${number.format(campaign.conversions)}</td><td>${escapeHTML(campaign.updatedAt)}</td>
        <td><button class="row-action" type="button" data-toggle-status="${escapeHTML(campaign.id)}" aria-label="${escapeHTML(actionLabel)}" title="${escapeHTML(actionLabel)}">${actionText}</button></td>
      </tr>`;
    }).join("");
    $("#resultCount").textContent = `يعرض ${number.format(state.campaigns.length)} حملات`;
  }
  async function loadCampaigns() {
    if (state.busy) return;
    state.busy = true;
    $("#retryButton").disabled = true;
    try {
      const result = await window.MarketingAPI.listCampaigns({ status: state.status, q: state.search, sort: state.sort === "reach" ? "reach" : undefined });
      state.campaigns = Array.isArray(result) ? result : [];
      renderCampaigns();
      updateCount();
    } catch (error) {
      setError(error.message);
      toast(error.message || "تعذر تحميل الحملات.", true);
    } finally {
      state.busy = false;
      $("#retryButton").disabled = false;
    }
  }
  async function loadOverview() {
    try {
      const data = await window.MarketingAPI.getOverview();
      $("#reachMetric").textContent = number.format(data.reach);
      $("#conversionMetric").textContent = number.format(data.conversions);
      $("#costMetric").textContent = `${decimal.format(data.costPerConversion)} ر.س`;
      $("#roasMetric").textContent = `${decimal.format(data.roas)}×`;
      $("#peakLabel").textContent = data.peak;
      $("#channelList").innerHTML = data.channels.map((channel) => `<div class="channel-row"><span class="channel-icon" style="background:${channel.color};color:${channel.foreground}" aria-hidden="true">${escapeHTML(channel.symbol)}</span><span class="channel-label">${escapeHTML(channel.label)}</span><span class="channel-track" role="img" aria-label="مؤشر أداء ${escapeHTML(channel.label)}: ${number.format(channel.share)}٪"><span class="channel-bar" style="display:block;width:${Math.max(0, Math.min(100, Number(channel.share) || 0))}%"></span></span><span class="channel-share">${number.format(channel.share)}٪</span></div>`).join("");
    } catch (error) {
      toast(`تعذر تحميل الملخص: ${error.message}`, true);
    }
  }
  function openCampaignDialog() {
    $("#formError").hidden = true;
    $("#campaignForm").reset();
    $("#campaignDialog").showModal();
    window.setTimeout(() => $("#campaignName").focus(), 30);
  }
  function closeDialog() {
    $("#campaignDialog").close();
    $("#newCampaignButton").focus();
  }
  function setView(view) {
    const allowed = { overview: "نظرة عامة", campaigns: "الحملات" };
    if (!allowed[view]) {
      toast("هذه المساحة للمعاينة فقط، وستتوفر في نسخة لاحقة.");
      return;
    }
    const title = allowed[view];
    $("#breadcrumbTitle").textContent = title;
    $$(".nav-link[data-view]").forEach((button) => {
      const current = button.dataset.view === view;
      button.classList.toggle("active", current);
      if (current) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
    });
    if (view === "campaigns") {
      $("#pageTitle").innerHTML = "مساحة حملاتك <span class=\"sun-symbol\" aria-hidden=\"true\">✳</span>";
      $("#pageSubtitle").textContent = "تابعي تفاصيل الحملات التجريبية عبر قنواتك، وعدّلي حالتها محلياً.";
      window.setTimeout(() => $("#campaignsSection").scrollIntoView({ behavior: "smooth", block: "start" }), 10);
    } else {
      $("#pageTitle").innerHTML = "صباح الخير، لينا <span class=\"sun-symbol\" aria-hidden=\"true\">✳</span>";
      $("#pageSubtitle").textContent = "هذا ملخص نمو حملاتك عبر القنوات. خطوة صغيرة اليوم تصنع فرقاً كبيراً.";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  function updateChart(period) {
    const chart = $("#performanceChart");
    const reach = $(".reach-line", chart);
    const fill = $(".reach-area", chart);
    const engagement = $(".engagement-line", chart);
    const point = $(".chart-point", chart);
    const profiles = {
      "7": { line: "M0 153 C43 146 54 119 96 130 S151 98 195 110 S253 71 295 88 S348 52 389 67 S443 39 488 55 S547 25 589 42 S640 28 680 18", engage: "M0 177 C43 172 54 161 96 165 S151 147 195 153 S253 130 295 143 S348 112 389 126 S443 103 488 117 S547 91 589 108 S640 86 680 96", cx: 589, cy: 42, peak: "٤٫٨ آلاف" },
      "30": { line: "M0 151 C35 144 43 118 80 127 S124 95 163 110 S206 83 245 95 S285 72 325 82 S365 52 405 67 S447 49 485 59 S526 31 565 48 S625 24 680 31", engage: "M0 174 C35 169 44 159 80 165 S125 143 163 153 S205 128 245 143 S285 117 325 131 S365 102 405 122 S448 109 485 119 S525 93 565 105 S625 84 680 92", cx: 565, cy: 48, peak: "١٢٫٤ ألف" },
      "90": { line: "M0 165 C38 156 48 144 85 150 S130 125 170 136 S210 108 250 117 S293 102 332 110 S372 78 410 91 S450 69 491 79 S529 56 568 69 S625 35 680 43", engage: "M0 180 C38 176 48 167 85 172 S130 153 170 164 S210 140 250 151 S293 128 332 141 S372 111 410 132 S450 104 491 119 S529 89 568 105 S625 77 680 87", cx: 625, cy: 35, peak: "٣١٫٧ ألف" }
    };
    const selected = profiles[period] || profiles["30"];
    reach.setAttribute("d", selected.line);
    fill.setAttribute("d", `${selected.line} V188 H0Z`);
    engagement.setAttribute("d", selected.engage);
    point.setAttribute("cx", selected.cx);
    point.setAttribute("cy", selected.cy);
    $("#peakLabel").textContent = selected.peak;
    chart.setAttribute("aria-label", `رسم بياني تجريبي للوصول والتفاعل خلال آخر ${period} يوماً`);
  }
  function setFormError(message) {
    const error = $("#formError");
    error.textContent = message;
    error.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const dateLabel = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
    $("#todayLabel").textContent = dateLabel;
    loadOverview();
    loadCampaigns();

    $("#campaignSearch").addEventListener("input", (event) => {
      state.search = event.currentTarget.value;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(loadCampaigns, 180);
    });
    $("#statusFilter").addEventListener("change", (event) => { state.status = event.currentTarget.value; loadCampaigns(); });
    $("#viewAllButton").addEventListener("click", () => {
      state.status = "all";
      state.search = "";
      $("#statusFilter").value = "all";
      $("#campaignSearch").value = "";
      setView("campaigns");
      loadCampaigns();
    });
    $("#resetFiltersButton").addEventListener("click", () => {
      state.status = "all";
      state.search = "";
      $("#statusFilter").value = "all";
      $("#campaignSearch").value = "";
      loadCampaigns();
    });
    $("#retryButton").addEventListener("click", loadCampaigns);
    $("#sortButton").addEventListener("click", (event) => {
      state.sort = state.sort === "reach" ? "recent" : "reach";
      event.currentTarget.innerHTML = state.sort === "reach" ? "ترتيب حسب الوصول: الأعلى أولاً <span>↕</span>" : "ترتيب حسب الأحدث <span>↕</span>";
      loadCampaigns();
    });
    $("#chartPeriod").addEventListener("change", (event) => updateChart(event.currentTarget.value));
    $("#newCampaignButton").addEventListener("click", openCampaignDialog);
    $("#closeDialogButton").addEventListener("click", closeDialog);
    $("#cancelDialogButton").addEventListener("click", closeDialog);
    $("#campaignDialog").addEventListener("click", (event) => { if (event.target === $("#campaignDialog")) closeDialog(); });
    $("#campaignDialog").addEventListener("close", () => $("#newCampaignButton").focus());
    $(".notice-close").addEventListener("click", (event) => event.currentTarget.closest(".notice-banner").remove());
    $$("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));

    $("#campaignForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const name = String(form.get("name") || "").trim();
      const selectedChannels = form.getAll("channels");
      if (name.length < 3) return setFormError("اكتبي اسماً للحملة لا يقل عن ٣ أحرف.");
      if (!selectedChannels.length) return setFormError("اختاري قناة واحدة على الأقل للمتابعة.");
      const submit = $("#submitCampaignButton");
      submit.disabled = true;
      submit.textContent = "جارٍ الحفظ…";
      try {
        await window.MarketingAPI.createCampaign({ name, objective: String(form.get("objective") || "awareness"), channels: selectedChannels });
        closeDialog();
        state.status = "all";
        state.search = "";
        $("#statusFilter").value = "all";
        $("#campaignSearch").value = "";
        setView("campaigns");
        await loadCampaigns();
        toast("أُضيفت الحملة إلى بياناتك التجريبية كمسودة مجدولة.");
      } catch (error) {
        setFormError(`تعذر حفظ الحملة: ${error.message}`);
      } finally {
        submit.disabled = false;
        submit.innerHTML = "حفظ كمسودة <span>←</span>";
      }
    });

    $("#campaignRows").addEventListener("click", async (event) => {
      const button = event.target.closest("[data-toggle-status]");
      if (!button) return;
      button.disabled = true;
      const campaign = state.campaigns.find((item) => item.id === button.dataset.toggleStatus);
      if (!campaign) { button.disabled = false; return; }
      const nextStatus = campaign.status === "active" ? "paused" : "active";
      try {
        await window.MarketingAPI.setCampaignStatus(campaign.id, nextStatus);
        await loadCampaigns();
        toast(nextStatus === "paused" ? "أُوقفت الحملة مؤقتاً في المحاكاة المحلية." : "تم تفعيل الحملة في المحاكاة المحلية.");
      } catch (error) {
        button.disabled = false;
        toast(`تعذر تحديث الحملة: ${error.message}`, true);
      }
    });
  });
})();

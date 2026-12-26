(function () {
  "use strict";

  const API_PRODUCTION = "https://mydempire-backend-1.onrender.com";
  let bankState = null;
  let requestInProgress = false;

  function getApiBase() {
    return ["localhost", "127.0.0.1"].includes(window.location.hostname)
      ? "http://localhost:10000"
      : API_PRODUCTION;
  }

  function cleanUsername(value) {
    return String(value || "").trim().replace(/^@/, "").toLowerCase();
  }

  function getLoggedInUsername() {
    return cleanUsername(
      localStorage.getItem("hiveUsername") ||
        localStorage.getItem("mde_username") ||
        localStorage.getItem("username") ||
        "",
    );
  }

  function getViewedUsername() {
    const params = new URLSearchParams(window.location.search);
    return cleanUsername(
      params.get("user") || params.get("view") || getLoggedInUsername(),
    );
  }

  function isOwnerView() {
    const viewed = getViewedUsername();
    const loggedIn = getLoggedInUsername();
    return Boolean(viewed && loggedIn && viewed === loggedIn);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function number(value) {
    return Number(value || 0).toLocaleString(undefined, {
      maximumFractionDigits: 3,
    });
  }

  function formatDate(value, includeTime = true) {
    if (!value) return "--";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      ...(includeTime
        ? { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }
        : {}),
    });
  }

  function rewardIcon(type) {
    const key = String(type || "").toUpperCase();
    if (key === "EMP") return "🪙";
    if (key === "AP") return "🎯";
    if (key === "SMP") return "🔷";
    if (key === "IMPERIAL_FRAGMENT") return "🧩";
    if (key === "TICKET") return "🎟️";
    if (key === "IMPERIAL_MINT_BLUEPRINT") return "🏛️";
    return "📜";
  }

  function injectStyles() {
    if (document.getElementById("imperial-bank-styles")) return;
    const style = document.createElement("style");
    style.id = "imperial-bank-styles";
    style.textContent = `
      #imperial-bank-root { --bank-navy:#102a56; --bank-blue:#1d4ed8; --bank-gold:#d59b22; color:#172033; }
      .ib-hero { position:relative; overflow:hidden; padding:28px; border-radius:22px; color:#fff; background:linear-gradient(135deg,#102a56 0%,#1d4ed8 68%,#b7791f 140%); box-shadow:0 16px 34px rgba(16,42,86,.18); }
      .ib-hero:after { content:"🏦"; position:absolute; right:28px; top:8px; font-size:96px; opacity:.10; }
      .ib-hero h2 { margin:0 0 8px; font-size:30px; color:#ffffff !important; }
      .ib-hero p { margin:0; max-width:760px; line-height:1.55; color:#dbeafe; font-weight:650; }
      .ib-pill { display:inline-flex; margin-top:15px; padding:7px 12px; border-radius:999px; background:rgba(255,255,255,.15); border:1px solid rgba(255,255,255,.28); font-weight:850; }
      .ib-alert { margin:16px 0; padding:13px 16px; border-radius:13px; font-weight:750; line-height:1.45; }
      .ib-alert-info { background:#eff6ff; border:1px solid #bfdbfe; color:#1e3a8a; }
      .ib-alert-warning { background:#fffbeb; border:1px solid #fde68a; color:#854d0e; }
      .ib-alert-error { background:#fff1f2; border:1px solid #fecdd3; color:#9f1239; }
      .ib-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:18px 0; }
      .ib-stat { padding:17px; background:#fff; border:1px solid #dbe4f0; border-radius:16px; box-shadow:0 7px 18px rgba(15,23,42,.06); }
      .ib-stat-label { color:#64748b; font-size:12px; font-weight:900; letter-spacing:.055em; text-transform:uppercase; }
      .ib-stat-value { margin-top:7px; color:#102a56; font-size:23px; font-weight:950; }
      .ib-layout { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(320px,.8fr); gap:18px; }
      .ib-card { min-width:0; padding:21px; background:#fff; border:1px solid #dbe4f0; border-radius:18px; box-shadow:0 8px 22px rgba(15,23,42,.06); }
      .ib-card h3 { margin:0 0 8px; color:#102a56; font-size:20px; }
      .ib-muted { color:#64748b; line-height:1.5; }
      .ib-options { display:flex; flex-wrap:wrap; gap:9px; margin:17px 0; }
      .ib-tier-summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:12px 0; }
      .ib-tier-summary div { background:#f8fafc; border:1px solid #dbe4f0; border-radius:10px; padding:10px; }
      .ib-tier-summary span { display:block; font-size:12px; color:#64748b; line-height:1.3; }
      .ib-tier-summary strong { display:block; font-size:20px; color:#102a56; margin-top:5px; }
      .ib-premium-summary { border:1px solid #e8c66b; background:#fffdf6; border-radius:12px; padding:14px; margin:12px 0; color:#854d0e; }
      .ib-odds-details { margin:12px 0; }
      .ib-odds-details summary { cursor:pointer; font-weight:800; color:#1d4ed8; padding:8px 0; }
      .ib-odds-wrap { min-width:0; max-width:100%; margin:10px 0; }
      #imperial-bank-root .ib-odds-table { border-collapse:collapse; width:100% !important; min-width:0 !important; max-width:100% !important; table-layout:fixed; box-sizing:border-box; font-size:13px; background:#fff; color:#172033; }
      #imperial-bank-root .ib-odds-table th,#imperial-bank-root .ib-odds-table td { padding:8px 10px; border-bottom:1px solid #e2e8f0; text-align:left; vertical-align:top; white-space:normal !important; overflow-wrap:anywhere; }
      .ib-odds-table th { background:#f1f5f9; color:#334155; }
      .ib-odds-table td:last-child { font-variant-numeric:tabular-nums; }
      #imperial-bank-root .ib-premium-odds-table th:last-child { width:92px; letter-spacing:normal; }
      #imperial-bank-root .ib-premium-odds-table th:last-child,#imperial-bank-root .ib-premium-odds-table td:last-child { text-align:right; white-space:nowrap !important; overflow-wrap:normal; }
      #imperial-bank-root .ib-regular-odds-table th:first-child { width:50px; }
      .ib-regular-odds span { display:inline-block; max-width:100%; box-sizing:border-box; margin:2px 4px 2px 0; padding:4px 6px; border-radius:6px; background:#f1f5f9; white-space:normal; overflow-wrap:anywhere; }
      @media(max-width:520px){ .ib-tier-summary{grid-template-columns:1fr} #imperial-bank-root .ib-odds-table th,#imperial-bank-root .ib-odds-table td{padding:8px 6px} #imperial-bank-root .ib-premium-odds-table th:last-child{width:78px} }
      .ib-option { padding:10px 14px; border:2px solid #dbe4f0; border-radius:12px; background:#fff; color:#334155; font-weight:900; cursor:pointer; }
      .ib-option:hover,.ib-option.selected { border-color:#d59b22; background:#fffbeb; color:#854d0e; }
      .ib-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:17px; }
      .ib-btn { min-height:44px; padding:11px 17px; border:0; border-radius:12px; color:#fff; font-weight:900; cursor:pointer; box-shadow:0 5px 12px rgba(15,23,42,.12); }
      .ib-btn-primary { background:linear-gradient(135deg,#1d4ed8,#173a75); }
      .ib-btn-gold { background:linear-gradient(135deg,#e2ad38,#a8640c); }
      .ib-btn-danger { background:#b42336; }
      .ib-btn:disabled { cursor:not-allowed; opacity:.48; box-shadow:none; }
      .ib-progress { height:13px; margin:16px 0 7px; overflow:hidden; border-radius:999px; background:#e8eef7; }
      .ib-progress span { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#d59b22,#f7cf66); }
      .ib-cycle-meta { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:15px; }
      .ib-meta { padding:12px; border-radius:12px; background:#f8fafc; }
      .ib-meta strong { display:block; margin-top:4px; color:#172554; }
      .ib-rules { margin:13px 0 0; padding-left:20px; color:#475569; line-height:1.65; }
      .ib-history { margin-top:18px; }
      .ib-history-list { display:grid; gap:9px; max-height:390px; overflow:auto; }
      .ib-history-row { display:grid; grid-template-columns:42px 1fr auto; align-items:center; gap:10px; padding:12px; border:1px solid #e2e8f0; border-radius:12px; background:#fbfdff; }
      .ib-history-icon { display:grid; place-items:center; width:38px; height:38px; border-radius:10px; background:#eff6ff; font-size:20px; }
      .ib-history-title { font-weight:900; color:#1e293b; }
      .ib-history-date { margin-top:3px; color:#64748b; font-size:12px; }
      .ib-history-number { color:#1d4ed8; font-weight:900; }
      @media(max-width:900px){ .ib-grid{grid-template-columns:repeat(2,1fr)} .ib-layout{grid-template-columns:1fr} }
      @media(max-width:520px){ .ib-hero{padding:21px} .ib-hero h2{font-size:25px} .ib-grid{grid-template-columns:1fr 1fr;gap:9px} .ib-stat{padding:13px} .ib-stat-value{font-size:18px} .ib-cycle-meta{grid-template-columns:1fr} .ib-btn{width:100%} }
    `;
    document.head.appendChild(style);
  }

  function setContent(html) {
    const content = document.getElementById("imperial-bank-content");
    if (content) content.innerHTML = html;
  }

  function renderLoading() {
    setContent('<div class="ib-alert ib-alert-info">Loading Imperial Bank...</div>');
  }

  function renderError(message) {
    setContent(`<div class="ib-alert ib-alert-error">${escapeHtml(message)}</div>`);
  }

  function renderHistory(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return '<div class="ib-muted">No Treasury Draw history yet.</div>';
    }
    return `<div class="ib-history-list">${rows
      .map(
        (row) => `
          <div class="ib-history-row">
            <div class="ib-history-icon">${rewardIcon(row.reward_type)}</div>
            <div>
              <div class="ib-history-title">${escapeHtml(row.reward_label || "Treasury Draw")}</div>
              <div class="ib-history-date">${escapeHtml(formatDate(row.created_at))}</div>
            </div>
            <div class="ib-history-number">${row.is_premium ? "Premium" : `Draw #${number(row.draw_number)}`}</div>
          </div>`,
      )
      .join("")}</div>`;
  }

  function prizeLabel(type, amount) {
    if (type === "IMPERIAL_FRAGMENT") return `${number(amount)} Imperial Fragment${amount === 1 ? "" : "s"}`;
    if (type === "TICKET") return `${number(amount)} Imperial Ticket${amount === 1 ? "" : "s"}`;
    if (type === "IMPERIAL_MINT_BLUEPRINT") return `${number(amount)} Imperial Mint Blueprint`;
    return `${number(amount)} ${String(type || "")}`;
  }

  function premiumLabel(count) {
    return `${number(count)} Premium Draw${Number(count) === 1 ? "" : "s"}`;
  }

  function renderPremiumOdds(outcomes) {
    if (!Array.isArray(outcomes) || !outcomes.length) return "";
    return `<div class="ib-odds-wrap"><table class="ib-odds-table ib-premium-odds-table">
      <thead><tr><th scope="col">Possible reward per Premium Draw</th><th scope="col">Chance</th></tr></thead>
      <tbody>${outcomes.map(o => `<tr><td>${escapeHtml(prizeLabel(o.type, Number(o.amount)))}</td><td>${number(o.chance)}%</td></tr>`).join("")}</tbody>
    </table></div>`;
  }

  function renderRegularOdds(config, depositAmount) {
    const rules = config.regularRewards;
    if (!Array.isArray(rules?.matrix)) return "";
    const multiplier = Number(depositAmount) / Number(config.deposit?.minimumEmp || 1000);
    const rows = rules.matrix.map(row => {
      const listed = row.outcomes || [];
      const fallback = Math.max(0, 100 - listed.reduce((sum, o) => sum + Number(o.chance), 0));
      const outcomes = [...listed, {type:"EMP", amount:rules.fallbackEmp, chance:fallback}];
      return `<tr><td>${number(row.drawNumber)}</td><td class="ib-regular-odds">${outcomes.map(o => {
        let amount = Number(o.amount);
        if (o.type === "EMP") amount *= multiplier;
        if (o.type === "AP") amount = Math.min(Number(rules.maximumApPerDraw || 10), Math.ceil(amount * Math.sqrt(multiplier)));
        return `<span>${escapeHtml(prizeLabel(o.type, amount))} <strong>${number(o.chance)}%</strong></span>`;
      }).join("")}</td></tr>`;
    });
    return `<details class="ib-odds-details"><summary>View regular draw probabilities</summary>
      <p class="ib-muted">Quantities shown for ${number(depositAmount)} EMP. One prize per regular draw, maximum one regular draw per UTC day.</p>
      <div class="ib-odds-wrap"><table class="ib-odds-table ib-regular-odds-table"><thead><tr><th scope="col">Draw</th><th scope="col">Possible rewards and chances</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
    </details>`;
  }

  function renderSelectionPreview(config, amount) {
    const tier = config.premium?.tiers?.[amount];
    const count = Number(tier?.draws || 0);
    const multiplier = Number(amount) / Number(config.deposit?.minimumEmp || 1000);
    return `<div class="ib-tier-summary">
      <div><span>Regular draws</span><strong>${number(config.cycle?.totalDraws || 10)}</strong></div>
      <div><span>Regular EMP multiplier</span><strong>${number(multiplier)}×</strong></div>
      <div><span>Premium draws at maturity</span><strong>${number(count)}</strong></div>
    </div>
    ${count ? `<div class="ib-premium-summary"><strong>🏆 ${premiumLabel(count)} at maturity</strong>
      <p class="ib-muted">One reward per independent draw. Premium amounts are fixed, not multiplied. Early withdrawal forfeits all Premium Draws.</p>
      ${renderPremiumOdds(tier.outcomes)}</div>` :
      Object.keys(config.premium?.tiers || {}).length ? '<p class="ib-muted">Premium Draws are available with deposits of 7,500 EMP and above.</p>' : ""}
    ${renderRegularOdds(config, amount)}`;
  }

  function renderState(state) {
    bankState = state;
    const config = state.config || {};
    const enabled = Boolean(config.enabled);
    const deposit = config.deposit || {};
    const cycleConfig = config.cycle || {};
    const cycle = state.cycle;
    const active = state.activeCycle;
    const owner = isOwnerView();
    const allowed = Array.isArray(deposit.allowedAmounts)
      ? deposit.allowedAmounts
      : [1000, 2000, 3000, 4000, 5000];
    const premiumTiers = config.premium?.tiers || {};
    const readyPremiumDraws = Array.isArray(state.readyPremiumDraws) ? state.readyPremiumDraws : [];
    const currentPremium = state.currentPremium;
    const premiumEnabled = Object.keys(premiumTiers).length > 0;
    const totalDraws = Number(active?.total_draws || cycleConfig.totalDraws || 10);
    const used = Number(state.drawsConsumed || 0);
    const remaining = Number(state.drawsRemaining || 0);
    const progress = totalDraws ? Math.min(100, (used / totalDraws) * 100) : 0;
    const bankEmp = Number(state.balances?.bankEmp || 0);
    const liquidEmp = Number(state.balances?.liquidEmp || 0);
    const defaultAmount = allowed.includes(bankEmp) ? bankEmp : (allowed[0] || 1000);
    const canStart = enabled && owner && !active && !state.cooldownActive;
    const canDraw = enabled && owner && Boolean(state.todayDrawAvailable);
    const canWithdraw = owner && bankEmp > 0;

    let notice = "";
    if (!enabled) {
      notice = '<div class="ib-alert ib-alert-warning">The Imperial Bank is currently paused. New deposits and Treasury Draws are unavailable, but banked EMP can still be withdrawn.</div>';
    } else if (!owner) {
      notice = '<div class="ib-alert ib-alert-info">Visitor view: Imperial Bank actions are available only to the account owner.</div>';
    } else if (state.todayUsed && active) {
      notice = '<div class="ib-alert ib-alert-info">Today\'s Treasury Draw is complete. Your next draw becomes available after 00:00 UTC.</div>';
    } else if (!active && state.cooldownActive) {
      notice = `<div class="ib-alert ib-alert-warning">Regular draws have ended or were withdrawn. A new cycle can start after ${escapeHtml(formatDate(state.nextCycleAt))}.</div>`;
    }

    const premiumPanel = premiumEnabled && (currentPremium || readyPremiumDraws.length) ? `
      <div class="ib-card ib-premium-panel" style="margin-top:18px">
        <h3>🏅 Premium Treasury Draws</h3>
        ${currentPremium?.status === "WAITING" ? `<div class="ib-alert ib-alert-info"><strong>${premiumLabel(currentPremium.remaining)} locked</strong><br>Unlocks at ${escapeHtml(formatDate(currentPremium.endsAt))}. Early withdrawal forfeits all remaining Premium Draws.</div>
          <details class="ib-odds-details"><summary>View premium reward probabilities</summary>${renderPremiumOdds(currentPremium.outcomes)}</details>` : ""}
        ${currentPremium?.status === "FORFEITED" ? `<div class="ib-alert ib-alert-warning">${premiumLabel(currentPremium.total)} for the latest cycle forfeited by early withdrawal.</div>` : ""}
        ${currentPremium?.status === "CLAIMED" ? `<div class="ib-alert ib-alert-info">All ${premiumLabel(currentPremium.total)} for your latest cycle have been claimed.</div>` : ""}
        ${readyPremiumDraws.map(item => `<div class="ib-meta" style="margin-top:10px">
          <strong>${number(item.qualifyingEmp)} EMP cycle · ${premiumLabel(item.remaining)} ready</strong>
          Matured ${escapeHtml(formatDate(item.endsAt))} · ${number(item.ticketChance)}% Imperial Ticket chance per draw
          <details class="ib-odds-details"><summary>View premium reward probabilities</summary>${renderPremiumOdds(item.outcomes)}</details>
          <div class="ib-actions"><button type="button" class="ib-btn ib-btn-gold ib-premium-btn" data-cycle-id="${escapeHtml(item.cycleId)}" ${enabled && owner ? "" : "disabled"}>Claim ${premiumLabel(item.remaining)}</button></div>
        </div>`).join("")}
        <p class="ib-muted">Earned Premium Draws stay claimable after maturity, even after withdrawal or another cycle. Each draw awards one independent prize.</p>
      </div>` : "";

    // Current cycle actions and future deposit previews are separate.
    // The chooser is always visible, but an ongoing cycle cannot be replaced.
    const activeCycleBody = active
      ? `
        <h3>Active Treasury Cycle</h3>
        <div class="ib-muted">Your deposited EMP remains withdrawable at any time.</div>
        <div class="ib-progress"><span style="width:${progress}%"></span></div>
        <div class="ib-muted">${used} of ${totalDraws} regular draws consumed</div>
        <div class="ib-muted">Deposit: <strong>${number(active.qualifying_emp)} EMP</strong> · Regular EMP multiplier: <strong>${number(Number(active.qualifying_emp) / Number(deposit.minimumEmp || 1000))}×</strong>${currentPremium ? ` · ${premiumLabel(currentPremium.total)} at maturity` : ""}</div>
        <div class="ib-cycle-meta">
          <div class="ib-meta">Next draw<strong>${state.todayDrawAvailable ? `Draw #${number(state.nextDrawNumber)} available now` : "After 00:00 UTC"}</strong></div>
          <div class="ib-meta">Cycle ends<strong>${escapeHtml(formatDate(active.ends_at))}</strong></div>
        </div>
        <div class="ib-actions">
          <button id="ib-draw-btn" class="ib-btn ib-btn-gold" ${canDraw ? "" : "disabled"}>🎁 Make Treasury Draw</button>
          <button id="ib-withdraw-btn" class="ib-btn ib-btn-danger" ${canWithdraw ? "" : "disabled"}>Withdraw ${number(bankEmp)} EMP</button>
        </div>
        ${renderRegularOdds(config, active.qualifying_emp)}`
      : "";

    const cycleLocked = Boolean(active || state.cooldownActive);
    const cycleUnlocksAt = active?.ends_at || state.nextCycleAt || cycle?.ends_at;
    const depositBody = `
        <h3>${cycleLocked ? "Next Cycle — Deposit Options" : "Start a Treasury Cycle"}</h3>
        <div class="ib-muted">Choose a deposit to compare regular reward amounts, premium draws and reward probabilities. All tiers receive ten regular draws.</div>
        ${cycleLocked ? `<div class="ib-alert ib-alert-info"><strong>Preview only during the current cycle.</strong> You can compare every tier now. A new cycle cannot start until ${escapeHtml(formatDate(cycleUnlocksAt))}.</div>` : ""}
        <div class="ib-options" id="ib-deposit-options">
          ${allowed.map(amount => `<button type="button" class="ib-option${amount === defaultAmount ? " selected" : ""}" aria-pressed="${amount === defaultAmount}" data-amount="${Number(amount)}">${number(amount)} EMP${premiumTiers[amount] ? ` · ★${premiumTiers[amount].draws}` : ""}</button>`).join("")}
        </div>
        <div id="ib-deposit-preview">${renderSelectionPreview(config, defaultAmount)}</div>
        <div class="ib-muted">Available liquid balance: <strong>${number(liquidEmp)} EMP</strong></div>
        ${bankEmp ? '<div class="ib-muted">Reuse the banked deposit at renewal, or withdraw first to choose a different tier.</div>' : ""}
        <div class="ib-actions">
          <button id="ib-start-btn" class="ib-btn ib-btn-primary" data-amount="${Number(defaultAmount)}" ${canStart ? "" : "disabled"}>Start 14-Day Cycle</button>
          ${!active && canWithdraw ? `<button id="ib-withdraw-btn" class="ib-btn ib-btn-danger">Withdraw ${number(bankEmp)} EMP</button>` : ""}
        </div>`;

    setContent(`
      <div class="ib-hero">
        <h2>Imperial Bank</h2>
        <p>Temporarily place unused EMP in the Imperial Treasury and unlock 10 progressive reward draws across a 14-day UTC cycle.</p>
        <span class="ib-pill">Treasury Draws · 14-day UTC cycle</span>
      </div>
      ${notice}
      <div id="ib-action-message"></div>
      <div class="ib-grid">
        <div class="ib-stat"><div class="ib-stat-label">Liquid EMP</div><div class="ib-stat-value">${number(liquidEmp)}</div></div>
        <div class="ib-stat"><div class="ib-stat-label">Banked EMP</div><div class="ib-stat-value">${number(bankEmp)}</div></div>
        <div class="ib-stat"><div class="ib-stat-label">Regular Draws Remaining</div><div class="ib-stat-value">${active ? remaining : "--"}</div></div>
        <div class="ib-stat"><div class="ib-stat-label">Cycle Status</div><div class="ib-stat-value">${escapeHtml(active ? "Active" : state.cooldownActive ? "Cooldown" : "Ready")}</div></div>
      </div>
      ${activeCycleBody ? `<div class="ib-card ib-current-cycle" style="margin-bottom:18px">${activeCycleBody}</div>` : ""}
      <div class="ib-layout">
        <div class="ib-card">${depositBody}</div>
        <div class="ib-card">
          <h3>How it works</h3>
          <ul class="ib-rules">
            <li>Choose one of the listed EMP deposit amounts.</li>
            <li>Receive ${number(cycleConfig.totalDraws || 10)} draws across ${number(cycleConfig.durationUtcDays || 14)} UTC days.</li>
            <li>Maximum one regular draw per UTC day.</li>
            <li>Missed days do not add extra daily draws.</li>
            <li>Withdraw anytime. Early withdrawal forfeits unused regular draws and any unearned Premium Draws.</li>
            <li>The original 14-day window still controls when another cycle may begin.</li>
            ${premiumEnabled ? "<li>Premium draws: 7,500 and 10,000 EMP = 1; 20,000 EMP = 2; 30,000 EMP = 3.</li>" : ""}
          </ul>
        </div>
      </div>
      ${premiumPanel}
      <div class="ib-card ib-history">
        <h3>Recent Treasury Draws</h3>
        ${renderHistory(state.recentDraws)}
      </div>`);

    bindControls();
  }

  function showActionMessage(message, type = "info") {
    const box = document.getElementById("ib-action-message");
    if (!box) return;
    box.innerHTML = `<div class="ib-alert ib-alert-${type}">${escapeHtml(message)}</div>`;
  }

  function setButtonsDisabled(disabled) {
    document
      .querySelectorAll("#imperial-bank-content button")
      .forEach((button) => (button.disabled = disabled));
  }

  async function postAction(action, body = {}) {
    if (requestInProgress) return null;
    const username = getViewedUsername();
    const actor = getLoggedInUsername();
    if (!username || !actor || username !== actor) {
      throw new Error("Only the logged-in account owner can use Imperial Bank actions.");
    }

    requestInProgress = true;
    setButtonsDisabled(true);
    try {
      const response = await fetch(
        `${getApiBase()}/player/${encodeURIComponent(username)}/imperial-bank/${action}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-mde-actor": actor,
          },
          body: JSON.stringify({ username, ...body }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || `Imperial Bank ${action} failed.`);
      }
      return data;
    } finally {
      requestInProgress = false;
    }
  }

  async function startCycle(amount) {
    if (!bankState?.config?.enabled || !isOwnerView() || bankState.activeCycle || bankState.cooldownActive) return;
    const count = Number(bankState?.config?.premium?.tiers?.[amount]?.draws || 0);
    const premiumNote = count ? ` Your ${premiumLabel(count)} ${count === 1 ? "unlocks" : "unlock"} at maturity and ${count === 1 ? "is" : "are"} forfeited if you withdraw early.` : "";
    if (!window.confirm(`Deposit ${number(amount)} EMP and start a 14-day Treasury Cycle?${premiumNote}`)) return;
    try {
      showActionMessage("Starting your Treasury Cycle...");
      await postAction("start", { amount: Number(amount) });
      await loadImperialBankState();
      showActionMessage(`Treasury Cycle started with ${number(amount)} EMP.`, "info");
    } catch (error) {
      if (bankState) renderState(bankState);
      showActionMessage(error.message || "Unable to start Treasury Cycle.", "error");
    }
  }

  async function makeDraw() {
    try {
      showActionMessage("Opening the Imperial Treasury...");
      const result = await postAction("draw");
      await loadImperialBankState();
      const label = result?.draw?.reward_label || result?.reward?.type || "Treasury Draw complete";
      showActionMessage(`🎉 ${label}`, "info");
    } catch (error) {
      if (bankState) renderState(bankState);
      showActionMessage(error.message || "Treasury Draw failed.", "error");
    }
  }

  async function claimPremium(cycleId) {
    try {
      showActionMessage("Opening your Premium Treasury Draws...");
      const result = await postAction("draw", { premiumCycleId: cycleId });
      if (!result) return;
      await loadImperialBankState();
      const draws = Array.isArray(result.draws) ? result.draws : [result.draw].filter(Boolean);
      showActionMessage(`🎉 ${draws.map(draw => draw.reward_label).join(" · ") || "Premium Draws complete"}`, "info");
    } catch (error) {
      if (bankState) renderState(bankState);
      showActionMessage(error.message || "Premium Draw failed.", "error");
    }
  }

  async function withdraw() {
    const bankEmp = Number(bankState?.balances?.bankEmp || 0);
    const remaining = Number(bankState?.drawsRemaining || 0);
    const waitingPremium = bankState?.currentPremium?.status === "WAITING";
    const warnings = [];
    if (remaining > 0) warnings.push(`Your remaining ${remaining} regular Treasury Draw${remaining === 1 ? "" : "s"} will be permanently forfeited.`);
    if (waitingPremium) warnings.push(`Your ${premiumLabel(bankState.currentPremium.remaining)} will also be permanently forfeited.`);
    const warning = `Withdraw ${number(bankEmp)} EMP from the Imperial Bank? ${warnings.join(" ")}`;
    if (!window.confirm(warning)) return;
    try {
      showActionMessage("Returning banked EMP to your liquid balance...");
      const result = await postAction("withdraw");
      await loadImperialBankState();
      showActionMessage(`${number(result.withdrawnEmp)} EMP withdrawn successfully.${result.forfeitedPremiumDraws ? ` ${premiumLabel(result.forfeitedPremiumDraws)} forfeited.` : ""}`, "info");
    } catch (error) {
      if (bankState) renderState(bankState);
      showActionMessage(error.message || "Withdrawal failed.", "error");
    }
  }

  function bindControls() {
    const optionButtons = document.querySelectorAll(".ib-option");
    const startButton = document.getElementById("ib-start-btn");
    optionButtons.forEach((button) => {
      button.addEventListener("click", () => {
        optionButtons.forEach((item) => {
          item.classList.remove("selected");
          item.setAttribute("aria-pressed", "false");
        });
        button.classList.add("selected");
        button.setAttribute("aria-pressed", "true");
        if (startButton) startButton.dataset.amount = button.dataset.amount;
        const preview = document.getElementById("ib-deposit-preview");
        if (preview && bankState) preview.innerHTML = renderSelectionPreview(bankState.config || {}, Number(button.dataset.amount));
      });
    });
    startButton?.addEventListener("click", () => {
      if (!startButton.disabled) startCycle(startButton.dataset.amount);
    });
    document.getElementById("ib-draw-btn")?.addEventListener("click", makeDraw);
    document.getElementById("ib-withdraw-btn")?.addEventListener("click", withdraw);
    document.querySelectorAll(".ib-premium-btn").forEach((button) => {
      button.addEventListener("click", () => claimPremium(button.dataset.cycleId));
    });
  }

  async function loadImperialBankState() {
    injectStyles();
    const username = getViewedUsername();
    if (!username) {
      renderError("Please connect your Hive account to access Imperial Bank.");
      return;
    }
    renderLoading();
    try {
      const response = await fetch(
        `${getApiBase()}/player/${encodeURIComponent(username)}/imperial-bank`,
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to load Imperial Bank.");
      }
      renderState(data);
    } catch (error) {
      console.error("Imperial Bank load failed:", error);
      renderError(error.message || "Failed to load Imperial Bank.");
    }
  }

  window.loadImperialBankState = loadImperialBankState;
})();

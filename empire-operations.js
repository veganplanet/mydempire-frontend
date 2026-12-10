function isEmpireOperationsVisitorMode() {
  const params = new URLSearchParams(window.location.search);

  const viewedUser = params.get("user") || params.get("view") || "";

  const loggedInUser =
    localStorage.getItem("hiveUsername") ||
    localStorage.getItem("mde_username") ||
    localStorage.getItem("username") ||
    "";

  if (!viewedUser || !loggedInUser) return false;

  return viewedUser.toLowerCase() !== loggedInUser.toLowerCase();
}
async function loadEmpireOperations() {
  const area = document.getElementById("operations-live-area");

  try {
    const params = new URLSearchParams(window.location.search);

    const username =
      params.get("user") || params.get("view") || getLoggedInUser();

    if (!area) return;

    if (!username) {
      area.innerHTML = `<p class="status-text">Please connect wallet to view Empire Operations.</p>`;
      return;
    }

    if (!area.innerHTML.trim()) {
      area.innerHTML = `<p class="status-text">Loading Empire Operations...</p>`;
    }

    const [configResponse, playerResponse] = await Promise.all([
      fetch(`${API_BASE}/empire-operations/config`),
      fetch(`${API_BASE}/player/${username}/empire-operations`),
    ]);

    const configData = await configResponse.json();
    const playerData = await playerResponse.json();
    console.log("EMPIRE OPERATIONS PLAYER DATA:", playerData);

    if (!configData.success || !playerData.success) {
      throw new Error("Failed to load operations data.");
    }

    renderEmpireOperations(area, configData.operations, playerData);
  } catch (err) {
    console.error("Failed to load Empire Operations:", err);
    if (area) {
      if (area) {
        console.warn("Empire Operations temporary refresh skipped.");
      }
    }
  }
}
function getEmpireOperationStatusText(operation) {
  if (!operation) return "Preparing operation report...";

  const type = String(operation.operation_type || "").toUpperCase();
  const result = String(operation.planned_result || "").toUpperCase();
  const seed = Number(operation.narrative_seed || 0);

  const startedAt = parseOperationTime(operation.started_at);
  const endsAt = parseOperationTime(operation.ends_at);
  const now = Date.now();

  let progress = 0;

  if (
    Number.isFinite(startedAt) &&
    Number.isFinite(endsAt) &&
    endsAt > startedAt
  ) {
    progress = (now - startedAt) / (endsAt - startedAt);
  }

  let stage = "early";
  if (progress >= 0.66) stage = "late";
  else if (progress >= 0.33) stage = "mid";

  const pools = {
    LOCAL_SUPPLY: [
      "Supply teams are preparing the local distribution route.",
      "Warehouse cargo is being loaded for dispatch.",
      "Initial buyers have confirmed local demand.",
      "Traffic conditions are affecting delivery speed.",
      "Fuel logistics are being adjusted across the route.",
      "Additional local buyers are reviewing the shipment.",
      "Warehouse coordination is stabilizing the operation.",
      "Final distribution checks are being completed.",
      "Contract settlement teams are preparing the final report.",
    ],

    REGIONAL_TRADE: [
      "Trade convoy has entered the regional commercial route.",
      "Transport teams are checking route conditions before expansion.",
      "Regional buyers are reviewing supply terms.",
      "Route inspections are influencing delivery speed.",
      "Commercial negotiations are active across regional markets.",
      "Weather and traffic conditions are affecting transport efficiency.",
      "A stronger buyer group is reviewing the trade offer.",
      "Regional warehouses are coordinating final movement.",
      "Trade partners are confirming delivery reports.",
      "Final regional trade settlement is being calculated.",
    ],

    IMPERIAL_EXPANSION: [
      "Imperial project office is preparing expansion documents.",
      "Strategic advisors are reviewing territory conditions.",
      "Industrial partners are entering early project discussions.",
      "Infrastructure teams are assessing expansion routes.",
      "Investor confidence is shifting as negotiations continue.",
      "Regional authorities are reviewing project clearance.",
      "A major industrial partner is evaluating the proposal.",
      "Expansion teams are adjusting logistics and capital allocation.",
      "Strategic contract terms are entering final review.",
      "Final expansion report is being prepared by the project office.",
    ],
  };

  const operationPool = pools[type];

  let selectedPool = ["Operation is progressing through its current phase."];

  if (Array.isArray(operationPool)) {
    selectedPool = operationPool;
  } else if (operationPool?.[stage]) {
    selectedPool = operationPool[stage];
  }

  const index = Math.min(
    selectedPool.length - 1,
    Math.floor(progress * selectedPool.length),
  );

  return selectedPool[index];
}
function parseOperationTime(raw) {
  if (!raw) return NaN;

  const text = String(raw).trim();

  // If backend already sends timezone info, use it directly.
  if (text.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(text)) {
    return new Date(text).getTime();
  }

  // Render/Postgres timestamps should be treated as UTC.
  return new Date(`${text.replace(" ", "T")}Z`).getTime();
}

function getOperationCountdown(endsAtRaw) {
  const endsAt = parseOperationTime(endsAtRaw);
  const now = Date.now();

  if (!Number.isFinite(endsAt)) return "--";

  const diffMs = endsAt - now;

  if (diffMs <= 0) return "Ready to collect";

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}h ${minutes}m ${seconds}s`;
}
function getFulfillmentLabel(operationType) {
  const type = String(operationType || "")
    .trim()
    .toUpperCase();

  if (type === "LOCAL_SUPPLY") return "Local Factory Fulfillment";
  if (type === "REGIONAL_TRADE") return "Regional Factory Fulfillment";
  if (type === "IMPERIAL_EXPANSION") return "Grand Factory Fulfillment";

  return "Factory Fulfillment";
}

function getFulfillmentCooldownCountdown(endsAtRaw) {
  if (!endsAtRaw) return "--";

  const safeEndsAtRaw = String(endsAtRaw).endsWith("Z")
    ? endsAtRaw
    : `${endsAtRaw}Z`;

  const endsAt = new Date(safeEndsAtRaw).getTime();
  const now = Date.now();

  if (!Number.isFinite(endsAt)) return "--";

  const diffMs = endsAt - now;

  if (diffMs <= 0) return "Available now";

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}h ${minutes}m ${seconds}s`;
}
function startEmpireOperationsCountdownTicker() {
  clearInterval(empireOperationsCountdownInterval);

  empireOperationsCountdownInterval = setInterval(() => {
    const countdownEl = document.getElementById("active-operation-countdown");

    if (!countdownEl) return;

    const endsAt = countdownEl.dataset.endsAt;
    const countdownText = getOperationCountdown(endsAt);

    countdownEl.textContent = `Time Remaining: ${countdownText}`;

    if (countdownText === "Ready to collect") {
      clearInterval(empireOperationsCountdownInterval);

      setTimeout(() => {
        loadEmpireOperations();
      }, 1200);
    }
  }, 1000);
}

function renderEmpireOperations(area, operations, playerData) {
  const activeOperation = playerData.activeOperation;
  const industrialAuthority = Number(playerData.industrialAuthority || 0);
  const fulfillmentCooldown = playerData.fulfillmentCooldown || {
    active: false,
    cooldownEndsAt: null,
    lastCompletedType: null,
  };

  const iaRewards = [
    { ia: 50, reward: "50 EMP" },
    { ia: 100, reward: "120 EMP" },
    { ia: 200, reward: "L1 Frontier" },
    { ia: 400, reward: "L2 Estate" },
    { ia: 800, reward: "L3 Industrial Zone" },
  ];

  let html = `
  
  <div
    style="
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:16px;
      flex-wrap:wrap;
      margin:14px 0 18px;
      padding:14px 18px;
      border-radius:18px;
      background:linear-gradient(135deg,#eff6ff 0%,#f8fafc 55%,#fff7ed 100%);
      border:1px solid #dbeafe;
      box-shadow:0 10px 24px rgba(15,23,42,0.06);
    "
  >
    <div style="font-weight:900; color:#0f172a;">
      ⚡ ${Number(playerData.currentEP || 0).toFixed(2)} EP/day
    </div>

    <div style="font-weight:800; color:#334155;">
      EMP: ${Number(playerData.empBalance || 0).toLocaleString()}
    </div>
<div style="font-weight:900; color:#0f172a;">
  🏭 IA: ${Number(playerData.industrialAuthority || 0).toFixed(1)} / 800
</div>
    <div style="color:#dc2626; font-weight:800;">
  📜 Hold 1 Founder WRIT and reach Industrial Authority rewards 5% faster.
</div>
    <a
      href="#"
      onclick="openEmpireOperationJackpotWinners(); return false;"
      style="display:inline-flex; align-items:center; gap:7px; padding:9px 14px; border-radius:999px; background:#fff; border:1px solid #fbbf24; color:#92400e; font-weight:900; text-decoration:none; box-shadow:0 4px 10px rgba(146,64,14,0.08);"
    >🏆 Jackpot Winners</a>
  </div>
  ${
    fulfillmentCooldown.active
      ? `
  <div
    id="factory-fulfillment-cooldown-box"
    data-cooldown-ends-at="${fulfillmentCooldown.cooldownEndsAt || ""}"
    style="
      margin:14px 0 18px;
      padding:16px 18px;
      border-radius:18px;
      background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 100%);
      border:1px solid #fdba74;
      color:#9a3412;
      font-weight:900;
      box-shadow:0 10px 24px rgba(251,146,60,0.12);
    "
  >
    ⏳ Factory Fulfillment cooldown active<br>
    <span style="font-weight:800;">
      Last completed: ${getFulfillmentLabel(fulfillmentCooldown.lastCompletedType)}
    </span><br>
    <span id="factory-fulfillment-cooldown-timer">
      Available again in: ${getFulfillmentCooldownCountdown(fulfillmentCooldown.cooldownEndsAt)}
    </span>
  </div>
`
      : `
 
`
  }
  <div style="margin:10px 18px 18px;">
  <div
    style="
      height:18px;
      background:#e2e8f0;
      border-radius:999px;
      overflow:hidden;
      border:1px solid #cbd5e1;
    "
  >
    <div
      style="
        height:100%;
        width:${industrialAuthority > 0 ? Math.max(Math.min((industrialAuthority / 800) * 100, 100), 1) : 0}%;
        background:linear-gradient(90deg,#f59e0b,#facc15);
        box-shadow:0 0 18px rgba(251,191,36,0.75);
        border-radius:999px;
      "
    ></div>
  </div>
</div>
    

  <div
    style="
      margin-top:6px;
      display:flex;
gap:10px;
flex-wrap:wrap;
margin-top:10px;
    "
  >
    <div
  style="
    display:flex;
flex-wrap:wrap;
justify-content:flex-start;
gap:12px;
    margin-top:14px;
    font-size:11px;
    font-weight:900;
    color:#b45309;
  "
>
  <span style="padding:4px 0;">50 IA → +50 EMP
<br>
<button
  onclick="claimIAReward(50)"
style="display:${industrialAuthority >= 50 ? "inline-block" : "none"}";
  style="
    margin-top:4px;
    padding:4px 10px;
    border:none;
    border-radius:999px;
    background:#f59e0b;
    color:white;
    font-size:11px;
    font-weight:800;
    cursor:pointer;
  "
>
  Claim
</button></span>
<span style="padding:4px 0;">
  100 IA → +120 EMP
  <br>
  <button
    onclick="claimIAReward(100)"
    style="display:${industrialAuthority >= 100 ? "inline-block" : "none"};
      margin-top:4px;
      padding:4px 10px;
      border:none;
      border-radius:999px;
      background:#f59e0b;
      color:white;
      font-size:11px;
      font-weight:800;
      cursor:pointer;
    "
  >
    Claim
  </button>
</span>
<span style="padding:4px 0;">
  200 IA → L1 Frontier
  <br>
  <button
    onclick="claimIAReward(200)"
    style="display:${industrialAuthority >= 200 ? "inline-block" : "none"};
      margin-top:4px;
      padding:4px 10px;
      border:none;
      border-radius:999px;
      background:#f59e0b;
      color:white;
      font-size:11px;
      font-weight:800;
      cursor:pointer;
    "
  >
    Claim
  </button>
</span>

<span style="padding:4px 0;">
  400 IA → L2 Estate
  <br>
  <button
    onclick="claimIAReward(400)"
    style="display:${industrialAuthority >= 400 ? "inline-block" : "none"};
      margin-top:4px;
      padding:4px 10px;
      border:none;
      border-radius:999px;
      background:#f59e0b;
      color:white;
      font-size:11px;
      font-weight:800;
      cursor:pointer;
    "
  >
    Claim
  </button>
</span>

<span style="padding:4px 0;">
  800 IA → L3 Industrial Zone
  <br>
  <button
    onclick="claimIAReward(800)"
    style="display:${industrialAuthority >= 800 ? "inline-block" : "none"};
      margin-top:4px;
      padding:4px 10px;
      border:none;
      border-radius:999px;
      background:#f59e0b;
      color:white;
      font-size:11px;
      font-weight:800;
      cursor:pointer;
    "
  >
    Claim
  </button>
</span>
</div>
  </div>

  <div style="margin-top:6px; font-size:12px; color:#64748b; font-weight:700;">
    Claiming any IA reward resets IA back to 0.
    
    <div style="margin-top:4px; font-size:12px; color:#64748b; font-weight:700;">
  IA (Industrial Authority) is earned by completing Empire Operations.
</div>

<div style="margin-top:4px; font-size:12px; color:#64748b;">
  Local Supply gives +1 IA, Regional Trade +2 IA, and Imperial Expansion +3 IA.
</div>

<div style="margin-top:4px; font-size:12px; color:#64748b;">
  Additional IA bonus based on EP/day:
  100+ EP/day = +0.5 IA,
  250+ EP/day = +1 IA,
  500+ EP/day = +1.5 IA.
</div>

<div style="margin-top:4px; margin-bottom:18px; font-size:12px; color:#64748b;">
  Normally, only the first 2 Local Supply operations completed each UTC day count toward IA progression. Extra IA can be earned when you are within 10 IA of a land milestone (200, 400, or 800).
</div>
  </div>
</div>
`;

  if (activeOperation) {
    console.log("ACTIVE OPERATION TIME CHECK:", {
      started_at: activeOperation.started_at,
      ends_at: activeOperation.ends_at,
      countdown: getOperationCountdown(activeOperation.ends_at),
    });

    html += `
    <div
      class="summary-card operation-active-card"
      style="
        margin-bottom:22px;
        border:2px solid #f59e0b;
        padding:28px;
        max-width:1180px;
margin-left:auto;
margin-right:auto;
      "
    >
      <div
        style="
          display:grid;
          grid-template-columns: 1fr 320px;
          gap:24px;
          align-items:center;
        "
      >
        <div>
          <div class="summary-label">🏭 Active Operation</div>

          <div class="summary-value">
            ${activeOperation.operation_type.replaceAll("_", " ")}
          </div>

          <div class="summary-sub">
            Budget: ${activeOperation.emp_committed} EMP
          </div>

          <div
            class="summary-sub"
            style="
              margin-top:14px;
              padding:12px 14px;
              background:#fff7ed;
              border:1px solid #fdba74;
              border-radius:14px;
              color:#9a3412;
              font-weight:700;
              line-height:1.5;
            "
          >
            📡 ${getEmpireOperationStatusText(activeOperation)}
          </div>

          <div
            class="summary-sub"
            style="
              margin-top:14px;
              
              color:#64748b;
              font-style:italic;
            "
          >
            📡 Monitor your operation regularly for live operation updates.
          </div>
        </div>

        <div
          style="
            background:linear-gradient(180deg,#eff6ff 0%,#dbeafe 100%);
            border:1px solid #bfdbfe;
            border-radius:20px;
            padding:20px;
            text-align:center;
            box-shadow:0 12px 28px rgba(37,99,235,0.14);
          "
        >
          <div
            id="active-operation-countdown"
            data-ends-at="${activeOperation.ends_at}"
            style="
              display:inline-flex;
              align-items:center;
              justify-content:center;
              padding:10px 14px;
              border-radius:999px;
              background:#ffffff;
              border:1px solid #bfdbfe;
              color:#1d4ed8;
              font-weight:900;
              margin-bottom:16px;
            "
          >
            Time Remaining: ${getOperationCountdown(activeOperation.ends_at)}
          </div>

          <button
            class="primary-button"
            style="
              width:100%;
              padding:13px 18px;
              border-radius:16px;
              font-weight:900;
            "
            onclick="collectEmpireOperation(${activeOperation.id})"
          >
            Collect Operation Report
          </button>
        </div>
      </div>
    </div>
  `;
  }
  html += `
<div class="empire-ops-intel-card">

  <div class="empire-ops-intel-top">
    <div class="empire-ops-intel-icon">◆</div>
    <div>
      <div class="empire-ops-intel-kicker">OPERATIONS INTELLIGENCE</div>
      <div class="empire-ops-intel-title">Big contracts can open bigger doors</div>
    </div>
  </div>

  <div class="empire-ops-intel-body">
    Every operation is a business move. Most contracts return standard EMP revenue,
    but strong operations may uncover valuable expansion opportunities.
  </div>

  <div class="empire-ops-intel-grid">
    <div class="empire-ops-intel-chip green">
      Supply access
    </div>
    <div class="empire-ops-intel-chip yellow">
      Trade expansion
    </div>
    <div class="empire-ops-intel-chip orange">
      Rare territory growth
    </div>
  </div>

  <div class="empire-ops-intel-note">
    The bigger the contract, the greater the chance your empire discovers something beyond normal revenue.
  </div>

</div>
`;
  html += `<div class="summary-grid">`;

  Object.entries(operations).forEach(([key, operation]) => {
    const unlocked = Number(playerData.currentEP || 0) >= operation.requiredEP;

    const operationCardBackground =
      key === "LOCAL_SUPPLY"
        ? "linear-gradient(180deg,#f0fdf4 0%,#ffffff 100%)"
        : key === "REGIONAL_TRADE"
          ? "linear-gradient(180deg,#fefce8 0%,#ffffff 100%)"
          : "linear-gradient(180deg,#fff7ed 0%,#ffffff 100%)";

    html += `
  <div
    class="summary-card"
    style="
      background:${operationCardBackground} !important;
    "
  >

        <div class="summary-label">
          ⚙️ ${operation.label}
        </div>

        <div class="summary-sub">
          Required EP/day: ${operation.requiredEP}
        </div>

        <div class="summary-sub">
          Duration: ${operation.durationHours} Hours
        </div>

        <div class="summary-sub">
          Risk Profile:
<span style="
  color:
    ${
      operation.risk === "LOW"
        ? "#16a34a"
        : operation.risk === "MODERATE"
          ? "#ca8a04"
          : "#ea580c"
    };
  font-weight:800;
">
   ${operation.risk}
</span>
        </div>

        ${renderOperationOdds(operation, key)}

        <div class="summary-sub" style="margin-top:10px;">
          Fixed Operation Budget
        </div>
        <div
          style="
            margin-top:6px;
            padding:11px 14px;
            border-radius:12px;
            background:#f8fafc;
            border:1px solid #e2e8f0;
            color:#0f172a;
            font-size:18px;
            font-weight:900;
          "
        >
          ${Number(operation.budgets[0] || 0).toLocaleString()} EMP
        </div>

        <button
          class="primary-button"
          style="margin-top:12px; width:100%;"
          onclick="startEmpireOperation('${key}', ${Number(operation.budgets[0] || 0)})"
          ${!unlocked || activeOperation ? "disabled" : ""}
        >
          ${
            activeOperation
              ? "Operation Running"
              : !unlocked
                ? `Requires ${operation.requiredEP} EP/day`
                : "Start Operation"
          }
        </button>

      </div>
    `;
  });

  html += `</div>`;

  const history = Array.isArray(playerData.history) ? playerData.history : [];
  const completedHistory = history.filter((op) => op.status === "COMPLETED");

  if (completedHistory.length > 0) {
    html += `
    <div class="summary-card" style="margin-top:18px;">
      <div class="summary-label">Recent Operation Reports</div>

      <div
        style="
          margin-top:12px;
          max-height:260px;
          overflow-y:auto;
          display:flex;
          flex-direction:column;
          gap:8px;
          padding-right:6px;
        "
      >
        ${completedHistory
          .map((op) => {
            const opType = String(op.operation_type || "").toUpperCase();

            const historyTheme = opType.includes("LOCAL")
              ? {
                  bg: "#ecfdf5",
                  border: "#86efac",
                  color: "#15803d",
                }
              : opType.includes("REGIONAL")
                ? {
                    bg: "#fffbeb",
                    border: "#fde68a",
                    color: "#ca8a04",
                  }
                : {
                    bg: "#fff7ed",
                    border: "#fdba74",
                    color: "#ea580c",
                  };

            return `
      <div
        style="
          display:grid;
          grid-template-columns: 1.3fr 1fr 1fr 1fr 1.2fr;
          gap:12px;
          align-items:center;
          padding:10px 12px;
          border:1px solid ${historyTheme.border};
          border-radius:12px;
          background:${historyTheme.bg};
          font-size:14px;
        "
      >
        <strong style="color:${historyTheme.color};">
          ${String(op.operation_type || "").replaceAll("_", " ")}
        </strong>
        <span>Result: ${op.result || "Completed"}</span>
        <span>Revenue: ${Number(op.reward_emp || 0)} EMP</span>
        <span>Budget: ${Number(op.emp_committed || 0)} EMP</span>
        <div>
  ${new Date(op.completed_at).toLocaleString()}
</div>
      </div>
    `;
          })
          .join("")}
      </div>
    </div>
  `;
  }

  html += `
  <div
    id="empire-operation-jackpot-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="empire-operation-jackpot-title"
    aria-hidden="true"
    onclick="if (event.target === this) closeEmpireOperationJackpotWinners();"
    style="display:none; position:fixed; inset:0; z-index:10050; align-items:center; justify-content:center; padding:18px; background:rgba(15,23,42,0.58);"
  >
    <div style="width:min(100%,1050px); max-height:85vh; display:flex; flex-direction:column; overflow:hidden; border-radius:20px; background:#fff; box-shadow:0 24px 70px rgba(15,23,42,0.28);">
      <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:16px; padding:20px 22px; border-bottom:1px solid #e2e8f0; background:linear-gradient(135deg,#fffbeb,#fff7ed);">
        <div>
          <div id="empire-operation-jackpot-title" style="font-size:20px; font-weight:900; color:#0f172a;">🏆 Empire Operations Records</div>
          <div style="margin-top:5px; font-size:13px; color:#64748b;">Jackpot awards, redeemed IA milestones, and all-time operation totals. Dates are shown in UTC.</div>
        </div>
        <button type="button" onclick="closeEmpireOperationJackpotWinners()" aria-label="Close winners history" style="border:0; border-radius:10px; padding:8px 12px; background:#fff; color:#334155; font-size:20px; font-weight:800; cursor:pointer;">×</button>
      </div>
      <div id="empire-operation-jackpot-content" style="padding:18px 22px 22px; overflow:auto;">
        <p style="margin:0; color:#64748b;">Loading winner history…</p>
      </div>
    </div>
  </div>
`;

  // Keep the dialog outside the refreshed section so its scroll position survives.
  const existingJackpotModal = document.getElementById("empire-operation-jackpot-modal");
  if (existingJackpotModal && area.contains(existingJackpotModal)) {
    document.body.appendChild(existingJackpotModal);
  }
  area.innerHTML = html;
  const newJackpotModal = area.querySelector("#empire-operation-jackpot-modal");
  if (newJackpotModal) {
    if (existingJackpotModal) newJackpotModal.remove();
    else document.body.appendChild(newJackpotModal);
  }

  if (fulfillmentCooldown.active) {
    const startButtons = area.querySelectorAll("button");

    startButtons.forEach((btn) => {
      const text = String(btn.textContent || "").toLowerCase();

      if (
        text.includes("start") ||
        text.includes("fulfillment") ||
        text.includes("contract")
      ) {
        btn.disabled = true;
        btn.style.opacity = "0.55";
        btn.style.cursor = "not-allowed";
      }
    });
  }
  if (isEmpireOperationsVisitorMode()) {
    area.querySelectorAll("button").forEach((btn) => {
      btn.disabled = true;
      btn.style.opacity = "0.55";
      btn.style.cursor = "not-allowed";
    });

    area.insertAdjacentHTML(
      "afterbegin",
      `
    <div class="status-text" style="margin-bottom:12px;">
      Viewing another empire. Empire Operations are visible in read-only mode.
    </div>
    `,
    );
  }
  startEmpireOperationsCountdownTicker();
}
const empireOperationOpenOdds = new Set();

function handleOperationOddsToggle(detailsElement) {
  const operationKey = detailsElement?.dataset?.operationOdds;

  if (!operationKey || operationKey === "undefined") return;

  if (detailsElement.open) {
    empireOperationOpenOdds.add(operationKey);
  } else {
    empireOperationOpenOdds.delete(operationKey);
  }
}
function formatOperationChance(value) {
  const number = Number(value || 0);

  if (Number.isInteger(number)) {
    return `${number}%`;
  }

  return `${number.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
}

function renderOperationOdds(operation, operationKey) {
  const summary = operation?.oddsSummary || {};
  const outcomes = Array.isArray(operation?.outcomes)
    ? operation.outcomes
    : [];

  if (!outcomes.length) return "";

  const getOutcomeColor = (type) => {
    if (type === "JACKPOT") return "#7c3aed";
    if (type === "PROFIT") return "#15803d";
    if (type === "BREAK_EVEN") return "#0369a1";
    return "#c2410c";
  };

  const getOutcomeBackground = (type) => {
    if (type === "JACKPOT") return "#f5f3ff";
    if (type === "PROFIT") return "#f0fdf4";
    if (type === "BREAK_EVEN") return "#f0f9ff";
    return "#fff7ed";
  };

  return `
    <details
      data-operation-odds="${operationKey}"
      ${empireOperationOpenOdds.has(operationKey) ? "open" : ""}
      ontoggle="handleOperationOddsToggle(this)"
  style="
        margin-top:12px;
        border:1px solid #dbeafe;
        border-radius:12px;
        background:#ffffff;
        overflow:hidden;
      "
    >
      <summary
        style="
          padding:11px 12px;
          cursor:pointer;
          font-size:13px;
          font-weight:900;
          color:#1e3a8a;
          background:#eff6ff;
          user-select:none;
        "
      >
        📊 View Risk & Reward Odds
      </summary>

      <div style="padding:12px;">
        <div
          style="
            display:grid;
            grid-template-columns:repeat(2,minmax(0,1fr));
            gap:7px;
            margin-bottom:12px;
          "
        >
          <div
            style="
              padding:8px;
              border-radius:9px;
              background:#f5f3ff;
              color:#7c3aed;
              font-size:11px;
              font-weight:900;
            "
          >
            🎁 Jackpot: ${formatOperationChance(summary.jackpot)}
          </div>

          <div
            style="
              padding:8px;
              border-radius:9px;
              background:#f0fdf4;
              color:#15803d;
              font-size:11px;
              font-weight:900;
            "
          >
            📈 Profit: ${formatOperationChance(summary.profit)}
          </div>

          <div
            style="
              padding:8px;
              border-radius:9px;
              background:#f0f9ff;
              color:#0369a1;
              font-size:11px;
              font-weight:900;
            "
          >
            ⚖️ Break-even: ${formatOperationChance(summary.breakEven)}
          </div>

          <div
            style="
              padding:8px;
              border-radius:9px;
              background:#fff7ed;
              color:#c2410c;
              font-size:11px;
              font-weight:900;
            "
          >
            📉 EMP Loss: ${formatOperationChance(summary.loss)}
          </div>
        </div>

        <div
          style="
            display:flex;
            flex-direction:column;
            gap:6px;
          "
        >
          ${outcomes
            .map(
              (outcome) => `
                <div
                  style="
                    display:grid;
                    grid-template-columns:minmax(0,1.4fr) 58px minmax(90px,1fr);
                    gap:7px;
                    align-items:center;
                    padding:8px;
                    border-radius:9px;
                    background:${getOutcomeBackground(outcome.type)};
                    color:${getOutcomeColor(outcome.type)};
                    font-size:11px;
                    font-weight:800;
                  "
                >
                  <span>${outcome.label}</span>

                  <span style="text-align:center;">
                    ${formatOperationChance(outcome.chance)}
                  </span>

                  <span style="text-align:right;">
                    ${outcome.reward}
                  </span>
                </div>
              `,
            )
            .join("")}
        </div>

        <div
          style="
            margin-top:10px;
            font-size:10px;
            line-height:1.45;
            color:#64748b;
            font-weight:700;
          "
        >
          Each operation is calculated independently. Previous results do not
          increase or decrease the chance of the next result.
        </div>
      </div>
    </details>
  `;
}
async function startEmpireOperation(operationType, fixedBudget) {
  const params = new URLSearchParams(window.location.search);

  const username =
    params.get("user") || params.get("view") || getLoggedInUser();

  if (!username) {
    showEmpirePopup(
      "⚠️ Wallet Required",
      "Please connect wallet first.",
      "error",
    );
    return;
  }

  const budget = Number(fixedBudget || 0);

  if (!budget) {
    showEmpirePopup(
      "⚠️ Operation Budget Missing",
      "The fixed budget for this operation is unavailable. Please refresh and try again.",
      "error",
    );
    return;
  }

  const confirmed = confirm(
    `Start this operation with ${budget} EMP operational budget?`,
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`${API_BASE}/empire-operations/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-mde-actor": username,
      },
      body: JSON.stringify({
        username,
        operation_type: operationType,
        budget,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showEmpirePopup(
        "⚠️ Operation Failed",
        data.error || "Failed to start operation.",
        "error",
      );
      return;
    }

    showEmpirePopup(
      "✅ Operation Started",
      "Your industrial operation is now underway.",
      "success",
    );

    try {
      if (typeof loadDashboardSummary === "function") {
        await loadDashboardSummary();
      }

      if (typeof loadEmpireOperations === "function") {
        await loadEmpireOperations();
      }
    } catch (refreshErr) {
      console.warn("Refresh failed after operation start:", refreshErr);
    }
  } catch (err) {
    console.error("Start Empire Operation request failed:", err);

    console.error("Empire operation refresh error:", err);
  }
}
async function claimIAReward(requiredIA) {
  const username = getLoggedInUser();

  if (!username) {
    showEmpirePopup(
      "⚠️ Wallet Required",
      "Please connect wallet first.",
      "error",
    );
    return;
  }

  const confirmed = confirm(
    `Claim this IA reward?\n\nThis will reset your Industrial Authority to 0.`,
  );

  if (!confirmed) return;

  try {
    const response = await fetch(
      `${API_BASE}/empire-operations/claim-ia-reward`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-mde-actor": username,
        },
        body: JSON.stringify({
          username,
          required_ia: requiredIA,
        }),
      },
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Failed to claim IA reward.");
    }

    const rewardLabel = data.reward?.label || "Reward";

    showEmpirePopup(
      "🏆 IA Reward Claimed",
      `${rewardLabel} claimed successfully. IA reset to 0.`,
      "success",
    );

    if (typeof loadDashboardSummary === "function") {
      await loadDashboardSummary();
    }

    if (typeof loadEmpireOperations === "function") {
      await loadEmpireOperations();
    }
  } catch (err) {
    showEmpirePopup("❌ Claim Failed", err.message, "error");
  }
}
async function collectEmpireOperation(operationId) {
  const username = getLoggedInUser();

  if (!username) {
    showEmpirePopup(
      "⚠️ Wallet Required",
      "Please connect wallet first.",
      "error",
    );
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/empire-operations/collect`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-mde-actor": username,
      },
      body: JSON.stringify({
        username,
        operation_id: operationId,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showEmpirePopup(
        "⚠️ Collection Failed",
        data.error || "Failed to collect Empire Operation.",
        "error",
      );
      return;
    }

    const revenue = Number(
      data.outcome?.revenue || data.operation?.reward_emp || 0,
    );
    const result =
      data.outcome?.result || data.operation?.result || "Operation Completed";

    showEmpirePopup(
      "💰 Revenue Collected",
      `
<div style="font-size:20px;font-weight:700;margin-bottom:10px;">
  ${result}
</div>

${
  data.outcome?.jackpotLand || data.outcome?.jackpotBlueprint
    ? ""
    : `
<div style="font-size:18px;line-height:1.7;">
  <strong>${revenue} EMP</strong> has been added to your empire balance.
</div>
`
}

${
  data.outcome?.jackpotLand
    ? `
<div style="margin-top:12px; font-size:18px; font-weight:800; color:#f59e0b;">
  ${
    data.outcome?.jackpotLand
      ? `
<div style="margin-top:12px; font-size:18px; font-weight:800; color:#f59e0b;">
  🎁 Bonus Reward: ${data.outcome.jackpotLand} Land acquired
</div>
`
      : data.outcome?.jackpotBlueprint === true ||
          data.outcome?.result === "Industrial Discovery B1 Blueprint"
        ? `
<div style="margin-top:12px; font-size:18px; font-weight:800; color:#8b5cf6;">
  🎁 Bonus Reward: ${data.outcome.jackpotBlueprintTier || "Random B1 Blueprint"} acquired
</div>
`
        : ""
  }
</div>
`
    : ""
}
`,
      "success",
    );

    loadDashboardSummary().catch((refreshErr) => {
      console.warn(
        "Dashboard refresh failed after operation collect:",
        refreshErr,
      );
    });

    loadEmpireOperations().catch((refreshErr) => {
      console.warn(
        "Operations refresh failed after operation collect:",
        refreshErr,
      );
    });
  } catch (err) {
    console.error("Collect Empire Operation request failed:", err);

    console.error("Empire operation collection refresh error:", err);
  }
}

let empireOperationJackpotRefreshInterval = null;
let empireOperationJackpotIsLoading = false;

function closeEmpireOperationJackpotWinners() {
  const modal = document.getElementById("empire-operation-jackpot-modal");
  if (!modal) return;
  modal.style.display = "none";
  modal.setAttribute("aria-hidden", "true");
  document.removeEventListener("keydown", handleEmpireOperationWinnersKeydown);
  clearInterval(empireOperationJackpotRefreshInterval);
  empireOperationJackpotRefreshInterval = null;
}

function handleEmpireOperationWinnersKeydown(event) {
  if (event.key === "Escape") closeEmpireOperationJackpotWinners();
}

function appendOperationCountCard(container, label, count, accent) {
  const card = document.createElement("div");
  card.style.cssText = "padding:14px 15px; border:1px solid #e2e8f0; border-top:3px solid " + accent + "; border-radius:14px; background:#fff;";
  const heading = document.createElement("div");
  heading.textContent = label;
  heading.style.cssText = "font-size:11px; font-weight:900; color:#64748b; text-transform:uppercase; letter-spacing:.04em;";
  const value = document.createElement("div");
  value.textContent = Number(count || 0).toLocaleString();
  value.style.cssText = "margin-top:7px; font-size:23px; line-height:1; font-weight:900; color:#0f172a;";
  card.append(heading, value);
  container.appendChild(card);
}

async function loadEmpireOperationJackpotWinners() {
  const content = document.getElementById("empire-operation-jackpot-content");
  if (!content || empireOperationJackpotIsLoading) return;
  empireOperationJackpotIsLoading = true;

  const formatDateUTC = (raw) => {
    const timestamp = parseOperationTime(raw);
    if (!Number.isFinite(timestamp)) return "—";
    return new Date(timestamp).toLocaleString("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " UTC";
  };

  const appendTable = (headers, rows, minWidth = "600px") => {
    const scroll = document.createElement("div");
    scroll.style.cssText = "width:100%; overflow-x:auto; margin-bottom:20px;";
    const table = document.createElement("table");
    table.style.cssText = "width:100%; min-width:" + minWidth + "; border-collapse:collapse; text-align:left; font-size:13px;";
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    headers.forEach((label) => {
      const th = document.createElement("th");
      th.textContent = label;
      th.style.cssText = "padding:11px 10px; color:#475569; background:#f8fafc; border-bottom:1px solid #e2e8f0; font-weight:900; white-space:nowrap;";
      headerRow.appendChild(th);
    });

    thead.appendChild(headerRow);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");

    rows.forEach((values) => {
      const row = document.createElement("tr");
      row.style.borderBottom = "1px solid #e2e8f0";
      values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = String(value ?? "—");
        cell.style.cssText = "padding:12px 10px; color:#334155; white-space:nowrap;";
        if (index === 3) {
          cell.style.fontWeight = "900";
          cell.style.color = String(value || "").includes("Blueprint") ? "#7c3aed" : "#b45309";
        }
        row.appendChild(cell);
      });
      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    scroll.appendChild(table);
    content.appendChild(scroll);
  };

  const appendSectionHeading = (label) => {
    const heading = document.createElement("div");
    heading.textContent = label;
    heading.style.cssText = "margin:4px 0 9px; color:#334155; font-size:14px; font-weight:900;";
    content.appendChild(heading);
  };

  const appendEmptyMessage = (message) => {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = message;
    emptyMessage.style.cssText = "margin:0 0 20px; padding:16px; border-radius:12px; background:#f8fafc; color:#64748b; text-align:center;";
    content.appendChild(emptyMessage);
  };

  try {
    const response = await fetch(`${API_BASE}/empire-operations/jackpot-winners`, {
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.error || "Could not load operations history.");
    }

    const winners = Array.isArray(data.winners) ? data.winners : [];
    const milestoneRedemptions = Array.isArray(data.milestoneRedemptions)
      ? data.milestoneRedemptions
      : [];
    const counts = data.operationCounts || {};
    const scrollTop = content.scrollTop;
    const tableScrollPositions = Array.from(content.querySelectorAll("div > table"), (table) => table.parentElement.scrollLeft);
    content.replaceChildren();

    const summary = document.createElement("div");
    summary.style.cssText = "display:grid; grid-template-columns:repeat(auto-fit,minmax(145px,1fr)); gap:10px; margin-bottom:20px;";
    appendOperationCountCard(summary, "All Completed", data.totalCompletedOperations, "#64748b");
    appendOperationCountCard(summary, "Local Supply", counts.LOCAL_SUPPLY, "#22c55e");
    appendOperationCountCard(summary, "Regional Trade", counts.REGIONAL_TRADE, "#eab308");
    appendOperationCountCard(summary, "Imperial Expansion", counts.IMPERIAL_EXPANSION, "#f97316");

    const summaryLabel = document.createElement("div");
    summaryLabel.textContent = "Completed Operations · All Time";
    summaryLabel.style.cssText = "grid-column:1/-1; margin-bottom:-3px; color:#334155; font-size:13px; font-weight:900;";
    summary.prepend(summaryLabel);
    content.appendChild(summary);

    appendSectionHeading("Jackpot Winners");
    if (winners.length) {
      const winnerRows = winners.map((winner) => {
        const operationText = String(winner.operation_type || "")
          .replaceAll("_", " ")
          .toLowerCase()
          .replace(/\b\w/g, (character) => character.toUpperCase());
        return [
          formatDateUTC(winner.completed_at),
          winner.username || "—",
          operationText || "—",
          winner.reward_label || "—",
          Number(winner.emp_committed || 0).toLocaleString() + " EMP",
          winner.result || "Jackpot awarded",
        ];
      });
      appendTable(
        ["Date (UTC)", "Winner", "Operation", "Reward", "Budget", "Result"],
        winnerRows,
        "760px",
      );
    } else {
      appendEmptyMessage("No operation jackpot winners have been recorded yet.");
    }

    appendSectionHeading("IA Milestone Redemptions");
    if (milestoneRedemptions.length) {
      const redemptionRows = milestoneRedemptions.map((redemption) => [
        formatDateUTC(redemption.claimed_at),
        redemption.username || "—",
        Number(redemption.milestone_ia || 0).toLocaleString() + " IA",
        redemption.reward_label || "—",
      ]);
      appendTable(
        ["Redeemed (UTC)", "Player", "Milestone", "Reward"],
        redemptionRows,
        "520px",
      );
    } else {
      appendEmptyMessage("No IA milestone redemptions have been recorded yet.");
    }
    content.scrollTop = scrollTop;
    content.querySelectorAll("div > table").forEach((table, index) => {
      table.parentElement.scrollLeft = tableScrollPositions[index] || 0;
    });
  } catch (err) {
    console.error("Failed to load operation rewards history:", err);
    content.innerHTML = '<p style="margin:0; padding:14px; border-radius:12px; background:#fef2f2; color:#b91c1c;">Operations history could not be loaded. Please try again.</p>';
  } finally {
    empireOperationJackpotIsLoading = false;
  }
}

async function openEmpireOperationJackpotWinners() {
  const modal = document.getElementById("empire-operation-jackpot-modal");
  if (!modal) return;

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  document.addEventListener("keydown", handleEmpireOperationWinnersKeydown);

  clearInterval(empireOperationJackpotRefreshInterval);
  empireOperationJackpotRefreshInterval = setInterval(() => {
    if (modal.style.display === "flex") {
      loadEmpireOperationJackpotWinners();
    }
  }, 60000);
  await loadEmpireOperationJackpotWinners();
}

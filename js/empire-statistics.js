(function () {
  const root = document.getElementById('empire-statistics-content');
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = value => Number(value || 0).toLocaleString();
  const industries = ['FOOD', 'TEXTILE', 'PHARMA', 'CHEMICAL', 'SUPERMARKET'];
  const name = value => ({FOOD:'Food', TEXTILE:'Textile', PHARMA:'Pharma', CHEMICAL:'Chemical', SUPERMARKET:'Supermarket', UNKNOWN:'Unspecified'}[value] || value);
  function parseTier(value) {
    const raw = String(value || 'UNKNOWN').trim().toUpperCase();
    const match = raw.match(/^(?:(FOOD|TEXTILE|PHARMA|CHEMICAL|SUPERMARKET)_)?(B[1-5])$/);
    return match ? {industry:match[1] || 'UNKNOWN', tier:match[2]} : {industry:'UNKNOWN', tier:raw};
  }
  function matrix(rows, columns, getColumn, extraRow = null) {
    const groups = new Map();
    rows.forEach(row => {
      const parsed = parseTier(row.tier), column = getColumn(row, parsed);
      const cells = groups.get(parsed.industry) || {};
      cells[column] = (cells[column] || 0) + Number(row.total || 0);
      groups.set(parsed.industry, cells);
    });
    const extras = [...new Set([...groups.values()].flatMap(cells => Object.keys(cells)))].filter(x => !columns.includes(x)).sort();
    const allColumns = [...columns, ...extras];
    const labels = [...industries, ...[...groups.keys()].filter(x => !industries.includes(x))];
    const totals = Object.fromEntries(allColumns.map(c => [c, 0]));
    const body = labels.map(industry => {
      const cells = groups.get(industry) || {};
      let total = 0;
      allColumns.forEach(c => { const count = cells[c] || 0; totals[c] += count; total += count; });
      return `<tr><th scope="row">${esc(name(industry))}</th>${allColumns.map(c => `<td>${num(cells[c])}</td>`).join('')}<td class="es-total">${num(total)}</td></tr>` + (industry === "SUPERMARKET" && extraRow ? `<tr><th scope="row">${esc(extraRow.label)}</th>${allColumns.map(() => '<td>—</td>').join('')}<td class="es-total">${num(extraRow.total)}</td></tr>` : "");
    }).join('');
    const grand = Object.values(totals).reduce((a,b) => a+b, 0);
    return `<div class="es-scroll"><table class="es-table"><thead><tr><th scope="col">Industry</th>${allColumns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${body}</tbody><tfoot><tr><th scope="row">Total</th>${allColumns.map(c => `<td>${num(totals[c])}</td>`).join('')}<td>${num(grand)}</td></tr></tfoot></table></div>`;
  }
  async function loadHiveWalletBalances() {
    const status = document.getElementById('es-hive-updated');
    try {
      const response = await fetch(apiUrl('/game/hive-wallet-balances'));
      if (!response.ok) throw new Error('Unavailable');
      const data = await response.json();
      for (const account of ['mydempire-vault', 'mydempire-reward', 'mydempire-dao']) {
        const el = document.getElementById('es-hive-' + account);
        const value = data.wallets?.[account];
        if (el) el.textContent = value != null && Number.isFinite(Number(value)) ? Number(value).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3}) + ' HIVE' : 'Unavailable';
      }
      if (status) status.textContent = 'Wallet balances checked: ' + new Date(data.updatedAt).toLocaleString();
    } catch (_) {
      ['mydempire-vault', 'mydempire-reward', 'mydempire-dao'].forEach(account => {
        const el = document.getElementById('es-hive-' + account);
        if (el) el.textContent = 'Unavailable';
      });
      if (status) status.textContent = 'Unable to load wallet balances. Please try again.';
    }
  }
  function movementHtml(movement, key) {
    if (!movement || movement[key] == null || !Number.isFinite(Number(movement[key]))) {
      return '<div class="es-movement es-neutral">24h history unavailable</div>';
    }
    const amount = Math.round(Number(movement[key]) * 1000) / 1000;
    if (amount === 0) return '<div class="es-movement es-neutral">— No change · ~24h</div>';
    const direction = amount > 0 ? 'es-up' : 'es-down';
    const arrow = amount > 0 ? '▲' : '▼';
    return `<div class="es-movement ${direction}" title="Compared with ${esc(new Date(movement.since).toLocaleString())}">${arrow} ${num(Math.abs(amount))} EMP · ~24h</div>`;
  }
  window.loadEmpireStatistics = async function () {
    root.textContent = 'Loading empire statistics…';
    try {
      const response = await fetch(apiUrl('/game/empire-statistics'));
      if (!response.ok) throw new Error('Request failed');
      const data = await response.json();
      const factories = data.factories || [], allBlueprints = data.blueprints || [], lands = data.lands || [];
      const landSummary = data.land_summary || {};
      const mintBlueprints = allBlueprints.filter(x => String(x.tier).toUpperCase() === 'IMPERIAL_MINT').reduce((sum, x) => sum + Number(x.total || 0), 0);
      const blueprints = allBlueprints.filter(x => String(x.tier).toUpperCase() !== 'IMPERIAL_MINT');
      const totalFactories = factories.reduce((n, x) => n + Number(x.total || 0), 0);
      const totalBlueprints = allBlueprints.reduce((n, x) => n + Number(x.total || 0), 0);
      root.innerHTML = `<style>
        #empire-statistics-content { color:#172b4d; }
        .es-updated { color:#64748b; font-size:12px; margin:0 0 10px; }
        .es-summary { display:flex; flex-wrap:wrap; justify-content:center; gap:9px; margin-bottom:14px; }
        .es-stat { flex:0 1 160px; min-width:0; box-sizing:border-box; background:#fff; border:1px solid #dbe5f3; border-radius:11px; padding:10px 12px; box-shadow:0 2px 8px rgba(30,64,175,.05); }
        .es-stat:nth-child(7n+1) { background:linear-gradient(135deg,#eef4ff,#dceaff); border-color:#bdd4ff; }
        .es-stat:nth-child(7n+2) { background:linear-gradient(135deg,#fff8e4,#ffedb8); border-color:#f4d785; }
        .es-stat:nth-child(7n+3) { background:linear-gradient(135deg,#f4edff,#e7d9ff); border-color:#d3baf7; }
        .es-stat:nth-child(7n+4) { background:linear-gradient(135deg,#e9f9f4,#d4f2e7); border-color:#a8dfca; }
        .es-stat:nth-child(7n+5) { background:linear-gradient(135deg,#fff2e9,#ffe2cf); border-color:#f4c7a8; }
        .es-stat:nth-child(7n+6) { background:linear-gradient(135deg,#fff2f4,#ffdde5); border-color:#f2bfcc; }
        .es-stat:nth-child(7n+7) { background:linear-gradient(135deg,#ecf8fc,#d5eff8); border-color:#a9d9e9; }
        .es-stat-label { color:#64748b; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; }
        .es-movement { font-size:11px; font-weight:700; margin-top:5px; } .es-up { color:#087343; } .es-down { color:#b42318; } .es-neutral { color:#53657d; }
        .es-stat-value { color:#162a4b; font-size:21px; font-weight:800; margin-top:3px; }
        .es-section { background:#fff; border:1px solid #dbe5f3; border-radius:12px; padding:14px; margin:0 0 12px; }
        .es-section h3 { margin:0 0 4px; font-size:16px; color:#173b7a; }
        .es-note { font-size:12px; color:#64748b; margin:0 0 10px; line-height:1.4; }
        .es-scroll { overflow-x:auto; }
        .es-table { border-collapse:collapse; width:100%; font-size:13px; white-space:nowrap; }
        .es-table th, .es-table td { padding:7px 9px; border-bottom:1px solid #e8eef6; text-align:right; }
        .es-table th:first-child { text-align:left; }
        .es-table thead th { color:#4d6280; background:#f3f7ff; font-size:12px; }
        .es-table tbody th { font-weight:600; }
        .es-table tfoot { background:#f1f5ff; font-weight:800; }
        .es-total { font-weight:700; color:#1e40af; }
        @media(max-width:600px) { .es-stat { flex-basis:calc((100% - 9px)/2); } .es-section { padding:10px; } .es-table th,.es-table td { padding:7px; } }
      </style>
      <p class="es-updated">Last updated: ${esc(new Date(data.updatedAt).toLocaleString())}</p>
      <div class="es-summary">${[['Factories', totalFactories], ['Total land', landSummary.total], ['Used land', landSummary.used], ['Empty land', landSummary.empty], ['Empty slots', landSummary.emptySlots], ['Unused blueprints', totalBlueprints], ['Imperial Mints', data.mints], ['SMP', data.smp], ['Fragments', data.fragments], ['Imperial Tickets', data.tickets], ['Relics', data.relics], ['EMP in player accounts', data.account_emp], ['EMP in exchange pool', data.pool_emp], ['Player EMP in Imperial Bank', data.bank_emp]].map(([label,value]) => `<div class="es-stat"><div class="es-stat-label">${esc(label)}</div><div class="es-stat-value">${value == null ? "—" : label === "EMP in player accounts" ? Number(value).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : num(value)}</div>${label === "EMP in player accounts" ? movementHtml(data.emp_movement, "account") : label === "EMP in exchange pool" ? movementHtml(data.emp_movement, "pool") : ""}</div>`).join('')}</div>
      <section class="es-section"><h3>Hive wallet balances</h3><p class="es-note">Liquid HIVE on the Hive blockchain. Select an account to verify its balance. Hive Power and HBD are not included.</p>
        <div class="es-summary">${[['Treasury', 'mydempire-vault'], ['Reward wallet', 'mydempire-reward'], ['DAO wallet', 'mydempire-dao']].map(([label, account]) => `<div class="es-stat"><div class="es-stat-label">${esc(label)}</div><div class="es-stat-value" id="es-hive-${esc(account)}">Loading…</div><a href="https://peakd.com/@${esc(account)}/wallet" target="_blank" rel="noopener noreferrer">@${esc(account)} ↗</a></div>`).join('')}<div class="es-stat"><div class="es-stat-label">Players’ internal wallets</div><div class="es-stat-value">${data.internal_hive == null ? '—' : Number(data.internal_hive).toLocaleString(undefined, {minimumFractionDigits: 3, maximumFractionDigits: 3}) + ' HIVE'}</div><span class="es-note">In-game ledger</span></div></div>
        <p class="es-note">Internal wallets are in-game balances, including claimed rewards and any other credits. They are not an additional on-chain wallet balance.</p>
        <p class="es-updated" id="es-hive-updated">Checking Hive blockchain…</p></section>
      <p class="es-note">Player account and Imperial Bank totals exclude MydEmpire admin and test accounts. The exchange pool is shown separately. Arrows compare to a snapshot approximately 24 hours earlier.</p>
      <section class="es-section"><h3>Factories by industry and blueprint tier</h3><p class="es-note">Includes active, inactive and building factories with a known industry and tier. The unused Imperial Mint Blueprint row is separate and not included in the factory total.</p>${matrix(factories,['B1','B2','B3','B4','B5'],(_row, parsed) => parsed.tier, {label:'Imperial Mint Blueprint (unused)', total:mintBlueprints})}</section>
      <details class="es-section"><summary><strong>Detailed factory breakdown by industry, tier and level</strong></summary><p class="es-note">Each row shows one blueprint tier and factory level.</p><div class="es-scroll"><table class="es-table"><thead><tr><th>Industry</th><th>Blueprint tier</th><th>Factory level</th><th>Total</th></tr></thead><tbody>${factories.map(x => { const item = parseTier(x.tier); return `<tr><th scope="row">${esc(name(item.industry))}</th><td>${esc(item.tier)}</td><td>${esc(x.level)}</td><td>${num(x.total)}</td></tr>`; }).join('')}</tbody></table></div></details>
      <section class="es-section"><h3>Unused blueprints by industry and tier</h3><p class="es-note">Includes marketplace listings with a known industry and tier. Imperial Mint blueprints: <strong>${num(mintBlueprints)}</strong>.</p>${matrix(blueprints,['B1','B2','B3','B4','B5'],(_row, parsed) => parsed.tier)}</section>
      <section class="es-section"><h3>Land</h3><p class="es-note">Empty land has no factory or special industry built on it. Empty slots are unused land capacity; building restrictions may still apply.</p><div class="es-scroll"><table class="es-table"><thead><tr><th>Land type</th><th>Total</th><th>Empty</th></tr></thead><tbody>${lands.map(x => `<tr><th scope="row">${esc(x.tier)}</th><td>${num(x.total)}</td><td>${num(x.empty)}</td></tr>`).join('')}</tbody></table></div></section>`;
      await loadHiveWalletBalances();
    } catch (_) { root.textContent = 'Unable to load statistics. Please try opening this tab again.'; }
  };
  window.refreshEmpireStatistics = async function () {
    const button = document.getElementById('empire-statistics-refresh');
    if (button?.disabled) return;
    if (button) { button.disabled = true; button.textContent = 'Refreshing…'; }
    try { await window.loadEmpireStatistics(); }
    finally { if (button) { button.disabled = false; button.textContent = '↻ Refresh'; } }
  };
})();

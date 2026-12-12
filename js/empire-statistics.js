(function () {
  const root = document.getElementById('empire-statistics-content');
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = value => Number(value || 0).toLocaleString();
  const tierLabel = value => {
    const tier = String(value || 'UNKNOWN').toUpperCase();
    if (/^B[1-5]$/.test(tier)) return `Unknown industry · ${tier}`;
    if (tier === 'UNKNOWN') return 'Unknown industry and tier';
    if (tier === 'IMPERIAL_MINT') return 'Imperial Mint';
    return tier.replace('_', ' · ');
  };
  function table(headers, rows) {
    return `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;text-align:left"><thead><tr>${headers.map(h => `<th style="padding:8px;border-bottom:1px solid #dbeafe">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td style="padding:8px;border-bottom:1px solid #eef2f7">${esc(cell)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${headers.length}" style="padding:8px">No records</td></tr>`}</tbody></table></div>`;
  }
  window.loadEmpireStatistics = async function () {
    root.textContent = 'Loading empire statistics…';
    try {
      const response = await fetch(apiUrl('/game/empire-statistics'));
      if (!response.ok) throw new Error('Request failed');
      const data = await response.json();
      const factories = data.factories || [], blueprints = data.blueprints || [], lands = data.lands || [];
      root.innerHTML = `<p>Last updated: ${esc(new Date(data.updatedAt).toLocaleString())}</p>
        <div class="summary-grid">${[['Factories', factories.reduce((n, x) => n + Number(x.total), 0)], ['Imperial Mints', data.mints], ['SMP', data.smp], ['Fragments', data.fragments], ['Imperial Tickets', data.tickets]].map(([name, count]) => `<div class="summary-card"><div class="summary-label">${esc(name)}</div><div class="summary-value">${num(count)}</div></div>`).join('')}</div>
        <h3>Factories by industry, blueprint tier and factory level</h3><p>Includes factories under construction and inactive factories. Imperial Mints are shown separately.</p>${table(['Blueprint', 'Factory level', 'Total'], factories.map(x => [tierLabel(x.tier), x.level, num(x.total)]))}
        <h3>Unused blueprints in circulation</h3><p>Includes blueprints listed on the marketplace.</p>${table(['Industry and tier', 'Total'], blueprints.map(x => [tierLabel(x.tier), num(x.total)]))}
        <h3>Land</h3><p>Empty land has no factory or special industry built on it.</p>${table(['Land type', 'Total', 'Empty'], lands.map(x => [x.tier, num(x.total), num(x.empty)]))}`;
    } catch (_) { root.textContent = 'Unable to load statistics. Please try opening this tab again.'; }
  };
})();

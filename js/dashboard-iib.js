/* Read the same authenticated IIB snapshot used by the investment board. */
(() => {
  const el = id => document.getElementById(id);
  const integer = (value, signed = false) => {
    if (typeof value !== 'string' || !(signed ? /^-?\d+$/ : /^\d+$/).test(value)) throw new Error('Invalid IIB data');
    return BigInt(value);
  };
  const format = value => {
    const negative = value < 0n;
    const rounded = ((negative ? -value : value) + 500n) / 1000n;
    const whole = (rounded / 1000n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${negative && rounded ? '-' : ''}${whole}.${(rounded % 1000n).toString().padStart(3, '0')}`;
  };
  function display(d) {
    if (!d || !d.active) { el('dashboard-iib-status').textContent = 'No active investment week right now.'; return; }
    if (!d.account) { el('dashboard-iib-status').textContent = 'No IIB account for this week yet. Visit the board to check eligibility.'; return; }
    if (!Array.isArray(d.positions) || !Array.isArray(d.prices) || !Array.isArray(d.industryResults)) throw new Error('IIB values unavailable');
    let total = integer(d.account.cashMicro);
    const quotes = new Map(d.prices.map(quote => [quote.industry, quote]));
    for (const position of d.positions) {
      const units = integer(position.unitsMicro);
      if (!units) continue;
      const quote = quotes.get(position.industry);
      if (!quote) throw new Error('Missing industry price');
      const price = integer(quote.priceMicro);
      if (price <= 0n) throw new Error('Invalid industry price');
      total += units * price / 1000000n;
    }
    let profit = d.industryResults.reduce((sum, item) => sum + integer(item.profitMicro, true), 0n);
    if (d.separateFree) {
      total += d.freePosition ? integer(d.freePosition.valueMicro) : integer(d.account.freeGrantMicro);
      if (d.freePosition) profit += integer(d.freePosition.profitMicro, true);
    }
    const reward = integer(d.estimatedEmpRewardMicro);
    const end = new Date(d.week?.endsAt);
    el('dashboard-iib-total').textContent = `${format(total)} IIC`;
    el('dashboard-iib-change').textContent = `${profit > 0n ? '+' : ''}${format(profit)} IIC`;
    el('dashboard-iib-reward').textContent = `${format(reward)} EMP`;
    el('dashboard-iib-end').textContent = Number.isFinite(end.getTime()) ? `${end.toISOString().slice(0,16).replace('T',' ')} UTC` : 'Unavailable';
    el('dashboard-iib-status').textContent = '';
    el('dashboard-iib-values').hidden = false;
    el('dashboard-iib-note').hidden = false;
  }
  async function load() {
    const viewed = typeof PLAYER_USERNAME !== 'undefined' ? String(PLAYER_USERNAME).toLowerCase() : '';
    const signed = String(window.MDEAuth?.getUsername() || '').toLowerCase();
    if (!signed) { el('dashboard-iib-status').textContent = 'Sign in securely on the Investment Board to view your summary.'; return; }
    if (viewed !== signed) { el('dashboard-iib-status').textContent = 'Investment summary is available on your own dashboard.'; return; }
    try {
      const response = await fetch(apiUrl('/api/iib/v2/dashboard'), {cache: 'no-store', headers: {Accept: 'application/json'}});
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error('IIB request failed');
      display(data.dashboard);
    } catch (_) {
      el('dashboard-iib-status').textContent = 'Investment summary unavailable. Visit the board to try again.';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load, {once: true});
  else load();
})();

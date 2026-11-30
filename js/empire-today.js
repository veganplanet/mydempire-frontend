/* Dashboard overview: read-only status from the existing game endpoints. */
(() => {
  const state = { username: '', condition: null, maintenanceAttention: 0, spins: null, goods: null, goodsReadyAt: null, operation: null, loading: false, checked: false, errors: false, lastLoad: 0 };
  const el = id => document.getElementById(id);
  const userParam = () => encodeURIComponent(state.username);
  const hub = tab => `empire-hub.html?tab=${tab}&user=${userParam()}`;
  const goodsLink = () => `factory-products.html?user=${userParam()}`;
  const parseTime = raw => {
    if (!raw) return NaN;
    const value = String(raw).trim();
    return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value.replace(' ', 'T')}Z`);
  };
  function addLink(container, text, href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = text;
    container.appendChild(link);
  }
  function countdown(time) {
    const minutes = Math.ceil(Math.max(0, time - Date.now()) / 60000);
    return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
  }
  function render() {
    const list = el('empire-today-list');
    if (!list) return;
    list.replaceChildren();
    const actions = [];
    if (state.maintenanceAttention > 0) {
      actions.push([`🏭 ${state.maintenanceAttention} ${state.maintenanceAttention === 1 ? 'factory needs' : 'factories need'} attention — review`, '#factories']);
    }
    if (['cluttered', 'infested'].includes(String(state.condition).toLowerCase())) {
      actions.push([`🐀 Warehouse ${String(state.condition).toLowerCase()} — inspect`, hub('rats')]);
    }
    const end = parseTime(state.operation?.ends_at);
    if (Number.isFinite(end) && end <= Date.now()) actions.push(['📦 Operation ready to collect', hub('operations')]);
    if (state.goods?.playerClaimReady && Number(state.goods.readyFactoryCount) > 0) actions.push(['🏭 Goods ready to claim', goodsLink()]);
    if (Number(state.spins) > 0) actions.push([`🎡 ${state.spins} wheel ${state.spins === 1 ? 'spin' : 'spins'} available`, hub('activity')]);
    actions.slice(0, 3).forEach(([label, href]) => {
      addLink(list, label, href);
      if (href === '#factories') list.lastChild.addEventListener('click', event => {
        event.preventDefault();
        if (typeof setActiveTab === 'function') setActiveTab('lands');
        document.querySelector('[data-tab-panel="lands"]')?.scrollIntoView({behavior: 'smooth', block: 'start'});
      });
    });
    if (actions.length > 3) {
      const extra = document.createElement('span');
      extra.textContent = `+${actions.length - 3} more ready`;
      list.appendChild(extra);
    }
    if (!actions.length) {
      const msg = document.createElement('span');
      if (!state.checked || state.loading) msg.textContent = 'Checking activities…';
      else if (state.errors) msg.textContent = 'Some activity statuses are unavailable. Please check the game pages.';
      else if (Number.isFinite(end) && end > Date.now() && (!state.goodsReadyAt || end <= state.goodsReadyAt)) msg.textContent = `📦 Operation ready in ${countdown(end)}`;
      else if (state.goodsReadyAt && state.goodsReadyAt > Date.now()) msg.textContent = `🏭 Next Goods claim in ${countdown(state.goodsReadyAt)}`;
      else msg.textContent = 'No tracked activities need attention right now.';
      list.appendChild(msg);
    }
  }
  function showGoal(ep) {
    if (!Number.isFinite(ep) || ep < 0) return;
    const goal = ep < 100 ? {target: 100, name: 'Unlock Goods production', detail: 'Reach 100 EP/day to start producing goods.'}
      : ep < 500 ? {target: 500, name: 'Unlock Management Office', detail: 'Reach 500 EP/day to access supplier deals.'}
      : ep < 1000 ? {target: 1000, name: 'Expand Goods capacity', detail: 'Reach 1,000 EP/day for full Goods production capacity.'}
      : {target: (Math.floor(ep / 500) + 1) * 500, name: 'Grow your empire', detail: 'Work toward your next EP/day milestone.'};
    const percent = Math.min(100, Math.max(0, ep / goal.target * 100));
    el('empire-goal-name').textContent = goal.name;
    el('empire-goal-detail').textContent = goal.detail;
    el('empire-goal-value').textContent = `${ep.toLocaleString(undefined, {maximumFractionDigits: 2})} / ${goal.target.toLocaleString()} EP/day`;
    const bar = el('empire-goal-progress');
    bar.style.width = `${percent}%`;
    bar.parentElement.setAttribute('aria-valuenow', String(Math.round(percent)));
  }
  async function loadStatuses() {
    if (!state.username || state.loading || Date.now() - state.lastLoad < 60000) return;
    state.loading = true;
    state.lastLoad = Date.now();
    const user = userParam();
    const actor = (typeof getLoggedInUser === 'function' ? getLoggedInUser() : '');
    const read = async (url, options) => {
      const response = await fetch(apiUrl(url), options);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data.success) throw new Error('Status unavailable');
      return data;
    };
    const result = await Promise.allSettled([
      read(`/goods/${user}/preview`, {headers: {'x-mde-actor': actor}}),
      read(`/player/${user}/empire-operations`),
    ]);
    state.goods = result[0].status === 'fulfilled' ? result[0].value : null;
    const goodsSeconds = Number(state.goods?.remainingGoodsClaimSeconds ?? state.goods?.remaining_goods_claim_seconds ?? 0);
    state.goodsReadyAt = Number.isFinite(goodsSeconds) && goodsSeconds > 0 ? Date.now() + goodsSeconds * 1000 : null;
    state.operation = result[1].status === 'fulfilled' ? result[1].value.activeOperation : null;
    state.errors = result.some(item => item.status === 'rejected');
    state.loading = false;
    state.checked = true;
    render();
  }
  window.empireTodaySetSummary = ({condition, ep, username, maintenanceAttention}) => {
    state.username = String(username || '').replace('@', '').trim().toLowerCase();
    state.condition = condition;
    state.maintenanceAttention = Math.max(0, Number(maintenanceAttention) || 0);
    showGoal(Number(ep));
    render();
    loadStatuses();
  };
  window.empireTodaySetSpins = spins => {
    state.spins = Number.isFinite(Number(spins)) ? Number(spins) : null;
    render();
  };
  setInterval(() => {
    if (state.goodsReadyAt && state.goodsReadyAt <= Date.now()) loadStatuses();
    render();
  }, 60000);
})();

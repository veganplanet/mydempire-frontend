(() => {
  const el = id => document.getElementById('wh-' + id);
  const format = value => Number(value).toLocaleString('en-US', {
    minimumFractionDigits:3, maximumFractionDigits:8
  });
  let players = [], start = 0, version = 0;
  async function request(query = '') {
    const response = await fetch(API_BASE + '/admin/player-hive-wallets' + query, {
      headers:{'x-admin-key':ADMIN_KEY}, cache:'no-store'
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw Error(data.error || 'Wallet report unavailable.');
    return data;
  }
  function showList() {
    ++version;
    el('detail').hidden = true;
    el('list').hidden = false;
    el('search').disabled = false;
    const term = el('search').value.trim().toLowerCase().replace(/^@/, '');
    const rows = players.filter(p => p.username.includes(term));
    el('status').textContent = rows.length + ' matching players · highest balance first';
    el('players').replaceChildren();
    for (const p of rows.slice(start,start+10)) {
      const tr = el('players').insertRow();
      tr.insertCell().textContent = '@' + p.username;
      tr.insertCell().textContent = format(p.balance);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Transactions';
      button.onclick = () => historyPage(p,0);
      tr.insertCell().append(button);
    }
    el('page').textContent = rows.length ? (start+1) + '–' + Math.min(start+10,rows.length) + ' of ' + rows.length : 'No matches';
    el('prev').disabled = !start;
    el('next').disabled = start+10 >= rows.length;
  }
  async function historyPage(p,offset) {
    const current = ++version;
    el('list').hidden = true;
    el('detail').hidden = false;
    el('search').disabled = true;
    el('name').textContent = '@' + p.username + ' · ' + format(p.balance) + ' HIVE';
    el('history').replaceChildren();
    el('note').textContent = '';
    el('newer').disabled = el('older').disabled = true;
    el('status').textContent = 'Loading transactions…';
    try {
      const data = await request('?player=' + encodeURIComponent(p.username) + '&offset=' + offset);
      if (version !== current) return;
      const count = data.transactions.length;
      el('status').textContent = count ? 'Transactions ' + (offset+1) + '–' + (offset+count) : 'No recorded transactions.';
      const difference = Number(data.difference ?? p.balance);
      if (Math.abs(difference) >= 0.000000005) {
        el('note').textContent = 'Recorded history differs from the wallet balance by ' + format(Math.abs(difference)) + ' HIVE. Some movements may be missing.';
      }
      for (const t of data.transactions) {
        const tr = el('history').insertRow();
        const date = t.occurred ? new Date(t.occurred).toISOString() : '';
        tr.insertCell().textContent = !date ? 'Unknown' : t.cycle ? date.slice(0,10) + ' (cycle)' : date.slice(0,19).replace('T',' ');
        tr.insertCell().textContent = t.activity;
        const amount = tr.insertCell();
        amount.textContent = (Number(t.amount)>0 ? '+' : '') + format(t.amount);
        amount.style.fontWeight = '700';
        tr.insertCell().textContent = t.reference;
      }
      el('newer').disabled = !offset;
      el('older').disabled = !data.more;
      el('newer').onclick = () => historyPage(p,offset-20);
      el('older').onclick = () => historyPage(p,offset+20);
    } catch (error) {
      if (current === version) el('status').textContent = 'Could not load transactions. Return to all wallets and retry.';
    }
  }
  el('prev').onclick = () => { start -= 10; showList(); };
  el('next').onclick = () => { start += 10; showList(); };
  el('back').onclick = showList;
  el('search').disabled = true;
  el('search').oninput = () => { start = 0; showList(); };
  el('load').onclick = async () => {
    ++version;
    el('load').disabled = el('search').disabled = true;
    el('detail').hidden = el('list').hidden = true;
    el('total').textContent = '';
    el('status').textContent = 'Loading wallet balances…';
    try {
      const data = await request();
      players = data.players;
      start = 0;
      el('total').textContent = 'All wallets · ' + format(data.total) + ' HIVE';
      el('load').textContent = 'Refresh balances';
      showList();
    } catch (error) {
      el('status').textContent = 'Could not load balances. Check your admin login and retry.';
    } finally {
      el('load').disabled = false;
    }
  };
})();

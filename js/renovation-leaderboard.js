(() => {
  "use strict";
  const root = document.getElementById("renovation-board");
  if (!root) return;
  const $ = id => document.getElementById(id);
  const table = $("renovation-ranking");
  const stats = $("renovation-board-stats");
  const pages = $("renovation-pages");
  const status = $("renovation-board-status");
  const prev = $("renovation-prev");
  const next = $("renovation-next");
  let page = 1, loading = false;
  const format = value => Number(value).toLocaleString("en-US", {maximumFractionDigits:3});
  window.loadRenovationLeaderboard = async (requested=1) => {
    if (loading) return;
    loading = true;
    prev.disabled = next.disabled = true;
    status.textContent = "Loading renovation rankings…";
    try {
      const username = String(window.MDEAuth?.getUsername?.() || "").toLowerCase();
      const response = await fetch(apiUrl("/leaderboard/renovation?page="+requested+"&username="+encodeURIComponent(username)));
      if (!response.ok) throw new Error("Unavailable");
      const data = await response.json();
      if (!data.success || !Array.isArray(data.players) || !data.stats) throw new Error("Unavailable");
      page = data.page;
      for (const key of ["earned","used","renovated","participants"]) {
        stats.querySelector('[data-stat="'+key+'"]').textContent = format(data.stats[key]);
      }
      stats.hidden = false;
      table.tBodies[0].replaceChildren();
      function row(player, personal) {
        const tr = table.tBodies[0].insertRow();
        if (personal) { tr.className="personal-reward"; tr.setAttribute("aria-label","Your rank"); }
        for (const value of [player.rank, (personal?"You · @":"@")+player.username,
          format(player.earned), format(player.used), format(player.available)]) {
          tr.insertCell().textContent=value;
        }
      }
      for (const player of data.players) row(player,player.username===username);
      if (data.personal?.username===username && !data.players.some(p=>p.username===username)) row(data.personal,true);
      const last = Math.max(1,Math.ceil(data.total/10));
      table.hidden = !data.players.length;
      pages.hidden = last<=1;
      $("renovation-page-label").textContent = "Page "+page+" of "+last;
      prev.disabled = page<=1;
      next.disabled = page>=last;
      status.textContent = !data.total ? "No renovation allowance earned yet." :
        "Lifetime rankings · "+format(data.total)+" ranked players";
    } catch {
      status.textContent = "Renovation rankings are temporarily unavailable. Reopen the tab to retry.";
      table.hidden = stats.hidden = pages.hidden = true;
    } finally { loading=false; }
  };
  prev.addEventListener("click",()=>window.loadRenovationLeaderboard(page-1));
  next.addEventListener("click",()=>window.loadRenovationLeaderboard(page+1));
})();

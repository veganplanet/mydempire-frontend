(() => {
  const root = document.getElementById("activity-bonuses");
  const status = root.querySelector("[role=status]");
  const actions = root.querySelector(".bonus-actions");
  const refresh = root.querySelector("button");
  let busy = false;

  function render(settings) {
    const active = settings.enabled;
    status.textContent = !active ? "All bonuses paused. Individual settings are saved."
      : settings.crate || settings.goods || settings.maintenance
        ? "Bonuses active for the activities marked On." : "All three activities are off.";
    actions.replaceChildren();
    for (const [key, label] of [
      ["enabled", "All activity bonuses"],
      ["crate", "Daily Crate · +5 EMP on the first free or paid opening"],
      ["goods", "Goods Collection · +2 EMP on the first successful collection each day"],
      ["maintenance", "Factory Maintenance · 1 EMP per 10 spent, up to 15 EMP per week"],
    ]) {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 0;border-top:1px solid #94a3b84d";
      const name = document.createElement("span");
      name.textContent = label;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "primary";
      button.style.width = "auto";
      button.textContent = key === "enabled"
        ? (active ? "Pause all" : "Enable bonuses")
        : (settings[key] ? "On · Turn off" : "Off · Turn on");
      button.setAttribute("aria-label", label + " — " + button.textContent);
      button.onclick = () => sync({...settings, [key]: !settings[key]});
      row.append(name, button);
      actions.append(row);
    }
  }

  async function sync(next) {
    if (busy) return;
    busy = true;
    refresh.disabled = true;
    actions.replaceChildren();
    status.textContent = next ? "Saving…" : "Loading…";
    try {
      const response = await fetch(API_BASE + "/admin/activity-bonuses", next ? {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(next),
      } : {cache:"no-store"});
      const data = await response.json();
      if (!response.ok || !data.success) throw Error(data.error || "Refresh to check settings.");
      render(data.settings);
    } catch (error) {
      status.textContent = "Status unconfirmed. " + error.message;
    } finally {
      busy = false;
      refresh.disabled = false;
    }
  }
  refresh.onclick = () => sync();
  const panel = root.closest("[data-admin-panel]");
  const load = () => { if (panel.classList.contains("active")) sync(); };
  new MutationObserver(load).observe(panel, {attributes:true,attributeFilter:["class"]});
  load();
})();

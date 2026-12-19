(() => {
  "use strict";
  const link = document.getElementById("bonanza-link");
  if (!link) return;
  const note = link.querySelector(".gift-note");
  const clock = link.querySelector(".gift-clock b");
  const date = link.querySelector(".gift-clock span");
  const button = link.querySelector(".gift-button");
  let timer, busy = false, ended = false;

  function hide() {
    clearInterval(timer);
    link.hidden = true;
  }

  function show(event) {
    clearInterval(timer);
    const {phase, start, end, now, remaining, next} = event;
    ended = phase === "completed";
    if (!event.visible || !["scheduled","live","paused"].includes(phase) ||
        ![start,end,now,next,remaining].every(Number.isFinite) || now >= end || remaining < 1) {
      hide();
      return;
    }
    const scheduled = phase === "scheduled";
    const live = phase === "live";
    note.textContent = scheduled ? "Wait for launch. Early purchases won’t qualify for bonus EMP."
      : live ? "50 Genesis Packs in one Keychain payment · " + remaining + " of 5 gifts left"
      : "Purchases during the pause won’t qualify for bonus EMP.";
    button.textContent = live ? "Check gifts in Shop →" : "View event rules →";
    link.hidden = false;
    if (phase === "paused") {
      clock.textContent = "Event paused";
      date.textContent = "";
      return;
    }
    date.textContent = scheduled ? "21 Dec 2026 · 00:00 UTC" : "Ends 3 Jan 2027 · 23:59 UTC or when claimed";
    const deadline = scheduled ? start : end;
    const offset = now - Date.now();
    function tick() {
      const seconds = Math.ceil((deadline - Date.now() - offset) / 1000);
      if (seconds <= 0) {
        hide();
        if (scheduled) refresh();
        return;
      }
      if (live) {
        clock.textContent = "LIVE · Next gift " + next.toLocaleString("en-US") + " EMP";
        return;
      }
      const time = [3600,60,1].map((unit,i) =>
        String(Math.floor(seconds / unit) % (i ? 60 : 24)).padStart(2,"0")).join(":");
      clock.textContent = "Starts in " + Math.floor(seconds / 86400) + "d " + time;
    }
    timer = setInterval(tick,1000);
    tick();
  }

  async function refresh() {
    if (busy || ended || document.hidden) return;
    busy = true;
    try {
      const res = await fetch(API_BASE + "/christmas-2026", {
        cache:"no-store", signal:AbortSignal.timeout(10000)
      });
      if (!res.ok) throw Error("Event status unavailable");
      show(await res.json());
    } catch { hide(); }
    finally { busy = false; }
  }

  document.addEventListener("visibilitychange", () => document.hidden ? hide() : refresh());
  window.addEventListener("pageshow", e => { if (e.persisted) refresh(); });
  const poll = setInterval(() => {
    if (ended) clearInterval(poll);
    else refresh();
  },30000);
  refresh();
})();

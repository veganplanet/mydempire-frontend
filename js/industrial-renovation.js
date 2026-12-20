(() => {
  "use strict";
  const admin = document.getElementById("renovation-admin");
  const root = admin || document.getElementById("renovation-panel");
  if (!root) return;
  const signedUser = admin ? "" : String(window.MDEAuth?.getUsername?.() || "").toLowerCase();
  const owner = admin ? "" : (PLAYER_USERNAME || signedUser);
  if (!admin && !(signedUser ? signedUser === owner : isOwnEmpireView())) return;
  const shortcut = !admin && document.getElementById("renovation-shortcut");
  const summaryText = shortcut && document.getElementById("renovation-summary");
  const url = admin ? API_BASE+"/admin/industrial-renovation"
    : apiUrl("/player/"+encodeURIComponent(owner)+"/industrial-renovation");
  const element = (tag,text,cls)=>{
    const el=document.createElement(tag);
    if (text!=null) el.textContent=text;
    if (cls) el.className=cls;
    return el;
  };
  const button = (label,fn)=>{
    const el=element("button",label,admin?"primary":"primary-button");
    el.type="button";
    el.onclick=fn;
    return el;
  };
  const money = n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:3});
  const style=element("style",`
    #renovation-shortcut:not([hidden]) {display:flex;align-items:center;gap:6px 16px;flex-wrap:wrap;width:100%;padding:12px 16px;margin:0 0 16px;background:#eff6ff;color:#153463;border:1px solid #aac7ec;border-radius:12px;text-align:left;cursor:pointer;font:inherit}
    #renovation-shortcut b {color:#1649a3;margin-left:auto;font-size:14px}
    #renovation-summary {font-size:14px}
    #renovation-panel {scroll-margin-top:110px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;color:#172554;padding:16px;margin:12px 0}
    .ir-line {display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
    .ir-line button {width:auto;cursor:pointer}
    .ir-line button:disabled {opacity:.52;cursor:default}
    .ir-note {font-size:13px;line-height:1.5;margin:7px 0}
    .ir-list {overflow:auto;max-height:290px;margin:12px 0}
    .ir-row {display:grid;grid-template-columns:22px minmax(0,1fr) auto;overflow-wrap:anywhere;align-items:center;gap:8px;border-top:1px solid #e2e8f0;padding:10px 3px;font-size:14px}
    .ir-row input,#renovation-admin input[type=checkbox] {width:17px;min-width:0;flex:0 0 17px;height:17px;margin:0}
    .ir-row small {display:block;color:#475569;margin-top:3px}
    .ir-row .ir-stop {color:#b42318;font-weight:700}
    .ir-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:12px 0}
    .ir-grid label {font-size:13px;display:flex;flex-direction:column;gap:6px}
    .ir-grid input {min-width:0;width:100%;box-sizing:border-box}
    .ir-tiers {grid-template-columns:40px 1fr 1fr;align-items:center}
    #renovation-admin .ir-grid label:has(input[type=datetime-local]) {grid-column:1 / -1;max-width:340px}
    .ir-check {display:flex;align-items:center;gap:6px}
  `);
  document.head.append(style);
  const message=element("div",null,"ir-note");
  message.setAttribute("role","status");
  const body=element("div");
  const reload=button(admin?"Load settings":"Refresh",()=>load());
  const top=element("div",null,"ir-line");
  top.append(element("strong",admin?"Production and allowance rules":"Factory renovation"),reload);
  root.append(top,message,body);
  async function request(data) {
    const res=await fetch(url,data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{cache:"no-store"});
    const json=await res.json();
    if (!res.ok || !json.success) throw Error(json.error||"Unable to load renovation.");
    return json;
  }
  async function load(receipt="") {
    reload.disabled=true;
    body.replaceChildren();
    message.textContent=receipt||"Loading…";
    try {
      const data=await request();
      if (!admin && !data.active) {
        root.hidden=true;
        if (shortcut) shortcut.hidden=true;
        return;
      }
      root.hidden=false;
      message.textContent=receipt;
      if (admin) settings(data); else player(data);
    } catch (err) {
      root.hidden=false;
      if (shortcut) {
        shortcut.hidden=false;
        summaryText.textContent=err.message;
      }
      message.textContent=[receipt,err.message].filter(Boolean).join(" ");
    } finally { reload.disabled=false; }
  }
  function player(data) {
    const available=Math.round(Number(data.allowance)*1000);
    const eligible=data.factories.filter(f=>f.canRenovate);
    const overdue=data.factories.filter(f=>f.blocked).length;
    if (shortcut) {
      summaryText.textContent=money(data.allowance)+" EMP allowance · "+(overdue
        ? overdue+" overdue" : eligible.length ? eligible.length+" eligible" : data.factories.length
        ? "Next due in "+data.factories[0].remaining+" active days" : "No completed factories");
      shortcut.hidden=false;
    }
    const line=element("div",null,"ir-line");
    line.append(element("strong",money(data.allowance)+" EMP allowance"),
      element("span",overdue+" overdue · "+eligible.length+" eligible"));
    body.append(line);
    if (data.next_expiry) body.append(element("div","Next allowance expiry · "+new Date(data.next_expiry).toLocaleString(),"ir-note"));
    body.append(element("p",`Renovate with ${data.earlyDays} active days or fewer left. Overdue factories stop producing until renovated. Weekly maintenance is separate. Earn ${data.dailyAP} AP once per UTC day.`,"ir-note"));
    if (!data.factories.length) {body.append(element("p","No completed standard factories yet."));return;}
    const list=element("div",null,"ir-list");
    const selected=new Map();
    const checks=[];
    const summary=element("strong");
    const pay=button("Renovate selected",submit);
    const all=button("Select eligible",()=>{
      const select=selected.size!==eligible.length;
      for (const input of checks) {input.checked=select;input.onchange();}
    });
    let maxMilli=0;
    function update() {
      const total=[...selected.values()].reduce((a,b)=>a+b,0)*1000;
      maxMilli=Math.max(0,total-available);
      summary.textContent=`${selected.size} selected · ${money(total/1000)} EMP cost · ${money((total-maxMilli)/1000)} allowance · Pay ${money(maxMilli/1000)} EMP`;
      all.textContent=selected.size===eligible.length?"Clear selection":"Select eligible";
      pay.disabled=!selected.size;
    }
    for (const f of data.factories) {
      const row=element("label",null,"ir-row");
      const input=element("input");
      input.type="checkbox";
      input.disabled=!f.canRenovate;
      if (f.canRenovate) checks.push(input);
      input.onchange=()=>{if(input.checked)selected.set(f.id,f.cost);else selected.delete(f.id);update();};
      const name=element("span",`#${f.id} · ${f.name} · Land ${f.land}`);
      const note=f.blocked?"Overdue · Inactive":`${f.remaining} active days left${f.canRenovate?" · Eligible":f.remaining<=data.noticeDays?" · Due soon":""}`;
      name.append(element("small",note,f.blocked?"ir-stop":""));
      row.append(input,name,element("strong",money(f.cost)+" EMP"));
      list.append(row);
    }
    body.append(list);
    if (!eligible.length) return;
    const actions=element("div",null,"ir-line");
    actions.append(all,summary,pay);
    body.append(actions);
    update();
    async function submit() {
      if (!selected.size || !confirm(summary.textContent+"\nRenovate these factories now?")) return;
      const payload={username:owner,factoryIds:[...selected.keys()],revision:data.revision,maxMilli,requestKey:crypto.randomUUID()};
      reload.disabled=all.disabled=pay.disabled=true;
      for (const check of checks) check.disabled=true;
      message.textContent="Processing…";
      let result;
      try {
        const {receipt:r}=await request(payload);
        result=r.duplicate?"This payment was already processed.":`Renovated ${r.factoryCount}. Used ${money(r.allowance)} allowance, paid ${money(r.payable)} EMP and earned ${r.ap} AP.`;
      } catch (err) { await load(err.message+" Check the updated list before retrying.");return; }
      await load(result);
      for (const fn of ["loadEmpireOverview","loadDashboardSummary","loadRewardSummary"]) {
        if (typeof window[fn]==="function") Promise.resolve().then(()=>window[fn]()).catch(console.error);
      }
    }
  }
  function settings({settings:s,revision}) {
    const form=element("form");
    const switches=element("div",null,"ir-line");
    for (const key of ["enabled","paused"]) {
      const label=element("label",null,"ir-check");
      const input=element("input");
      input.name=key; input.type="checkbox";input.checked=s[key];
      label.append(input,document.createTextNode(key==="enabled"?"Enable renovation":"Pause enforcement and earning"));
      switches.append(label);
    }
    const tiers=element("div",null,"ir-grid ir-tiers");
    tiers.append(element("b","Tier"),element("b","Active days"),element("b","Cost in EMP"));
    function field(parent,key,title,value,type="number") {
      const label=element("label",title);
      const input=element("input");
      input.type=type; input.name=key;
      input.setAttribute("aria-label",title||key);
      input.value=value;
      if (type==="number") {input.required=true;input.min="0";input.step=key==="allowanceRate"?"any":"1";}
      if (type==="datetime-local") input.step="1";
      label.append(input);parent.append(label);
    }
    for (let tier=1;tier<=5;tier++) {
      tiers.append(element("b","B"+tier));
      for (const key of ["days","cost"]) field(tiers,"B"+tier+key,"",s.rules[tier][key]);
    }
    const grid=element("div",null,"ir-grid");
    const fields={earlyDays:"Early window (days)",noticeDays:"Due soon (days)",transitionDays:"Initial minimum days",
      allowanceRate:"Build / upgrade credit (%)",packAllowance:"Direct HIVE pack credit",
      reinvestedPackAllowance:"Wallet HIVE pack credit",expiryDays:"Allowance validity (days)",dailyAP:"AP per UTC day"};
    for(const [key,title] of Object.entries(fields)) field(grid,key,title,key==="allowanceRate"?s[key]*100:s[key]);
    field(grid,"activationAt","Activation (UTC)",s.activationAt?new Date(s.activationAt).toISOString().slice(0,19):"","datetime-local");
    const save=element("button","Save renovation settings","primary");
    save.type="submit";
    form.append(switches,tiers,grid,element("p","Set a UTC activation time before enabling. Shorter cycles can make factories overdue immediately. Pausing restores production and stops the renovation clock.","ir-note"),save);
    form.onsubmit=async event=>{
      event.preventDefault();
      const next=JSON.parse(JSON.stringify(s));
      const controls=form.elements;
      next.enabled=controls.enabled.checked;
      next.paused=controls.paused.checked;
      next.activationAt=controls.activationAt.value?new Date(controls.activationAt.value+"Z").toISOString():null;
      if (next.enabled && !next.activationAt) {message.textContent="Choose a UTC activation time.";return;}
      for(let i=1;i<=5;i++) for(const key of ["days","cost"]) next.rules[i][key]=controls["B"+i+key].valueAsNumber;
      for(const key of Object.keys(fields)) next[key]=controls[key].valueAsNumber;
      next.allowanceRate/=100;
      if (!confirm(`Save renovation rules?\n${next.enabled?(next.paused?"Paused":"Enabled from "+next.activationAt):"Disabled"}`)) return;
      save.disabled=reload.disabled=true;
      try {
        const saved=await request({revision,settings:next});
        body.replaceChildren();
        settings(saved);
        message.textContent="Saved revision "+saved.revision+".";
      } catch(err) {message.textContent=err.message;}
      finally {save.disabled=reload.disabled=false;}
    };
    body.append(form);
  }
  if (!admin) {
    const open = () => {
      setActiveTab("lands");
      if (!root.hidden) root.scrollIntoView({block:"start"});
    };
    if (shortcut) {
      shortcut.onclick=open;
      document.addEventListener("mde:lands-open",()=>{
        if (!reload.disabled && !body.querySelector("input:checked")) load();
      });
    }
    load().then(()=>{
      if (shortcut && !root.hidden && location.hash==="#renovation") open();
    });
  }
})();

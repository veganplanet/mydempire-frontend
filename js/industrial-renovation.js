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
    #renovation-panel {scroll-margin-top:110px;margin:16px 0 22px;background:white;color:#172c48;border:1px solid #d6e1ef;border-radius:18px;box-shadow:0 5px 16px #122e5410;overflow:hidden;text-align:left;container-type:inline-size}
    #renovation-panel .ir-head {padding:20px 22px;background:#11294a linear-gradient(115deg,#102441,#1b5081);color:white;position:relative;isolation:isolate}
    .ir-head::before {content:"";position:absolute;inset:0 12% 0 auto;width:260px;z-index:-1;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 92'%3E%3Ccircle cx='169' cy='54' r='39' fill='%23ffcc6a'/%3E%3Cpath fill='%232b638b' d='M8 92V66h22V52h34V71h130V39h15V24h9V39h14V62h19V92Z'/%3E%3Cpath fill='%230e2949' d='M36 92V58l41-21v21l41-21v21l41-21v25h16l3-42h11l3 42h12l2-31h10l2 31h12v30Z'/%3E%3Cpath stroke='%23ffdb86' stroke-width='7' stroke-dasharray='7 5' d='M49 72h101m24 4h44'/%3E%3C/svg%3E") center bottom/contain no-repeat}
    #renovation-panel .ir-head strong {font-size:21px;letter-spacing:-.45px;color:white}
    .ir-head small {display:block;color:#c5ddfa;font-size:13px;margin-top:3px}
    #renovation-panel .ir-head button {background:#ffffff12;color:white;border:1px solid #ffffff66;border-radius:10px;padding:8px 12px;font-size:13px;box-shadow:none}
    #renovation-panel .ir-head button:hover {background:#ffffff27}
    #renovation-panel .ir-note {padding:0 20px;margin:12px 0}
    #renovation-panel .ir-note:empty {display:none}
    .ir-stats {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:14px;padding:16px 0;background:#f4f8fd;border-bottom:1px solid #e3ebf4}
    .ir-stats div {padding:0 20px;display:grid;gap:3px;font-size:13px;color:#465e77}
    .ir-stats div+div {border-left:1px solid #d6e1ef}
    .ir-stats b {font-size:20px;color:#153456;line-height:1.2;overflow-wrap:anywhere}
    .ir-stats div:nth-child(5) b {color:#08745f}
    .ir-stats .ir-danger b {color:#b42318}
    .ir-schedule summary {cursor:pointer;font-size:14px;font-weight:700;padding:14px 20px;color:#174b87}
    .ir-schedule summary:hover {background:#f6faff}
    #renovation-panel .ir-list {max-height:254px;border-top:1px solid #e4ebf3}
    #renovation-panel .ir-row {margin:0;grid-template-columns:minmax(0,1fr) auto 100px;gap:12px;padding:12px 20px;border:0;font-weight:600}
    #renovation-panel .ir-row+.ir-row {border-top:1px solid #e9eef4}
    #renovation-panel .ir-row small {font-size:12px;font-weight:400;margin-top:2px}
    .ir-row>strong {text-align:right;font-size:14px}
    .ir-name {display:flex;align-items:center;gap:10px}
    .ir-name input {accent-color:#1259a5}
    .ir-row:has(input) {cursor:pointer}
    .ir-row:has(input:checked) {background:#edf6ff}
    .ir-chip {background:#e9f7f1;color:#09674c;padding:5px 10px;border-radius:20px;font-size:12px}
    .ir-chip.ir-ready {background:#fff2d4;color:#904908}
    .ir-chip.ir-late {background:#fee8e7;color:#ac231b}
    .ir-actions {padding:14px 20px;background:#f4f8fd;font-size:13px;border-top:1px solid #d6e1ef}
    #renovation-panel .ir-actions button:first-child {background:white;color:#174b87;border:1px solid #bacce1;box-shadow:none}
    #renovation-shortcut[data-state="late"]:not([hidden]) {background:#fff1ee;border-color:#efb3ab;color:#94241b}
    #renovation-shortcut[data-state="ready"]:not([hidden]) {background:#fff7df;border-color:#e9c572;color:#754409}
    .ir-tools,.ir-pager {display:flex;gap:8px;flex-wrap:wrap;padding:4px 20px}
    #renovation-panel .ir-tools :is(select,input,button),#renovation-panel .ir-pager button {border:1px solid #becde1;background:white;color:#184272;border-radius:9px;box-shadow:none;padding:9px 11px;min-width:0;width:auto;margin:0;font-size:13px;cursor:pointer}
    #renovation-panel .ir-tools input {flex:1 1 130px;cursor:text}
    #renovation-panel .ir-tools button {flex:1 0 auto}
    #renovation-panel :is(.ir-tools,.ir-pager) button:disabled {opacity:.5;cursor:default}
    #renovation-panel .ir-tools button:hover:enabled {background:#eaf3ff}
    .ir-pager {font-size:13px;background:#f5f8fe}
    .ir-warning:not(:empty) {color:#962b18;background:#fff1e8;font-size:14px;padding:10px 20px}
    #renovation-panel .ir-actions button:disabled {opacity:.55}
    @container (max-width:680px) {
      .ir-stats {grid-template-columns:repeat(2,minmax(0,1fr))}
      .ir-tools,.ir-pager {padding-inline:12px}
      .ir-pager span {order:-1;width:100%;text-align:center}
      #renovation-panel .ir-tools input {flex-basis:100%}
      #renovation-panel .ir-list {max-height:322px}
      .ir-head::before {display:none}
      #renovation-panel .ir-head {padding:14px;gap:6px}
      #renovation-panel .ir-head strong {font-size:17px}
      #renovation-panel .ir-head button {padding:7px 9px}
      .ir-stats div {padding:0 10px;font-size:12px}
      .ir-stats b {font-size:16px}
      #renovation-panel .ir-row {grid-template-columns:1fr auto;gap:6px;padding:10px 14px}
      .ir-row>strong {grid-area:1/2}
      .ir-chip {justify-self:start}
      .ir-actions strong {order:-1;width:100%}
      .ir-actions,.ir-schedule summary,#renovation-panel .ir-note {padding-inline:14px}
    }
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
  const heading=element("div");
  heading.append(element("strong",admin?"Production and allowance rules":"Factory Renovation"));
  const timing=element("small");
  if (!admin) {
    top.className+=" ir-head";
    heading.append(timing);
  }
  top.append(heading,reload);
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
    timing.textContent="";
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
  let hasPicks=()=>false;
  function player(data) {
    const available=Math.round(Number(data.allowance)*1000);
    const hasBalance=data.empBalance!=null&&Number.isFinite(Number(data.empBalance));
    const balance=hasBalance?Math.max(0,Math.round(Number(data.empBalance)*1000)):Infinity;
    const eligible=data.factories.filter(f=>f.canRenovate).sort((a,b)=>
      Number(b.blocked)-Number(a.blocked)||a.remaining-b.remaining||a.id-b.id);
    const overdue=data.factories.filter(f=>f.blocked).length;
    const upcoming=f=>!f.blocked&&!f.canRenovate&&f.remaining>0&&f.remaining<=14;
    const soonCount=data.factories.filter(upcoming).length;
    const ready=eligible.filter(f=>!f.blocked).length;
    const net=Math.max(0,eligible.reduce((sum,f)=>sum+f.cost*1000,0)-available);
    if (shortcut) {
      const reminders=[];
      if(overdue) reminders.push(overdue+" overdue · production paused");
      if(ready) reminders.push(ready+" due within "+data.earlyDays+" active days");
      if(eligible.length) reminders.push(money(net/1000)+" EMP after allowance");
      else reminders.push(data.factories.length?"Next due in "+data.factories[0].remaining+" active days":"No completed factories");
      summaryText.textContent=reminders.join(" · ");
      shortcut.setAttribute("data-state",overdue?"late":ready?"ready":"normal");
      shortcut.hidden=false;
    }
    timing.textContent=overdue ? "Production paused at overdue factories" :
      data.factories.length ? "Next due in "+data.factories[0].remaining+" active day"+(data.factories[0].remaining===1?"":"s") : "Renovation schedule";
    const stats=element("div",null,"ir-stats");
    function metric(label,value,cls) {
      const cell=element("div",null,cls);
      cell.append(element("span",label),element("b",value));
      stats.append(cell);
    }
    metric("Factories",data.factories.length);
    metric("Eligible",eligible.length);
    metric("Overdue",overdue,overdue?"ir-danger":"");
    metric("Upcoming · 14 days",soonCount);
    metric("Allowance",money(data.allowance)+" EMP");
    metric("Net for all eligible",money(net/1000)+" EMP");
    body.append(stats);
    body.append(element("div",(hasBalance?"Balance · "+money(balance/1000)+" EMP":"Balance unavailable · Refresh to use budget tools")+
      " · Eligible includes overdue. Upcoming excludes eligible factories.","ir-note"));
    if (data.next_expiry) body.append(element("div","Next allowance expiry · "+new Date(data.next_expiry).toLocaleString(),"ir-note"));
    if (!data.factories.length) {body.append(element("p","No completed standard factories yet.","ir-note"));return;}
    body.append(element("p",`Renovate in the last ${data.earlyDays} active days to keep production running. Weekly maintenance is separate.`+
      (data.dailyAP>0 ? ` Earn ${data.dailyAP} AP once per UTC day.` : ""),"ir-note"));
    const schedule=element("details",null,"ir-schedule");
    schedule.open=eligible.length>0 || overdue>0;
    schedule.append(element("summary","Factory schedule ("+data.factories.length+")"));
    const list=element("div",null,"ir-list");
    const selected=new Map();
    hasPicks=()=>selected.size>0;
    const summary=element("strong");
    summary.setAttribute("aria-live","polite");
    const pay=button("Renovate selected",submit);
    const warning=element("div",null,"ir-warning");
    warning.setAttribute("role","status");
    const filters=element("div",null,"ir-tools");
    function menu(label,options) {
      const control=element("select");
      control.setAttribute("aria-label",label);
      for (const [key,name] of options) {
        const opt=element("option",name);
        opt.value=key;
        control.append(opt);
      }
      control.value="";
      control.onchange=resetPage;
      return control;
    }
    const state=menu("Renovation status",[["","All factories"],["late","Overdue"],["ready","Eligible now"],
      ["soon","Upcoming · 14 days"],["selected","Selected only"]]);
    const tier=menu("Blueprint tier",[["","All tiers"],...[1,2,3,4,5].map(n=>[String(n),"B"+n])]);
    const search=element("input");
    search.type="search";
    search.value="";
    search.placeholder="Factory ID, land ID or name";
    search.setAttribute("aria-label",search.placeholder);
    search.oninput=resetPage;
    filters.append(state,tier,search);
    schedule.append(filters);
    const bulk=element("div",null,"ir-tools");
    const all=button("Select eligible",()=>choose("all"));
    const late=button("Overdue only",()=>choose("late"));
    const affordable=button("Fit balance",()=>choose("fit"));
    const budget=element("input");
    budget.type="text";
    budget.inputMode="decimal";
    budget.placeholder="EMP budget";
    budget.value="";
    budget.setAttribute("aria-label","Maximum EMP to pay after allowance");
    budget.oninput=()=>update();
    const apply=button("Fit budget",()=>choose("fit"));
    const clear=button("Clear selection",()=>{selected.clear();renderPage();});
    const hint=element("div","Quick selections replace your picks across all matching pages. Fit options prioritise overdue factories, then the nearest deadlines. Your budget caps EMP after allowance. Leave it blank to use Fit balance.","ir-note");
    const tools=element("div",null,"ir-tools");
    tools.append(budget,apply,clear);
    bulk.append(all,late,affordable);
    if (eligible.length) schedule.append(bulk,tools,hint);
    let page=0,maxMilli=0;
    const size=20;
    const pager=element("div",null,"ir-line ir-pager");
    const prev=button("Previous",()=>{page--;renderPage();});
    const next=button("Next",()=>{page++;renderPage();});
    const count=element("span");
    pager.append(prev,count,next);
    const matches=f=>{
      const term=search.value.trim().toLowerCase().replace(/^#/,"");
      return (!tier.value||String(f.tier)===tier.value) &&
        (!term||String(f.id)===term||String(f.land)===term||String(f.name).toLowerCase().includes(term)) &&
        (!state.value||({late:f.blocked,ready:f.canRenovate,soon:upcoming(f),selected:selected.has(f.id)})[state.value]);
    };
    function resetPage(){page=0;renderPage();}
    function cap(){
      const raw=budget.value.trim().replace(",",".");
      if (!raw) return Infinity;
      if (!/^\d+(\.\d{1,3})?$/.test(raw)) return NaN;
      const value=Math.round(Number(raw)*1000);
      return Number.isSafeInteger(value)?value:NaN;
    }
    function choose(mode) {
      const picks=eligible.filter(f=>matches(f)&&(mode!=="late"||f.blocked));
      let left=mode==="fit"?available+Math.min(balance,cap()):Infinity;
      if (!picks.length||Number.isNaN(left)) return;
      selected.clear();
      for (const f of picks) {
        if (f.cost*1000>left) continue;
        selected.set(f.id,f.cost);
        left-=f.cost*1000;
      }
      resetPage();
      if (!selected.size) warning.textContent="No matching factory fits this amount, including allowance.";
    }
    function update() {
      const total=[...selected.values()].reduce((a,b)=>a+b,0)*1000;
      maxMilli=Math.max(0,total-available);
      const limit=cap();
      const invalid=Number.isNaN(limit);
      affordable.disabled=all.disabled||!hasBalance||limit!==Infinity;
      apply.disabled=invalid||limit===Infinity||!hasBalance||!eligible.some(matches);
      clear.disabled=!selected.size;
      warning.textContent=invalid?"Enter a non-negative EMP budget with up to three decimal places.":
        selected.size>1000?"Select up to 1,000 factories per payment.":
        maxMilli>limit?"Over budget. Use Fit budget or reduce your selection.":
        maxMilli>balance?"Insufficient EMP. Use Fit balance or reduce your selection.":"";
      summary.textContent=!selected.size ? "Select factories to see your EMP cost." : `${selected.size} selected · ${money(total/1000)} EMP cost · ${money((total-maxMilli)/1000)} allowance · Pay ${money(maxMilli/1000)} EMP`;
      pay.disabled=!selected.size||!!warning.textContent;
      pay.textContent=!selected.size ? "Renovate selected" : maxMilli>0
        ? "Review payment · "+money(maxMilli/1000)+" EMP" : "Review renovation · 0 EMP";
    }
    function renderPage(){
      const rows=data.factories.filter(matches);
      const pages=Math.max(1,Math.ceil(rows.length/size));
      page=Math.max(0,Math.min(page,pages-1));
      count.textContent=rows.length+" factories · Page "+(page+1)+" of "+pages;
      prev.disabled=page===0;
      next.disabled=page+1>=pages;
      all.disabled=!rows.some(f=>f.canRenovate);
      late.disabled=!rows.some(f=>f.canRenovate&&f.blocked);

      list.replaceChildren();
      if (!rows.length) list.append(element("p","No matching factories.","ir-note"));
      for (const f of rows.slice(page*size,(page+1)*size)) addRow(f);
      list.scrollTop=0;
      update();
    }
    function addRow(f) {
      const row=element("label",null,"ir-row");
      const input=element("input");
      input.type="checkbox";
      input.checked=selected.has(f.id);
      input.onchange=()=>{
        if(input.checked) selected.set(f.id,f.cost);
        else selected.delete(f.id);
        if(state.value==="selected") renderPage();
        else update();
      };
      const name=element("span",null,"ir-name");
      const title=element("span",f.name);
      title.append(element("small",`#${f.id} · Land ${f.land}`+(f.tier?" · B"+f.tier:"")));
      if (f.canRenovate) name.append(input);
      name.append(title);
      const soon=f.remaining<=data.noticeDays;
      const note=f.blocked?"Overdue · Inactive":`${f.remaining} active day${f.remaining===1?"":"s"} left`+
        (f.canRenovate?" · Eligible":soon?" · Due soon":"");
      const chip=element("span",note,"ir-chip"+(f.blocked?" ir-late":f.canRenovate||soon?" ir-ready":""));
      row.append(name,chip,element("strong",money(f.cost)+" EMP"));
      list.append(row);
    }
    schedule.append(pager,list);
    renderPage();
    body.append(schedule);
    const actions=element("div",null,"ir-line ir-actions");
    if (!eligible.length) {
      const wait=data.factories[0].remaining-data.earlyDays;
      const info=element("div");
      info.append(element("strong",wait>0
        ? `Payment opens in ${wait} active day${wait===1?"":"s"}`
        : "No factories are eligible for payment yet."));
      info.append(element("div","Your allowance is applied first. You pay any balance in EMP."));
      pay.disabled=true;
      pay.textContent="Pay for renovation";
      actions.append(info,pay);
      body.append(actions);
      return;
    }
    actions.append(summary,pay);
    schedule.append(warning);
    schedule.append(actions);
    update();
    async function submit() {
      if (pay.disabled || !selected.size || !confirm(summary.textContent+"\nRenovate these factories now?")) return;
      const payload={username:owner,factoryIds:[...selected.keys()],revision:data.revision,maxMilli,requestKey:crypto.randomUUID()};
      reload.disabled=all.disabled=pay.disabled=true;
      schedule.inert=true;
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
    timing.textContent="";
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
        if (!reload.disabled && !hasPicks()) load();
      });
    }
    load().then(()=>{
      if (shortcut && !root.hidden && location.hash==="#renovation") open();
    });
  }
})();

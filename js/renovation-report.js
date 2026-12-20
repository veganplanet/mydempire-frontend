(() => {
  "use strict";
  const root=document.getElementById("renovation-report");
  if (!root) return;
  function el(tag,text,cls) {
    const node=document.createElement(tag);
    if (text!=null) node.textContent=text;
    if (cls) node.className=cls;
    return node;
  }
  function button(text,fn) {
    const b=el("button",text);
    b.type="button";
    b.onclick=fn;
    return b;
  }
  const amount=n=>n.toLocaleString("en-US",{maximumFractionDigits:3});
  const utc=t=>new Date(t).toISOString().slice(0,19).replace("T"," ")+" UTC";
  document.head.append(el("style",`
    #renovation-report {border-top:1px solid #d5dfec;margin-top:20px;padding-top:14px;min-width:0;color:#152c48}
    #renovation-report .rr-line {display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:space-between}
    #renovation-report :is(button,input,select) {width:auto;max-width:100%;min-width:0;margin:0;box-sizing:border-box;font-size:14px}
    #renovation-report :is(input,select) {padding:9px;border:1px solid #bdcadf;border-radius:8px;background:white;color:#183253}
    #renovation-report h3 {margin:6px 0}
    #renovation-report p {color:#475e7b;font-size:13px;line-height:1.5;margin:10px 0}
    #renovation-report .rr-metrics {display:grid;grid-template-columns:repeat(auto-fit,minmax(116px,1fr));gap:8px;margin:14px 0}
    #renovation-report .rr-metrics div {background:#eef5ff;border-radius:10px;padding:12px;font-size:12px;color:#385675}
    #renovation-report .rr-metrics b {display:block;font-size:19px;margin-top:6px;color:#123967;overflow-wrap:anywhere}
    #renovation-report .rr-scroll {max-height:465px;overflow:auto;border:1px solid #dbe4ef;border-radius:10px;margin:12px 0}
    #renovation-report table {width:100%;border-collapse:separate;border-spacing:0;margin:0;font-size:13px}
    #renovation-report :is(td,th) {padding:11px 9px;text-align:right;border:0;border-bottom:1px solid #e7ecf3;white-space:nowrap}
    #renovation-report th {position:sticky;top:0;background:#163456;color:white;z-index:1}
    #renovation-report :is(td,th):first-child {text-align:left;position:sticky;left:0}
    #renovation-report td:first-child {background:#fff}
    #renovation-report th:first-child {z-index:2}
    #renovation-report td button {color:#1257a5;background:none;padding:2px;border:0;box-shadow:none;text-decoration:underline}
    #renovation-report .rr-late {color:#b32620;font-weight:bold;background:#fff2f1}
    #renovation-report .rr-detail {padding:14px;background:#f3f7fc;border-radius:12px;scroll-margin-top:85px}
    #renovation-report .rr-detail table {background:white}
  `));
  const header=el("div",null,"rr-line");
  const refresh=button("Load player report",load);
  header.append(el("h3","Renovation by player"),refresh);
  const message=el("p","View factory deadlines, allowances and payments.");
  message.setAttribute("role","status");
  const body=el("div");
  root.append(header,message,body);
  function table(labels,rows) {
    const wrap=el("div",null,"rr-scroll"),grid=el("table"),head=grid.createTHead().insertRow();
    for (const label of labels) head.append(el("th",label));
    const tbody=grid.createTBody();
    for (const values of rows) {
      const row=tbody.insertRow();
      for (const value of values) row.insertCell().append(value);
    }
    wrap.append(grid);
    return wrap;
  }
  async function load() {
    refresh.disabled=true;
    body.replaceChildren();
    message.textContent="Loading renovation records…";
    try {
      const res=await fetch(API_BASE+"/admin/industrial-renovation/report",{cache:"no-store"});
      if (!res.ok) throw new Error([401,403].includes(res.status)?"Connect as admin and try again.":"Report unavailable. Check the backend deployment and retry.");
      const data=await res.json();
      if (!data.success) throw new Error("Report unavailable. Please retry.");
      refresh.textContent="Refresh report";
      message.textContent=(data.active?"Active":"Renovation inactive")+" · "+utc(data.asOf)+
        " · Includes standard factory owners and accounts with available allowance or payment history.";
      render(data);
    } catch(err) {message.textContent=err.message;}
    finally {refresh.disabled=false;}
  }
  function render(data) {
    const tools=el("div",null,"rr-line"),search=el("input"),filter=el("select");
    search.type="search";
    search.placeholder="Search @player";
    search.setAttribute("aria-label","Search player");
    filter.setAttribute("aria-label","Filter renovation records");
    for (const [key,label] of Object.entries({all:"All players",overdue:"Overdue",eligible:"Eligible now",payable:"EMP needed",available:"Has allowance",renovated:"Previously renovated"}))
      filter.add(new Option(label,key));
    tools.append(search,filter);
    const totals=el("div",null,"rr-metrics"),list=el("div"),detail=el("div");
    body.append(tools,totals,el("p","Select a player for details. Due in shows active days. EMP due covers all eligible factories after allowance. Paid EMP is the lifetime total."),list,detail);
    function update() {
      detail.replaceChildren();
      const term=search.value.trim().replace(/^@/,"").toLowerCase();
      const rows=data.players.filter(p=>p.username.toLowerCase().includes(term)&&(filter.value==="all"||p[filter.value]>0));
      totals.replaceChildren();
      for (const [label,key] of [["Players"],["Eligible","eligible"],["Overdue","overdue"],["Allowance EMP","available"],["EMP due","payable"],["Paid EMP","paid"]]) {
        const item=el("div",label);
        item.append(el("b",amount(key?rows.reduce((n,p)=>n+p[key],0):rows.length)));
        totals.append(item);
      }
      list.replaceChildren(rows.length?table(["Player","Factories","Due in","Eligible","Overdue","Allowance","EMP due","Renovated","Paid EMP"],
        rows.map(p=>[button("@"+p.username,()=>show(p)),p.factories.length,p.next==null?"—":p.next+" d",p.eligible,
          p.overdue?el("span",p.overdue,"rr-late"):0,amount(p.available),amount(p.payable),p.renovated,amount(p.paid)])):
        el("p","No matching players."));
    }
    function show(p) {
      const panel=el("div",null,"rr-detail"),head=el("div",null,"rr-line");
      head.append(el("h3","@"+p.username),button("Close details",()=>{detail.replaceChildren();search.focus();}));
      panel.append(head,el("p",`Eligible cost ${amount(p.cost)} EMP · Available allowance ${amount(p.available)} EMP · Balance due ${amount(p.payable)} EMP`+
        (p.nextExpiry?" · Next allowance expiry "+utc(p.nextExpiry):"")));
      if (p.factories.length) panel.append(table(["Factory","Land","Tier","Active days left","Payment","Cost EMP"],p.factories.map(f=>
        ["#"+f.id+" · "+f.name,f.land,"B"+f.tier,f.remaining,!data.active?"Paused":f.blocked?el("span","Overdue","rr-late"):
          f.canRenovate?"Eligible":f.remaining>data.earlyDays?"In "+(f.remaining-data.earlyDays)+" active days":"Unavailable",amount(f.cost)])));
      panel.append(el("h3","Payment history"),el("p",`Lifetime · ${p.renovated} factory renovations · ${amount(p.used)} EMP allowance used · ${amount(p.paid)} EMP paid`));
      if (p.payments.length) panel.append(el("p","Latest 10 payments, in EMP"),table(["Date","Factories","Cost","Allowance used","Paid"],
        p.payments.map(r=>[utc(r.at),r.count,amount(r.cost),amount(r.used),amount(r.paid)])));
      else panel.append(el("p","No payments recorded."));
      detail.replaceChildren(panel);
      panel.scrollIntoView({block:"start"});
    }
    search.oninput=filter.onchange=update;
    update();
  }
})();

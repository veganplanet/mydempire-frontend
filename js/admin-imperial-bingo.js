(() => {
  "use strict";
  const root=document.querySelector('[data-admin-panel="imperial-bingo"]');if(!root)return;
  const el=id=>document.getElementById("ib-admin-"+id);
  const api=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com";
  const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);return n;};
  let data=null,busy=false;
  const names=["First Bingo","Double Bingo","Triple Bingo","Imperial Blackout"];
  async function request(path="",opts={}){
    const res=await fetch(api+"/admin/imperial-bingo"+path,{...opts,cache:"no-store",headers:{"Content-Type":"application/json",...(opts.headers||{})}});
    const d=await res.json();if(!res.ok||!d.success)throw Error(d.error||"Request failed.");return d;
  }
  function render(){
    const s=data.settings;
    el("phase").textContent=data.active?"Active":s.enabled?"Scheduled for "+new Date(s.starts_at).toISOString().replace("T"," ").slice(0,16)+" UTC":"Disabled — no player-facing Bingo.";
    el("enable").checked=s.enabled;
    s.rewards.forEach((r,i)=>el("reward-"+i).value=r);
    el("catalog").replaceChildren(...data.catalog.map(item=>{
      const row=node("tr"), enabled=node("input"), pct=node("input");
      enabled.type="checkbox";enabled.checked=!s.disabled_activities.includes(item.key);enabled.dataset.key=item.key;enabled.setAttribute("aria-label",item.label+" enabled");
      pct.type="number";pct.min=25;pct.max=200;pct.step=1;pct.value=s.target_percent?.[item.key]??100;pct.dataset.target=item.key;pct.setAttribute("aria-label",item.label+" target percentage");
      const a=node("td",item.label),b=node("td"),c=node("td");b.append(enabled);c.append(pct);row.append(a,b,c);return row;
    }));
    renderPlayers();
  }
  function renderPlayers(){
    const text=el("search").value.trim().toLowerCase();
    const rows=data?.players.filter(p=>p.username.includes(text))||[];
    el("players").replaceChildren(...rows.map(p=>{
      const row=node("tr");for(const val of ["@"+p.username,p.week_start,p.claimed+"/4",p.ap_earned,p.blackout?"Yes":"No"])row.append(node("td",val));
      const td=node("td"),btn=node("button","View board");btn.type="button";btn.onclick=()=>detail(p);td.append(btn);row.append(td);return row;
    }));
    if(!rows.length){const tr=node("tr"),td=node("td","No issued boards.");td.colSpan=6;tr.append(td);el("players").append(tr);}
  }
  async function detail(p){
    el("detail").replaceChildren(node("p","Loading private board…"));
    try{
      const d=await request("/player/"+encodeURIComponent(p.username)+"?week="+encodeURIComponent(p.week_start));
      const view=el("detail");view.replaceChildren(node("h3","@"+p.username+" — "+p.week_start));
      if(!d.board){view.append(node("p","Board not found."));return;}
      const list=node("ol");d.board.squares.forEach(t=>list.append(node("li",t.label+" — "+t.progress+" / "+t.target+(t.completed?" ✓":""))));view.append(list,node("p",d.board.lines+"/8 lines · "+d.board.ap_earned+" AP claimed"));
    }catch(e){el("detail").textContent=e.message;}
  }
  function inputs(){
    const value=id=>Number(el(id).value);
    return {enabled:el("enable").checked,rewards:names.map((_,i)=>value("reward-"+i)),
      disabled_activities:Array.from(el("catalog").querySelectorAll("input[data-key]")).filter(e=>!e.checked).map(e=>e.dataset.key),
      target_percent:Object.fromEntries(Array.from(el("catalog").querySelectorAll("input[data-target]")).map(e=>[e.dataset.target,Number(e.value)]))};
  }
  async function load(msg=""){
    if(busy)return;busy=true;el("refresh").disabled=true;el("save").disabled=true;
    try{data=await request();render();el("status").textContent=msg||"Settings loaded.";}
    catch(e){el("status").textContent=e.message;}
    finally{busy=false;el("refresh").disabled=false;el("save").disabled=!data;}
  }
  el("refresh").onclick=()=>load();
  el("search").oninput=renderPlayers;
  el("form").onsubmit=async e=>{
    e.preventDefault();if(busy||!data)return;
    const next=inputs();
    if(next.enabled&&!data.settings.enabled&&!confirm("Schedule Imperial Bingo for the next full Monday UTC cycle? This will not start before 11 January 2027."))return;
    busy=true;el("save").disabled=true;
    try{await request("/settings",{method:"POST",body:JSON.stringify(next)});busy=false;await load("Settings saved.");}
    catch(e){el("status").textContent=e.message;busy=false;el("save").disabled=false;}
  };
  new MutationObserver(()=>{if(root.classList.contains("active"))load();}).observe(root,{attributes:true,attributeFilter:["class"]});
  if(root.classList.contains("active"))load();
  const apPanel=document.querySelector('[data-admin-panel="activity-wheel"]');
  const apForm=document.getElementById("ib-ap-form"),apSave=document.getElementById("ib-ap-save"),apStatus=document.getElementById("ib-ap-status");
  let apBusy=false;
  async function apRequest(opts={}){const r=await fetch(api+"/admin/activity-ap",{...opts,cache:"no-store",headers:{"Content-Type":"application/json"}});const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||"AP settings unavailable.");return d;}
  async function loadAp(){if(apBusy)return;apBusy=true;apSave.disabled=true;try{const d=await apRequest();el("pack").value=d.pack_ap;el("vote").value=d.vote_ap;apStatus.textContent="Activity AP settings loaded.";apSave.disabled=false;}catch(e){apStatus.textContent=e.message;}finally{apBusy=false;}}
  apForm.onsubmit=async e=>{e.preventDefault();if(apBusy)return;apBusy=true;apSave.disabled=true;try{await apRequest({method:"POST",body:JSON.stringify({pack_ap:Number(el("pack").value),vote_ap:Number(el("vote").value)})});apStatus.textContent="Activity AP settings saved.";}catch(e){apStatus.textContent=e.message;}finally{apBusy=false;apSave.disabled=false;}};
  new MutationObserver(()=>{if(apPanel.classList.contains("active"))loadAp();}).observe(apPanel,{attributes:true,attributeFilter:["class"]});
  if(apPanel.classList.contains("active"))loadAp();
})();

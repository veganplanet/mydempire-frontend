(() => {
  "use strict";
  const el=id=>document.getElementById("rb-admin-"+id);
  const api=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com";
  let data=null,busy=false,page=0;
  const pageSize=20;
  const fmt=n=>Number(n||0).toLocaleString("en-US",{maximumFractionDigits:3});
  const utc=value=>value?new Date(value).toISOString().replace("T"," ").replace(".000Z"," UTC"):"—";
  const node=(tag,text,cls)=>{const v=document.createElement(tag);if(text!==undefined)v.textContent=String(text);if(cls)v.className=cls;return v;};
  const card=(label,value,small)=>{const v=node("div",undefined,"card");v.append(node("div",label,"label"),node("div",value,"value"));if(small)v.append(node("div",small,"small"));return v;};
  function row(values){const tr=node("tr");for(const value of values)tr.append(node("td",value??"—"));return tr;}
  function empty(tbody,count,label){const td=node("td",label);td.colSpan=count;const tr=node("tr");tr.append(td);tbody.replaceChildren(tr);}
  function busyState(){
    el("refresh").disabled=busy;
    el("registration").disabled=busy||!data||data.event.phase==="CLOSED";
    el("hold").disabled=busy||!data;
  }
  async function request(path,options={}){
    const response=await fetch(api+"/admin/empire-rebirth"+path,{...options,cache:"no-store",headers:{"Content-Type":"application/json",...(options.headers||{})}});
    const body=await response.json();
    if(!response.ok||!body.success)throw Error(body.error||"Empire Rebirth request failed.");
    return body;
  }
  function renderPlayers(){
    if(!data)return;
    const q=el("search").value.trim().replace(/^@/,"").toLowerCase();
    const rows=data.players.filter(p=>p.username.toLowerCase().includes(q));
    const pages=Math.max(1,Math.ceil(rows.length/pageSize));page=Math.max(0,Math.min(page,pages-1));
    const start=new Date(data.event.start);
    const dates=Array.from({length:7},(_,i)=>new Date(+start+i*86400000).toISOString().slice(0,10));
    el("player-head").replaceChildren(...["Player","Registered UTC",...dates.map(d=>d.slice(8)+" Jan"),"Total RE","Milestone","Draw eligible","Personal reward"].map(t=>node("th",t)));
    const target=el("player-rows");
    if(!rows.length)empty(target,13,"No matching registrations.");
    else target.replaceChildren(...rows.slice(page*pageSize,(page+1)*pageSize).map(p=>row(["@"+p.username,utc(p.registered_at),...dates.map(d=>fmt(p.daily[d]||0)),fmt(p.total_re),p.milestone.re+" RE",p.draw_eligible?"Yes":"No",p.personal_status.replaceAll("_"," ")])));
    el("player-count").textContent=rows.length+" of "+data.players.length+" players";
    el("page").textContent="Page "+(page+1)+" of "+pages;el("prev").disabled=page===0;el("next").disabled=page>=pages-1;
  }
  function materialText(m){return [fmt(m.emp)+" EMP",fmt(m.ap)+" AP",fmt(m.smp)+" SMP",fmt(m.fragment)+" Fragment"].join(" · ");}
  function rewardLabel(r){return r.reward_key==="PERSONAL"?materialText(r.reward):r.reward.label||r.reward_key;}
  function render(){
    const {settings:s,event:e}=data;
    el("phase").textContent=e.phase+" · Start "+utc(e.start)+" · Close "+utc(e.end)+" · Draw "+utc(e.draw_at);
    el("registration").textContent=s.registration_open?"Close new registrations":"Open new registrations";
    el("registration").className=s.registration_open?"danger":"primary";
    el("hold").textContent=s.reward_hold?"Resume reward distribution":"Hold reward distribution";
    el("hold").className=s.reward_hold?"primary":"danger";
    el("metrics").replaceChildren(card("Registration",s.registration_open?"Open":"Closed",s.registration_override===null?"Using Render default":"Admin override"),
      card("Distribution",s.reward_hold?"On hold":"Automatic"),card("Registered players",fmt(data.registration_count)),card("Registration fees",fmt(data.registration_fees_emp)+" EMP"),
      card("Community RE",fmt(e.community_re)+" / 6,000"),card("Draw eligible",fmt(e.eligible_count)));
    renderPlayers();
    el("districts").replaceChildren(...e.prizes.map(p=>{
      const v=card(p.district,fmt(p.progress)+" / 1,200 RE",p.label+" · "+(p.unlocked?"Unlocked":"Locked"));
      const meter=node("progress");meter.max=1200;meter.value=p.progress;meter.style.width="100%";meter.setAttribute("aria-label",p.district+" RE");v.append(meter);return v;
    }));
    const draw=el("draw");draw.replaceChildren(node("p","350 RE minimum · one equal entry per player · one prize guaranteed (3 HIVE if no unlocked major prize)."));
    if(e.frozen_eligible_players!==null&&e.frozen_eligible_players!==undefined){
      const details=node("details");details.append(node("summary","Frozen eligible list ("+e.frozen_eligible_players.length+")"),node("p","Frozen "+utc(e.closed_at)),node("p",e.frozen_eligible_players.map(u=>"@"+u).join(", ")||"No eligible players"));draw.append(details);
    }
    if(e.proof){
      draw.append(node("p","Hive block #"+e.proof.block.number+" · "+utc(e.proof.block.time)));
      const details=node("details");const pre=node("pre",JSON.stringify(e.proof,null,2));pre.style.cssText="max-height:360px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere";details.append(node("summary","Full verifiable Hive draw record"),pre);draw.append(details);
    }else draw.append(node("p","Draw proof will be published after the scheduled irreversible Hive block."));
    const liabilities=el("liabilities");
    liabilities.replaceChildren(...[["EMP","emp"],["AP","ap"],["SMP","smp"],["Fragments","fragment"]].map(([label,k])=>card("Earned "+label,fmt(data.personal_totals[k]),"Outstanding: "+fmt(data.personal_outstanding[k]))),card("Unlocked major HIVE prizes",fmt(data.hive_unlocked)+" HIVE"),card("Guaranteed 3 HIVE prizes",fmt(data.projected_consolation_count)+" players",fmt(data.projected_consolation_hive)+" HIVE at current standings"),card("Projected total HIVE",fmt(data.projected_hive_total)+" HIVE"),card("Maximum HIVE reserve",fmt(data.max_hive_reserve)+" HIVE","Current registered population"),card("HIVE pending / paid",fmt(data.hive_outstanding)+" / "+fmt(data.hive_paid),"Actual draw payouts"));
    el("wallet").textContent="HIVE prize source: @"+data.hive_source+" · "+(data.hive_key_configured?"Signing key configured (authority checked before transfer)":"Signing key not configured")+" · Ensure sufficient liquid HIVE; current maximum reserve "+fmt(data.max_hive_reserve)+" HIVE.";
    const rewardRows=el("rewards");
    if(data.rewards.length)rewardRows.replaceChildren(...data.rewards.map(r=>row(["@"+r.username,rewardLabel(r),r.status,[r.tx_id,r.last_error].filter(Boolean).join(" — ")||"—",utc(r.paid_at)])));
    else empty(rewardRows,5,"No payout records yet. Earned personal rewards become due at closure.");
    const audit=el("audit");
    if(data.audit.length)audit.replaceChildren(...data.audit.map(a=>row([utc(a.changed_at),(a.before_settings.registration_enabled?"Open":"Closed")+" → "+(a.after_settings.registration_enabled?"Open":"Closed"),(a.before_settings.reward_hold?"Held":"Automatic")+" → "+(a.after_settings.reward_hold?"Held":"Automatic")])));
    else empty(audit,3,"No administrative changes yet.");
    busyState();
  }
  async function load(){
    if(busy)return;busy=true;busyState();el("status").textContent="Loading event status…";
    try{data=await request("");render();el("status").textContent="Last updated "+utc(data.event.server_time);}
    catch(e){data=null;el("status").textContent=e.message||"Unable to load event monitoring.";}
    finally{busy=false;busyState();}
  }
  async function save(key,value,message){
    if(busy||!data||!confirm(message))return;
    busy=true;busyState();el("status").textContent="Saving…";
    try{const result=await request("/settings",{method:"POST",body:JSON.stringify({[key]:value})});
      data.settings=result.settings;render();
      data=await request("");render();el("status").textContent="Control updated. "+utc(data.settings.updated_at);
    }catch(e){data=null;el("status").textContent=(e.message||"Unable to update control.")+" Refresh to verify current settings.";}
    finally{busy=false;busyState();}
  }
  el("refresh").onclick=load;
  el("registration").onclick=()=>data&&save("registration_enabled",!data.settings.registration_open,data.settings.registration_open?"Close new registrations? Existing registrations and RE are preserved.":"Open new registrations for 100 EMP until event closure?");
  el("hold").onclick=()=>data&&save("reward_hold",!data.settings.reward_hold,data.settings.reward_hold?"Resume automatic Empire Rebirth rewards? All earned pending rewards will be processed by the scheduler.":"Hold new Empire Rebirth reward distributions? Scoring and draw selection will continue.");
  el("search").oninput=()=>{page=0;renderPlayers();};
  el("prev").onclick=()=>{page--;renderPlayers();};el("next").onclick=()=>{page++;renderPlayers();};
  window.MDEAdminRebirth=load;
  setInterval(()=>{if(document.querySelector('[data-admin-panel="empire-rebirth"]')?.classList.contains("active"))load();},30000);
})();

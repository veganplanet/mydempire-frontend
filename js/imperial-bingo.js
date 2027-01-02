(() => {
  "use strict";
  const el=id=>document.getElementById("bingo-"+id);
  const panel=document.getElementById("culture-panel");
  if(!panel)return;
  const api=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com";
  const own=()=>window.MDEAuth?.getUsername()||"";
  const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
  const fmt=n=>Number(n||0).toLocaleString("en-US");
  const labels=["First Bingo","Double Bingo","Triple Bingo","Imperial Blackout"];
  let active=false,generation=0;
  function select(bingo){
    el("voting").hidden=bingo;
    el("view").hidden=!bingo;
    el("tab-vote").setAttribute("aria-selected",String(!bingo));
    el("tab-bingo").setAttribute("aria-selected",String(bingo));
    el("tab-vote").tabIndex=bingo?-1:0;el("tab-bingo").tabIndex=bingo?0:-1;
    if(bingo)load();
  }
  async function request(path,opts={}){
    const r=await fetch(api+"/imperial-bingo"+path,{...opts,cache:"no-store",headers:{"Content-Type":"application/json",...(opts.headers||{})}});
    const data=await r.json();if(!r.ok||!data.success)throw Error(data.error||"Unable to load Imperial Bingo.");return data;
  }
  async function check(){
    try{
      const data=await request("/status");active=data.active===true;
      el("tabs").hidden=!active;
      el("vote-ap").hidden=!active||data.vote_ap<=0;
      el("vote-ap").textContent="Your first valid Empire Culture vote each UTC week earns "+fmt(data.vote_ap)+" AP.";
      if(!active){generation++;select(false);el("boards").replaceChildren();}
    }catch(_){
      // Old backend / temporary error: keep established voting page available.
      active=false;el("tabs").hidden=true;el("vote-ap").hidden=true;generation++;select(false);el("boards").replaceChildren();
    }
  }
  function renderBoard(board,user,previous){
    const card=node("section",undefined,"ib-card");
    const title=node("div",undefined,"ib-title");
    title.append(node("h3",previous?"Previous week": "Your weekly board"),node("span","Week of "+board.week_start+" UTC","ib-week"));
    card.append(title);
    const completed=board.squares.filter(s=>s.completed).length;
    const summary=node("div",undefined,"ib-summary");
    for(const [key,v] of [["Activities",completed+"/9"],["Bingo lines",board.lines+"/8"],["AP claimed",fmt(board.ap_earned)]]){
      const metric=node("div");metric.append(node("span",key),node("strong",v));summary.append(metric);
    }
    card.append(summary);
    const grid=node("div",undefined,"ib-grid");
    board.squares.forEach(s=>{
      const square=node("div",undefined,"ib-square"+(s.completed?" complete":"")+(s.key==="pack"?" pack":""));
      const mark=node("span",s.completed?"✓":s.key==="pack"?"◇":"○","ib-mark");
      mark.setAttribute("aria-hidden","true");
      const desc=node("strong",s.label);const amount=node("span",fmt(Math.min(s.progress,s.target))+" / "+fmt(s.target),"ib-amount");
      const bar=node("progress");bar.max=s.target;bar.value=Math.min(s.progress,s.target);bar.setAttribute("aria-label",s.label+" progress");
      square.append(mark,desc,amount,bar);grid.append(square);
    });
    card.append(grid);
    if(board.blackout)card.append(node("p","Imperial Blackout complete!","ib-celebrate"));
    const rewards=node("div",undefined,"ib-rewards");
    for(const m of board.milestones){
      const row=node("div",undefined,"ib-reward");
      row.append(node("span",m.claimed?"✓":m.unlocked?"◇":"○"),node("span",labels[m.id]),node("strong","+"+fmt(m.ap)+" AP"),node("small",m.claimed?"Claimed":m.unlocked?"Ready":"Locked"));
      rewards.append(row);
    }
    card.append(rewards);
    const actions=node("div",undefined,"ib-actions");
    const btn=node("button","Claim available AP","ib-primary");
    const canClaim=board.milestones.some(m=>m.unlocked&&!m.claimed)&&Date.parse(board.claim_until)>Date.now();
    btn.type="button";btn.disabled=!canClaim;
    btn.onclick=async()=>{
      if(own()!==user){el("boards").replaceChildren();load();return;}
      btn.disabled=true;el("status").textContent="Claiming eligible rewards…";
      try{const result=await request("/player/"+encodeURIComponent(user)+"/claim",{method:"POST",body:JSON.stringify({week_start:board.week_start})});
        await load(result.awarded?fmt(result.awarded)+" AP claimed.":"No new rewards to claim.");
      }catch(e){el("status").textContent=e.message;btn.disabled=false;}
    };
    actions.append(btn,node("small",previous?"Claim by "+board.claim_until.slice(0,10)+" 00:00 UTC":"Ends "+board.ends_at.slice(0,10)+" 00:00 UTC"));card.append(actions);
    return card;
  }
  async function load(message=""){
    const current=++generation;
    const user=own();
    el("boards").replaceChildren();
    if(!user){el("status").textContent="Connect your wallet with a signed player session to see your private board.";return;}
    el("refresh").disabled=true;el("status").textContent="Loading your private Bingo board…";
    try{
      const data=await request("/player/"+encodeURIComponent(user));
      if(current!==generation||own()!==user)return;
      if(!data.active){active=false;el("tabs").hidden=true;select(false);return;}
      el("status").textContent=message||data.reason||"";
      if(data.board)el("boards").append(renderBoard(data.board,user,false));
      if(data.previous&&data.previous.milestones.some(m=>m.unlocked&&!m.claimed))el("boards").append(renderBoard(data.previous,user,true));
      if(data.history?.length){
        const history=node("details",undefined,"ib-card");history.append(node("summary","Previous Bingo achievements"));
        for(const entry of data.history)history.append(node("p",entry.week_start+" · "+fmt(entry.ap_earned)+" AP"+(entry.blackout?" · Imperial Blackout":"")));
        el("boards").append(history);
      }
    }catch(e){if(current===generation)el("status").textContent=e.message;}
    finally{if(current===generation)el("refresh").disabled=false;}
  }
  el("tab-vote").onclick=()=>select(false);
  el("tab-bingo").onclick=()=>{if(active)select(true);};
  el("tabs").addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();const show=e.key==="End"||(e.key!=="Home"&&el("tab-vote").getAttribute("aria-selected")==="true");select(show);el(show?"tab-bingo":"tab-vote").focus();
  });
  el("refresh").onclick=()=>load();
  new MutationObserver(()=>{if(panel.style.display!=="none")check();}).observe(panel,{attributes:true,attributeFilter:["style"]});
  window.addEventListener("storage",()=>{generation++;el("boards").replaceChildren();if(!el("view").hidden)load();});
  if(panel.style.display!=="none")check();
})();

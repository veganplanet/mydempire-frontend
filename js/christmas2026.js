(() => {
  "use strict";
  const root=document.getElementById("christmas-2026");
  if (!root) return;
  const admin=root.dataset.place==="admin", archive=root.dataset.place==="archive";
  const url=admin?API_BASE+"/admin/christmas-2026":archive?
    "https://mydempire-backend-1.onrender.com/christmas-2026":shopApiUrl("/christmas-2026");
  const fmt=n=>n.toLocaleString("en-US");
  const el=(parent,tag,text,cls="")=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    parent.append(node);
    return node;
  };
  const shop=root.dataset.place==="shop";
  const warning=shop && document.getElementById("bonanza-early-warning");
  function purchaseNotice(message=""){
    if (!warning) return;
    warning.textContent=message;
    warning.hidden=!message;
  }
  function startClock(){
    const panel=el(root,"div","","xmas-launch");
    const title=el(panel,"div","Christmas Bonanza starts in","xmas-launch-title");
    const clock=el(panel,"div","","xmas-clock");
    clock.setAttribute("role","timer");
    const digits=["Days","Hours","Minutes","Seconds"].map(label=>{
      const cell=el(clock,"div","");
      const value=el(cell,"b","00");
      el(cell,"span",label);
      return value;
    });
    el(panel,"div","Buying 50 packs before the start will not qualify for bonus EMP.","xmas-caution");
    purchaseNotice("Christmas Bonanza starts on 21 Dec at 00:00 UTC. Buying 50 packs now will not qualify for bonus EMP.");
    return seconds=>{
      digits.forEach((node,i)=>{
        const value=String(Math.floor(seconds/[86400,3600,60,1][i])%[1000,24,60,60][i]).padStart(2,"0");
        if(node.textContent!==value)node.textContent=value;
      });
      if(!seconds){
        title.textContent="Checking event status…";
        purchaseNotice("Christmas Bonanza eligibility is unconfirmed. Wait for LIVE before paying for the bonus.");
      }
    };
  }
  let timer, busy=false, stopped=false, last="";
  function render(s) {
    const done=s.phase==="completed";
    root.hidden=!admin && (!s.visible || archive!==done);
    if (root.hidden) { clearInterval(timer); last=""; purchaseNotice(); return; }
    const signature=JSON.stringify({...s,now:0});
    if (signature===last) return;
    last=signature;
    clearInterval(timer);
    root.replaceChildren();
    purchaseNotice(s.phase==="paused"?"Christmas Bonanza is paused. Purchases during the pause do not qualify.":"");
    const top=el(root,"div","","xmas-top");
    el(top,"span","✦   MYDEMPIRE   /   DECEMBER 2026","xmas-kicker");
    el(top,"span",s.phase.toUpperCase(),"xmas-badge");
    el(root,"h2","Christmas Bonanza");
    el(root,"p","21 Dec 2026 at 00:00 UTC through 3 Jan 2027 at 23:59 UTC");
    const launch=shop && s.phase==="scheduled" ? startClock() : null;
    const stats=el(root,"div","","xmas-stats");
    el(stats,"strong",done?fmt(s.issued)+" EMP awarded":fmt(s.next)+" EMP · "+(s.phase==="live"?"next gift":"next tier"));
    el(stats,"span",done?s.winners.length+" of 5 gifts claimed":s.remaining+" of 5 gifts left");
    if (!done) {
      const countdown=launch?null:el(stats,"span","");
      const offset=s.now-Date.now();
      const tick=()=>{
        const now=Date.now()+offset;
        const start=now<s.start;
        const delta=Math.max(0,Math.ceil(((start?s.start:s.end)-now)/1000));
        if (launch) launch(start?delta:0);
        else countdown.textContent=(start?"Starts in ":"Ends in ")+Math.floor(delta/86400)+"d "+
          [3600,60,1].map((n,i)=>String(Math.floor(delta/n)%(i?60:24)).padStart(2,"0")).join(":");
        if (!delta || (s.phase==="scheduled" && !start)) {clearInterval(timer);sync();}
      };
      timer=setInterval(tick,1000);
      tick();
    }
    const gifts=el(root,"div","","xmas-gifts");
    s.gifts.forEach((gift,i)=>{
      const w=s.winners[i];
      const row=el(gifts,"div","",w?"claimed":i===s.winners.length && s.phase==="live"?"next":"");
      el(row,"small","GIFT 0"+(i+1));
      el(row,"b",fmt(gift)+" EMP");
      if (w) {
        el(row,"span","@"+w.username);
        const link=el(row,"a","Hive proof ↗");
        link.href="https://hivehub.dev/tx/"+encodeURIComponent(w.txid);
        link.target="_blank";link.rel="noopener noreferrer";
        if (admin) el(row,"small","Order #"+w.order_id+" · 50 packs");
      } else el(row,"span",done?(s.finalizing?"Verifying":"Unclaimed"):
        i===s.winners.length && s.phase==="live"?"Next":"Available on turn");
    });
    el(root,"p","Buy 50 Genesis Packs in one direct HIVE payment via Hive Keychain. One gift per Hive account. Smaller orders cannot be combined. Wallet HIVE, EMP, admin and test accounts are excluded.");
    el(root,"p","The first five eligible payments win in Hive blockchain order. Bonuses are credited after final verification. A displayed gift is not reserved at checkout.");
    if (s.phase==="paused") el(root,"p","Purchases during the pause do not qualify.");
    if (s.finalizing) el(root,"p","Entries closed. Final payments are being verified.");
    if (admin) {
      el(root,"p",fmt(s.issued)+" / "+fmt(s.gifts.reduce((sum,gift)=>sum+Number(gift),0))+" EMP issued · "+(s.winners.length*50)+" qualifying packs · "+s.remaining+" unclaimed slots");
      el(root,"p",s.checked?"Last Hive check "+new Date(s.checked).toUTCString():"No Hive check recorded yet.");
      if (s.waiting) el(root,"p","Settlement waiting for paid order #"+s.waiting+" to complete. Check this order before later gifts can be paid.");
      const group=el(root,"div","","xmas-actions");
      if (!done) {
        el(root,"p","Pause keeps the offer visible. Disable hides it. Earlier eligible payments still settle. The deadline stays fixed.");
        for (const [mode,label] of [["enabled","Enable"],["paused","Pause"],["disabled","Disable"]]) {
          const btn=el(group,"button",label);btn.type="button";btn.disabled=s.mode===mode;
          btn.onclick=()=>sync(mode);
        }
      }
      el(group,"button","Refresh").onclick=()=>sync();
    } else if (s.phase==="live") {
      const btn=el(root,"button","Preview 50 packs ↓");
      btn.type="button";
      btn.onclick=()=>{
        const input=document.getElementById("pack-qty");
        input.value="50";input.dispatchEvent(new Event("input",{bubbles:true}));
        input.focus({preventScroll:true});input.scrollIntoView({block:"center",behavior:"smooth"});
      };
    }
  }
  async function sync(mode) {
    if (busy) return;
    busy=true;
    try {
      const response=await fetch(url,mode?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode})}:{cache:"no-store"});
      if (!response.ok) throw Error();
      const data=await response.json();
      render(data);
      stopped=data.phase==="completed" && !data.finalizing;
    } catch {
      last=""; clearInterval(timer);
      if (!root.hidden) purchaseNotice("Christmas Bonanza status is unavailable. Bonus eligibility cannot be confirmed.");
      if (admin || !root.hidden) {
        root.replaceChildren();
        el(root,"p","Christmas status unavailable. Refresh before relying on gift availability.");
        el(root,"button","Refresh").onclick=()=>sync();
      }
    } finally {busy=false;}
  }
  if (admin) {
    const panel=root.closest("[data-admin-panel]");
    new MutationObserver(()=>{if(panel.classList.contains("active"))sync();})
      .observe(panel,{attributes:true,attributeFilter:["class"]});
    if (panel.classList.contains("active")) sync();
  } else sync();
  setInterval(()=>{
    if (!stopped && !document.hidden && (!admin || root.closest("[data-admin-panel]").classList.contains("active"))) sync();
  },30000);
})();

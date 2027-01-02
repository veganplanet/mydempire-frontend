(() => {
  "use strict";
  const api = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:10000" : "https://mydempire-backend-1.onrender.com";
  const byId=id=>document.getElementById(id);
  const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
  const card=(label,value,detail)=>{const el=make("div",undefined,"live-card");el.append(make("strong",label),make("div",value));if(detail)el.append(make("small",detail));return el;};
  const line=(label,value,done)=>{const el=make("div",undefined,"live-line"+(done?" done":""));el.append(make("span",label),make("strong",value));return el;};
  let version=0;
  async function render(event){
    const generation=++version;
    if(!event){byId("rb-live-state").textContent="Event progress is temporarily unavailable. The registration panel remains available.";return;}
    byId("rb-live-state").textContent=({REGISTRATION:"Registration phase • RE starts January 1 at 00:00 UTC",ACTIVE:"LIVE • Daily RE allowance resets at 00:00 UTC; your event total accumulates",CLOSED:"Event closed • Final results and rewards"})[event.phase]+(event.reward_hold?" • Reward distribution temporarily on hold":"")+" | Last updated "+new Date(event.server_time).toUTCString();
    const community=byId("rb-community");
    const goal=make("progress");goal.max=6000;goal.value=Math.min(event.community_re,6000);goal.setAttribute("aria-label","Community restoration progress");
    const districts=make("div",undefined,"live-grid");
    for(const p of event.prizes){const tile=card(p.district,p.progress+" / 1,200 RE",p.label+" • "+(p.unlocked?"Unlocked":"Locked"));const meter=make("progress");meter.max=1200;meter.value=p.progress;meter.setAttribute("aria-label",p.district+" restoration");tile.append(meter);districts.append(tile);}
    community.replaceChildren(make("h3","Community restoration"),make("strong",event.community_re+" / 6,000 RE"),goal,districts,make("p",event.eligible_count+" players eligible for the draw."));
    const milestones=byId("rb-milestones"),ml=make("div",undefined,"live-list");
    for(const m of event.milestones)ml.append(line(m.re+" total RE",m.emp+" EMP · "+m.ap+" AP"+(m.smp?" · 1 SMP":"")+(m.fragment?" · 1 Fragment":"")));
    milestones.replaceChildren(make("h3","Personal milestone rewards — entire event"),make("p","Milestones use your total RE accumulated throughout 1–7 January 2027 (UTC), not your daily RE. Only the highest milestone achieved is awarded automatically after closure; rewards are not cumulative."),ml);
    const draw=byId("rb-draw");
    draw.replaceChildren(make("h3","Verifiable Hive draw"),make("p","8 January 2027, 13:00 UTC • 350 total event RE required • one equal entry per eligible player • exactly one prize per eligible player."));
    draw.append(make("p","The first irreversible Hive block at or after the scheduled time seeds SHA-256(block ID:username). Ascending hash order wins the unlocked prizes, highest prize first."));
    if(event.consolation_hive)draw.append(make("p","Every remaining eligible player receives "+event.consolation_hive+" HIVE, even if fewer than five major prizes are unlocked."));
    if(event.frozen_eligible_players){
      const frozen=make("details");frozen.append(make("summary","Frozen eligible list ("+event.frozen_eligible_players.length+" players)"),make("p","Frozen at "+new Date(event.closed_at).toUTCString()),make("pre",event.frozen_eligible_players.map(u=>"@"+u).join("\n")||"No eligible players","proof-code"));draw.append(frozen);
    }
    if(event.hive_prize_source)draw.append(make("p","HIVE prizes are paid from @"+event.hive_prize_source+"."));
    if(event.proof){const proof=event.proof;draw.append(make("p","Hive block #"+proof.block.number+" • "+proof.block.id+" • "+proof.block.time));
      const winners=make("div",undefined,"live-list");
      for(const w of proof.winners){const payout=event.payouts.find(p=>p.reward_key===w.key&&p.username===w.username);winners.append(line(w.label+" — @"+w.username,payout?.status||"PENDING",payout?.status==="PAID"));}
      if(!proof.winners.length)winners.append(make("p","No eligible players."));
      const details=make("details");details.append(make("summary","Full public verification record"),make("pre",JSON.stringify(proof,null,2),"proof-code"));draw.append(winners,details);
    }else draw.append(make("p","Draw results appear after the scheduled Hive block becomes irreversible."));
    const personal=byId("rb-personal"),activity=byId("rb-activities");
    const user=window.MDEAuth?.getUsername(),token=window.MDEAuth?.getToken();
    let p=null;
    if(user&&token)try{const res=await fetch(api+"/auth/rebirth",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(res.ok){const d=await res.json();if(d.success)p=d;}}catch{}
    if(generation!==version)return;
    const totals=make("div",undefined,"live-grid"),today=p?.today_re||0,total=p?.total_re||0;
    if(p?.registered){
      totals.append(card("Today's RE",today+" / "+event.daily_cap),card("Total event RE",total+" / "+event.event_cap),card("Personal milestone",p.milestone.re+" RE",p.milestone.emp+" EMP · "+p.milestone.ap+" AP"),card("Draw eligibility",p.draw_eligible?"Qualified":Math.max(0,350-total)+" RE remaining"));
      personal.replaceChildren(make("h3","Your Restoration Energy"),totals);
      if(p.rewards?.length){for(const reward of p.rewards)personal.append(line(reward.reward_key==="PERSONAL"?"Personal reward":reward.reward.label,reward.status,reward.status==="PAID"));}
    }else personal.replaceChildren(make("h3","Your Restoration Energy"),make("p",p?"Register to earn RE.":user?"Your progress is unavailable; please refresh or sign in again.":"Sign in to see your progress."));
    const list=make("div",undefined,"live-list");
    for(const a of event.activities){
      const once=a.limit==="event";
      const done=(once?p?.history:p?.daily)?.find(d=>d.activity===a.code);
      const multi=a.code==="PACK"&&a.max_count>1;
      const label=a.label+(once?" (once per event)":multi?" (up to "+a.max_count+" packs daily)":" (once daily)")+(a.code==="REDEMPTION"&&p?.registered?" ("+Math.min(100,p.pv)+"/100 PV)":"");
      const value=multi?(done?done.re+" / "+a.max_re+" RE credited":a.re+" RE per pack · max "+a.max_re+" RE/day"):(done?done.re+" RE credited":a.re+" RE");
      list.append(line(label,value,multi?done?.re>=a.max_re:!!done));
    }
    const notes=[make("p","Activities count once per UTC day unless marked once per event or with a different daily limit. Earn up to "+event.daily_cap+" RE daily and "+event.event_cap+" total RE over the entire event. The daily allowance resets at 00:00 UTC; your earned RE stays in your event total. Excess above the daily cap does not carry forward.")];
    const pack=event.activities.find(a=>a.code==="PACK"&&a.max_count>1);
    if(pack)notes.push(make("p","Pack opening earns "+pack.re+" RE per pack, for the first "+pack.max_count+" packs opened per UTC day (maximum "+pack.max_re+" RE). Opening multiple packs together also counts. Eligible earlier openings since the event started are credited against their original UTC day, subject to the remaining daily allowance."));
    if(event.activities.some(a=>a.code==="BUILD"||a.code==="UPGRADE"))notes.push(make("p","Factory construction and upgrades earn RE when they are completed during the event, not when they are started. Plan ahead or choose other activities."));
    if(event.activities.some(a=>a.code==="REPORT")){
      const report=make("p","To earn Empire Report RE, open your ");
      const link=make("a","Daily Empire Report");link.href="player-dashboard.html#daily-empire-report";
      report.append(link,document.createTextNode(" on the Dashboard, click Publish on Hive + Claim Reward for the previous UTC day, and complete the Hive verification. The report must contain recorded game activity."));
      notes.push(report);
    }
    if(event.activities.some(a=>a.code==="ACADEMY"))notes.push(make("p","Your correct Academy answer must be submitted after registration and during the event. RE counts on the UTC day the quiz result is published, within the event."));
    if(event.activities.some(a=>a.code==="GIFT"))notes.push(make("p","Only the first successful regular Imperial Gift Drop claim of each UTC day earns regular gift RE."));
    if(event.activities.some(a=>a.code==="GOLDEN_GIFT"))notes.push(make("p","The first successful Golden Gift claim of each UTC day earns separate Golden Gift RE. A Golden Gift does not also count as a regular gift."));
    if(event.activities.some(a=>a.limit==="event"))notes.push(make("p","Empire Culture voting and completed IIB trades each earn RE only for the first eligible action in the entire event. Treasure Hunt wins and Activity Wheel spins count once per UTC day. These four activities include eligible actions since 1 January 00:00 UTC, after you registered; credit uses the original UTC date and available daily allowance."));
    activity.replaceChildren(make("h3","RE activities"),...notes,list);
  }
  window.addEventListener("rebirth-state",e=>render(e.detail).catch(()=>{byId("rb-live-state").textContent="Unable to render event progress.";}));
})();

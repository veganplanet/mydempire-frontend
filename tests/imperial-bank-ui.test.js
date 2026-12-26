"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const premiumOutcomes = [
  {type:"EMP",amount:25,chance:30},{type:"EMP",amount:50,chance:30},{type:"EMP",amount:100,chance:15},
  {type:"AP",amount:5,chance:12},{type:"SMP",amount:2,chance:8},
  {type:"IMPERIAL_FRAGMENT",amount:1,chance:4},{type:"TICKET",amount:1,chance:1},
];
const config = {
  enabled:true,deposit:{minimumEmp:1000,allowedAmounts:[1000,2000,3000,4000,5000,7500,10000,20000,30000]},
  cycle:{totalDraws:10,durationUtcDays:14},
  premium:{tiers:{
    7500:{draws:1,outcomes:premiumOutcomes},10000:{draws:1,outcomes:premiumOutcomes},
    20000:{draws:2,outcomes:premiumOutcomes},30000:{draws:3,outcomes:premiumOutcomes},
  }},
  regularRewards:{matrix:[{drawNumber:1,outcomes:[{type:"EMP",amount:3,chance:20},{type:"AP",amount:1,chance:4}]}],fallbackEmp:2,maximumApPerDraw:10},
};
function makeHarness(initialState) {
  let state=initialState;
  const content={innerHTML:""};
  const preview={innerHTML:""};
  let styles="";
  function fakeButton(amount) {
    return {dataset:{amount:String(amount)},classList:{add(){},remove(){}},
      setAttribute(){},addEventListener(name,fn){this[name]=fn;}};
  }
  const options=[fakeButton(20000),fakeButton(30000)];
  const start=fakeButton(1000);
  const document={
    getElementById(id){return {"imperial-bank-content":content,"ib-deposit-preview":preview,"ib-start-btn":start}[id]||null;},
    createElement(){return {};},head:{appendChild(style){styles=style.textContent;}},
    querySelectorAll(selector){return selector===".ib-option"?options:[];},
  };
  const window={location:{hostname:"localhost",search:""}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../js/imperial-bank.js"),"utf8"),{
    window,document,localStorage:{getItem:()=>"alice"},URLSearchParams,console,
    fetch:async()=>({ok:true,json:async()=>state}),
  });
  return {content,preview,options,start,window,get styles(){return styles;},setState(v){state=v;}};
}

test("deposit options display 20K and 30K with proportional regular prizes and 2/3 fixed premium draws",async()=>{
  const h=makeHarness({success:true,config,balances:{liquidEmp:40000,bankEmp:0},recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.content.innerHTML,/20,000 EMP · ★2/);
  assert.match(h.content.innerHTML,/30,000 EMP · ★3/);
  for(const [idx,count,mult,regular] of [[0,2,20,60],[1,3,30,90]]){
    h.options[idx].click();
    assert.equal(h.start.dataset.amount,String(mult*1000));
    assert.match(h.preview.innerHTML,new RegExp(mult+"×"));
    assert.match(h.preview.innerHTML,new RegExp(count+" Premium Draws at maturity"));
    assert.match(h.preview.innerHTML,new RegExp(regular+" EMP"));
    assert.match(h.preview.innerHTML,/25 EMP/);
    assert.match(h.preview.innerHTML,/2 SMP/);
    assert.match(h.preview.innerHTML,/1 Imperial Ticket/);
    assert.match(h.preview.innerHTML,/View regular draw probabilities/);
    assert.doesNotMatch(h.preview.innerHTML,/expected return|projected earnings|\bROI\b/i);
  }
});

test("mature claim displays all 3 earned draws, while locked status explains early forfeiture",async()=>{
  const active={qualifying_emp:30000,total_draws:10,ends_at:"2027-01-09T00:00:00Z"};
  const waiting={cycleId:"42",total:3,claimed:0,remaining:3,status:"WAITING",qualifyingEmp:30000,endsAt:active.ends_at,outcomes:premiumOutcomes,ticketChance:1};
  const h=makeHarness({success:true,config,activeCycle:active,currentPremium:waiting,balances:{bankEmp:30000},recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.content.innerHTML,/3 Premium Draws locked/);
  assert.match(h.content.innerHTML,/30×/);
  assert.doesNotMatch(h.content.innerHTML,/Claim 3 Premium Draws/);
  h.setState({success:true,config,balances:{bankEmp:0},currentPremium:{...waiting,status:"READY"},readyPremiumDraws:[waiting],recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.content.innerHTML,/Claim 3 Premium Draws/);
  assert.match(h.content.innerHTML,/data-cycle-id="42"/);
  assert.match(h.content.innerHTML,/after withdrawal/);
  assert.doesNotMatch(h.content.innerHTML,/expected return|projected earnings|\bROI\b/i);
});

test("legacy active cycle keeps every new deposit preview visible without allowing a new cycle",async()=>{
  const active={qualifying_emp:5000,total_draws:10,ends_at:"2027-01-08T00:00:00Z"};
  const h=makeHarness({success:true,config,activeCycle:active,cooldownActive:true,todayDrawAvailable:true,nextDrawNumber:2,
    drawsConsumed:1,drawsRemaining:9,balances:{bankEmp:5000,liquidEmp:40000},recentDraws:[]});
  await h.window.loadImperialBankState();
  const html=h.content.innerHTML;
  assert.match(html,/Active Treasury Cycle/);
  assert.match(html,/1 of 10 regular draws consumed/);
  assert.match(html,/Next Cycle — Deposit Options/);
  assert.match(html,/Preview only during the current cycle/);
  for(const amount of config.deposit.allowedAmounts) assert.match(html,new RegExp('data-amount="'+amount+'"'));
  assert.match(html,/id="ib-start-btn"[^>]*disabled>Start 14-Day Cycle/);
  assert.match(html,/id="ib-draw-btn"[^>]*>🎁 Make Treasury Draw/);
  assert.doesNotMatch(html,/id="ib-draw-btn"[^>]*disabled/);
  assert.equal((html.match(/id="ib-withdraw-btn"/g)||[]).length,1);
  h.options[1].click();
  assert.match(h.preview.innerHTML,/30×/);
  assert.match(h.preview.innerHTML,/3 Premium Draws at maturity/);
  assert.match(h.preview.innerHTML,/1 Imperial Ticket/);
  assert.match(h.preview.innerHTML,/View regular draw probabilities/);
  assert.match(h.content.innerHTML,/id="ib-start-btn"[^>]*disabled/);
  // Even if an event is invoked programmatically, the active-cycle guard must not prompt or post.
  let prompts=0;
  h.window.confirm=()=>{prompts++;return false;};
  h.start.click();
  assert.equal(prompts,0);
});

test("deposit preview remains available during cooldown and Start is enabled only after cooldown",async()=>{
  const h=makeHarness({success:true,config,activeCycle:null,cooldownActive:true,nextCycleAt:"2027-01-08T00:00:00Z",balances:{bankEmp:5000},recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.content.innerHTML,/Next Cycle — Deposit Options/);
  assert.match(h.content.innerHTML,/id="ib-start-btn"[^>]*disabled/);
  h.options[0].click();
  assert.match(h.preview.innerHTML,/20×/);
  assert.match(h.preview.innerHTML,/2 Premium Draws at maturity/);
  h.setState({success:true,config,activeCycle:null,cooldownActive:false,balances:{bankEmp:5000},recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.content.innerHTML,/Start a Treasury Cycle/);
  assert.doesNotMatch(h.content.innerHTML,/id="ib-start-btn"[^>]*disabled/);
  assert.match(h.content.innerHTML,/id="ib-start-btn"[^>]*data-amount="5000"/);
});

test("reward odds tables fit their card and retain the chance column",async()=>{
  const h=makeHarness({success:true,config,balances:{liquidEmp:40000,bankEmp:0},recentDraws:[]});
  await h.window.loadImperialBankState();
  h.options[0].click();
  assert.match(h.preview.innerHTML,/class="ib-odds-wrap"><table class="ib-odds-table ib-premium-odds-table"/);
  assert.match(h.preview.innerHTML,/<th scope="col">Chance<\/th>/);
  assert.match(h.preview.innerHTML,/<td>1 Imperial Ticket<\/td><td>1%<\/td>/);
  assert.match(h.preview.innerHTML,/ib-regular-odds-table/);
  assert.doesNotMatch(h.preview.innerHTML,/ib-odds-scroll/);
  assert.match(h.styles,/#imperial-bank-root \.ib-odds-table\s*\{[^}]*min-width:0 !important;[^}]*table-layout:fixed/);
  assert.match(h.styles,/#imperial-bank-root \.ib-odds-table th[^}]*white-space:normal !important/);
});

test("premium Chance column is wide enough and never breaks its heading or percentages",async()=>{
  const h=makeHarness({success:true,config,balances:{liquidEmp:40000,bankEmp:0},recentDraws:[]});
  await h.window.loadImperialBankState();
  assert.match(h.styles,/\.ib-premium-odds-table th:last-child\s*\{\s*width:92px; letter-spacing:normal;/);
  assert.match(h.styles,/\.ib-premium-odds-table th:last-child,#imperial-bank-root \.ib-premium-odds-table td:last-child\s*\{[^}]*white-space:nowrap !important; overflow-wrap:normal;/);
  assert.match(h.styles,/\.ib-premium-odds-table th:last-child\{width:78px\}/);
});

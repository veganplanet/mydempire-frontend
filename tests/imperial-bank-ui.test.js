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
  function fakeButton(amount) {
    return {dataset:{amount:String(amount)},classList:{add(){},remove(){}},
      setAttribute(){},addEventListener(name,fn){this[name]=fn;}};
  }
  const options=[fakeButton(20000),fakeButton(30000)];
  const start=fakeButton(1000);
  const document={
    getElementById(id){return {"imperial-bank-content":content,"ib-deposit-preview":preview,"ib-start-btn":start}[id]||null;},
    createElement(){return {};},head:{appendChild(){}},
    querySelectorAll(selector){return selector===".ib-option"?options:[];},
  };
  const window={location:{hostname:"localhost",search:""}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../js/imperial-bank.js"),"utf8"),{
    window,document,localStorage:{getItem:()=>"alice"},URLSearchParams,console,
    fetch:async()=>({ok:true,json:async()=>state}),
  });
  return {content,preview,options,start,window,setState(v){state=v;}};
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

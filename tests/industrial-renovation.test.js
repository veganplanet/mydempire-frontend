"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../js/industrial-renovation"),"utf8");

class Element {
  constructor(tag){this.tag=tag;this.children=[];this.textContent="";}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(){}
  all(){return [this,...this.children.flatMap(e=>e.all())];}
  get valueAsNumber(){return Number(this.value);}
  get elements(){return Object.fromEntries(this.all().filter(e=>e.name).map(e=>[e.name,e]));}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function panel(kind,active=true,days=[0,7,8],extra={}){
  const root=new Element("div");
  const calls=[];
  const admin=kind==="admin";
  const settings={enabled:false,paused:false,activationAt:null,allowanceRate:.75,earlyDays:7,
    noticeDays:7,transitionDays:30,packAllowance:50,reinvestedPackAllowance:50,expiryDays:180,dailyAP:5,
    rules:Object.fromEntries([1,2,3,4,5].map(i=>[i,{days:60,cost:20}]))};
  const document={head:new Element("head"),createElement:tag=>new Element(tag),
    createTextNode:t=>Object.assign(new Element("text"),{textContent:t}),
    getElementById:id=>id===(admin?"renovation-admin":"renovation-panel")?root:null};
  const fetch=async(url,opt)=>{
    const body=opt.body?JSON.parse(opt.body):null;
    calls.push({body,url});
    const result=admin?{settings:body?.settings||settings,revision:"2"}:
      body?{receipt:{factoryCount:2,payable:27.5,allowance:12.5,ap:5}}:
      {active,revision:"2",earlyDays:7,dailyAP:5,noticeDays:7,allowance:"12.500",
        factories:days.map((remaining,i)=>({remaining,blocked:!remaining,id:i+1,land:1,name:"Food",cost:20,canRenovate:remaining<=7})),...extra};
    return {ok:true,json:async()=>({success:true,...result})};
  };
  vm.runInNewContext(code,{document,window:{},API_BASE:"",PLAYER_USERNAME:"alice",apiUrl:path=>path,
    isOwnEmpireView:()=>kind!=="visitor",crypto:{randomUUID:()=>"unique"},confirm:()=>true,fetch});
  await flush();
  return {root,calls,find:text=>root.all().find(el=>el.textContent===text)};
}
test("visitor and disabled views have no renovation controls",async()=>{
  assert.equal((await panel("visitor")).calls.length,0);
  assert.equal((await panel("player",false)).root.hidden,true);
});
test("bulk selection excludes day eight and submits confirmed EMP limit",async()=>{
  const {find,calls}=await panel("player");
  find("Select eligible").onclick();
  assert.ok(find("2 selected · 40 EMP cost · 12.5 allowance · Pay 27.5 EMP"));
  await find("Review payment · 27.5 EMP").onclick();
  assert.deepEqual(calls[1].body,{username:"alice",factoryIds:[1,2],revision:"2",maxMilli:27500,requestKey:"unique"});
  assert.ok(find("Renovated 2. Used 12.5 allowance, paid 27.5 EMP and earned 5 AP."));
});
test("admin changes tier cost, preserves percentage, requires activation time",async()=>{
  const {find,root,calls}=await panel("admin");
  await find("Load settings").onclick();
  const form=root.all().find(el=>el.tag==="form");
  form.elements.B1cost.value=27;
  form.elements.enabled.checked=true;
  await form.onsubmit({preventDefault(){}});
  assert.equal(calls.length,1);
  form.elements.activationAt.value="2027-01-01T00:00";
  await form.onsubmit({preventDefault(){}});
  assert.equal(calls[1].body.settings.rules[1].cost,27);
  assert.equal(calls[1].body.settings.allowanceRate,.75);
  assert.equal(calls[1].body.settings.activationAt,"2027-01-01T00:00:00.000Z");
});

test("payment stays visible but disabled before the seven-day window",async()=>{
  for (const [days,label] of [[30,"23 active days"],[8,"1 active day"]]) {
    const {find,calls}=await panel("player",true,[days]);
    assert.ok(find("Payment opens in "+label));
    assert.equal(find("Pay for renovation").disabled,true);
    assert.equal(calls.length,1);
  }
});

async function empire(options={}) {
  const factories=Array.from({length:500},(_,i)=>({id:i+1,land:700+i,name:"Textile",tier:1+i%5,
    cost:i===0?100:10,remaining:Math.floor(i/5),canRenovate:i<40,blocked:i<5}));
  const view=await panel("player",true,[],{factories,empBalance:"22.500",...options});
  const rows=()=>view.root.all().filter(node=>node.className==="ir-row");
  const checks=()=>view.root.all().filter(node=>node.type==="checkbox");
  const budget=view.root.all().find(node=>node.placeholder==="EMP budget");
  const filters=view.root.all().filter(node=>node.tag==="select");
  return {...view,checks,rows,budget,filters};
}
test("500 factories retain manual picks across pages, tier and status filters",async()=>{
  const {find,checks,rows,filters,calls}=await empire();
  assert.equal(rows().length,20);
  assert.ok(find("500 factories · Page 1 of 25"));
  for(let i=0;i<2;i++){
    const input=checks()[1];
    input.checked=true;
    input.onchange();
    find("Next").onclick();
  }
  filters[1].value="2";
  filters[1].onchange();
  filters[0].value="selected";
  filters[0].onchange();
  assert.deepEqual(checks().map(input=>input.checked),[true,true]);
  await find("Review payment · 7.5 EMP").onclick();
  assert.deepEqual(calls[1].body.factoryIds,[2,22]);
});
test("fit balance skips expensive factories and uses overdue first",async()=>{
  const {find,calls}=await empire();
  find("Select eligible").onclick();
  assert.ok(find("Insufficient EMP. Use Fit balance or reduce your selection."));
  find("Fit balance").onclick();
  await find("Review payment · 17.5 EMP").onclick();
  assert.deepEqual(calls[1].body.factoryIds,[2,3,4]);
  assert.equal(calls[1].body.maxMilli,17500);
});
test("zero budget permits only allowance-covered work and blocks manual overruns",async()=>{
  const {find,budget,calls,checks}=await empire();
  budget.value="0";
  budget.oninput();
  find("Fit budget").onclick();
  const extra=checks()[2];
  extra.checked=true;
  extra.onchange();
  assert.equal(find("Review payment · 7.5 EMP").disabled,true);
  await find("Review payment · 7.5 EMP").onclick();
  assert.equal(calls.length,1);
  find("Fit budget").onclick();
  await find("Review renovation · 0 EMP").onclick();
  assert.deepEqual(calls[1].body.factoryIds,[2]);
  assert.equal(calls[1].body.maxMilli,0);
});
test("budget applies to all matching pages but never exceeds wallet",async()=>{
  const {find,budget,calls}=await empire({empBalance:"307.5"});
  budget.value="900";
  budget.oninput();
  find("Fit budget").onclick();
  await find("Review payment · 307.5 EMP").onclick();
  assert.deepEqual(calls[1].body.factoryIds,[1,...Array.from({length:22},(_,i)=>i+2)]);
});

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
async function panel(kind,active=true,days=[0,7,8]){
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
        factories:days.map((remaining,i)=>({remaining,blocked:!remaining,id:i+1,land:1,name:"Food",cost:20,canRenovate:remaining<=7}))};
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

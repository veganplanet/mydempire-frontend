"use strict";
// Run with jsdom installed locally. No network calls or real purchases.
const {JSDOM}=require("jsdom");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const script=require("fs").readFileSync(require.resolve("../js/christmas2026.js"),"utf8");
const tick=()=>new Promise(resolve=>setImmediate(resolve));
for (const place of ["admin","shop","archive","hidden"]) {
  test(place,async()=>{
    const {window:w}=new JSDOM(`<div data-admin-panel class="active"><section id="christmas-2026" data-place="${place}" hidden></section></div><input id="pack-qty">`,{runScripts:"outside-only"});
    const root=w.document.querySelector("section");
    const state={phase:place==="archive"?"completed":"live",visible:place!=="hidden",mode:"enabled",
      now:1797900000000,start:1797811200000,end:1799020800000,gifts:[5000,4000,3500,3000,3000],remaining:4,issued:5000,next:4000,
      winners:[{username:"player-one",amount:5000,txid:"a".repeat(40),order_id:1}]};
    try {
      w.API_BASE="https://example.com";w.shopApiUrl=x=>x;
      w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.fetch=async(path,opts)=>{
        if(opts.body){state.mode=JSON.parse(opts.body).mode;state.phase="paused";}
        return {ok:true,json:async()=>state};
      };
      w.eval(script);await tick();
      if(place==="hidden") return assert.ok(root.hidden);
      assert.equal(root.querySelectorAll(".xmas-gifts>div").length,5);
      assert.ok(root.querySelector("a").href.endsWith("a".repeat(40)));
      if(place==="shop"){
        root.querySelector("button").click();
        assert.equal(w.document.querySelector("input").value,"50");
      }
      assert.deepEqual(Array.from(root.querySelectorAll(".xmas-gifts b"),n=>n.textContent),
        ["5,000 EMP","4,000 EMP","3,500 EMP","3,000 EMP","3,000 EMP"]);
      if(place==="admin"){
        assert.ok(root.textContent.includes("5,000 / 18,500 EMP issued"));
        [...root.querySelectorAll("button")].find(b=>b.textContent==="Pause").click();
        await tick();assert.equal(root.querySelector(".xmas-badge").textContent,"PAUSED");
      }
      if(place==="archive")assert.match(root.textContent,/Unclaimed/);
    } finally {w.close();}
  });
}

test("scheduled Shop countdown waits for live confirmation and clears the purchase warning",async()=>{
  const {window:w}=new JSDOM('<section id="christmas-2026" data-place="shop" hidden></section><div id="bonanza-early-warning" hidden></div>',{runScripts:"outside-only",pretendToBeVisual:true});
  const root=w.document.querySelector("section");
  const notice=w.document.querySelector("#bonanza-early-warning");
  const start=Date.parse("2026-12-21T00:00:00Z");
  let now=start-101775000;
  const state={phase:"scheduled",start,end:start+14*86400000,visible:true,gifts:[5000,4000,3500,3000,3000],winners:[],remaining:5,next:5000};
  const timers={};
  w.Date.now=()=>now;
  w.setInterval=(fn,ms)=>{timers[ms]=fn;return ms};
  w.clearInterval=ms=>delete timers[ms];
  w.shopApiUrl=x=>x;
  w.fetch=async()=>({ok:true,json:async()=>({...state,now})});
  try{
    w.eval(script);await tick();
    const digits=()=>Array.from(root.querySelectorAll(".xmas-clock b"),n=>n.textContent);
    assert.deepEqual(digits(),["01","04","16","15"]);
    assert.equal(notice.hidden,false);
    assert.match(notice.textContent,/will not qualify/);
    assert.equal(root.querySelector("button"),null);
    now+=1000;timers[1000]();
    assert.equal(digits()[3],"14");
    now=start;state.phase="live";timers[1000]();
    assert.equal(notice.hidden,false);
    await tick();
    assert.equal(notice.hidden,true);
    assert.equal(root.querySelector(".xmas-clock"),null);
    assert.match(root.textContent,/Ends in/);
    assert.match(root.querySelector("button").textContent,/Preview 50/);
    state.phase="paused";timers[30000]();await tick();
    assert.match(notice.textContent,/paused/);
    state.visible=false;timers[30000]();await tick();
    assert.ok(root.hidden&&notice.hidden);
  }finally{w.close();}
});

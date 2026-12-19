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
      now:1797900000000,start:1797811200000,end:1799020800000,gifts:[4000,3500,3000,2500,2500],remaining:4,issued:4000,next:3500,
      winners:[{username:"player-one",amount:4000,txid:"a".repeat(40),order_id:1}]};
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
      if(place==="admin"){
        [...root.querySelectorAll("button")].find(b=>b.textContent==="Pause").click();
        await tick();assert.equal(root.querySelector(".xmas-badge").textContent,"PAUSED");
      }
      if(place==="archive")assert.match(root.textContent,/Unclaimed/);
    } finally {w.close();}
  });
}

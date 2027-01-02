"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const html=fs.readFileSync("admin-dashboard.html","utf8"),script=fs.readFileSync("js/admin-empire-rebirth.js","utf8");
 assert.match(html,/data-admin-tab="empire-rebirth"/);
 assert.match(html,/tabName === "empire-rebirth"\) window\.MDEAdminRebirth/);
 const match=html.match(/<div class="admin-tab-panel" data-admin-panel="empire-rebirth">[\s\S]*?(?=<div class="admin-tab-panel" data-admin-panel="imperial-bank">)/);
 assert.ok(match,"Admin panel is present");
 const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",dialog=>dialog.accept());
  let settings={registration_enabled:true,registration_open:true,registration_override:null,reward_hold:false,updated_at:"2026-12-28T08:00:00Z"};
  const calls=[];
  const players=Array.from({length:27},(_,i)=>({username:"player"+String(i).padStart(2,"0"),registered_at:"2026-12-28T08:00:00Z",fee_emp:100,total_re:i<4?350:70,daily:{"2027-01-01":70},milestone:{re:i<4?350:70},draw_eligible:i<4,personal_status:"EARNED"}));
  const data=()=>({success:true,settings,event:{phase:"ACTIVE",start:"2027-01-01T00:00:00Z",end:"2027-01-08T00:00:00Z",draw_at:"2027-01-08T13:00:00Z",server_time:"2027-01-03T00:01:00Z",community_re:2400,eligible_count:4,
     prizes:["Food","Textile","Pharma","Chemical","Supermarket"].map((district,i)=>({district,progress:i<2?1200:0,label:["10 HIVE","15 HIVE","B4 + B1 Blueprints","3 Genesis Packs","Imperial Mint Blueprint"][i],unlocked:i<2})),proof:null,frozen_eligible_players:null},
     players,registration_count:27,registration_fees_emp:2700,personal_totals:{emp:900,ap:100,smp:1,fragment:1},personal_outstanding:{emp:900,ap:100,smp:1,fragment:1},hive_source:"mydempire-reward",hive_key_configured:true,hive_unlocked:25,projected_consolation_count:2,projected_consolation_hive:6,projected_hive_total:31,max_hive_reserve:91,hive_outstanding:0,hive_paid:0,rewards:[],audit:[]});
  await page.route("**/*",async route=>{
    const u=new URL(route.request().url());
    const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
    const json=body=>route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(body)});
    if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});
    if(u.pathname==="/fixture")return route.fulfill({status:200,contentType:"text/html",body:"<!doctype html><html><body>"+match[0]+"<script>"+script+"</script><script>window.MDEAdminRebirth()</script></body></html>"});
    if(u.pathname==="/admin/empire-rebirth")return json(data());
    if(u.pathname==="/admin/empire-rebirth/settings"){const body=route.request().postDataJSON();calls.push(body);settings={...settings,...body,registration_override:body.registration_enabled??settings.registration_override,registration_open:body.registration_enabled??settings.registration_open};return json({success:true,settings});}
    return route.fulfill({status:404,body:""});
  });
  await page.goto("http://localhost/fixture");
  await page.getByRole("button",{name:"Close new registrations"}).waitFor();
  assert.equal(await page.locator("#rb-admin-player-rows tr").count(),20);
  assert.match(await page.locator("#rb-admin-wallet").textContent(),/@mydempire-reward/);
  assert.match(await page.locator("#rb-admin-wallet").textContent(),/maximum reserve 91 HIVE/);
  assert.match(await page.locator("#rb-admin-liabilities").textContent(),/Guaranteed 3 HIVE prizes\s*2 players/);
  assert.match(await page.locator("#rb-admin-liabilities").textContent(),/Unlocked major HIVE prizes\s*25 HIVE/);
  await page.getByRole("button",{name:"Next",exact:true}).click();assert.equal(await page.locator("#rb-admin-player-rows tr").count(),7);
  await page.locator("#rb-admin-search").fill("player00");assert.equal(await page.locator("#rb-admin-player-rows tr").count(),1);
  await page.getByRole("button",{name:"Close new registrations"}).click();await page.getByRole("button",{name:"Open new registrations"}).waitFor();
  await page.getByRole("button",{name:"Open new registrations"}).click();await page.getByRole("button",{name:"Close new registrations"}).waitFor();
  await page.getByRole("button",{name:"Hold reward distribution"}).click();await page.getByRole("button",{name:"Resume reward distribution"}).waitFor();
  await page.getByRole("button",{name:"Resume reward distribution"}).click();await page.getByRole("button",{name:"Hold reward distribution"}).waitFor();
  assert.deepEqual(calls,[{registration_enabled:false},{registration_enabled:true},{reward_hold:true},{reward_hold:false}]);
  assert.equal(errors.length,0,errors.join(";"));
  console.log("PASS mocked admin controls, pagination, monitoring, and @mydempire-reward source");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

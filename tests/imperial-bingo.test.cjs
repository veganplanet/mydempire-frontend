"use strict";
const test=require("node:test");const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
test("Culture sub-tab stays hidden until live status and preserves Spotlight",()=>{
 const html=read("empire-hub.html"),js=read("js/imperial-bingo.js");
 assert.match(html,/id="bingo-tabs"[^>]*hidden/);
 assert.match(html,/id="bingo-voting"/);
 assert.match(html,/id="bingo-view"[^>]*hidden/);
 assert.match(html,/id="culture-weekly-prize"/);
 assert.match(js,/data\.active===true/);
 assert.match(js,/MDEAuth\?\.getUsername/);
 assert.match(js,/encodeURIComponent\(user\)/);
 assert.match(js,/own\(\)!==user/);
 assert.match(js,/board\.squares\.forEach/);
 assert.match(js,/\/claim/);
});
test("Admin activation is unchecked and explicitly confirmed; AP dynamic displays",()=>{
 const admin=read("admin-dashboard.html"),js=read("js/admin-imperial-bingo.js"),codex=read("codex.html"),wheel=read("js/activity-wheel.js");
 assert.match(admin,/id="ib-admin-enable" type="checkbox"/);
 assert.match(admin,/id="ib-admin-save"[^>]*disabled/);
 assert.match(js,/confirm\(/);
 assert.match(codex,/id="codex-pack-ap">8 per pack/);
 assert.match(codex,/imperial-bingo\/status/);
 assert.match(wheel,/d\.pack_ap\+" AP per pack"/);
});

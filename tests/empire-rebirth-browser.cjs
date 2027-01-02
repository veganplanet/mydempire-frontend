const {chromium}=require("playwright"),fs=require("fs"),assert=require("assert/strict");
const root=process.cwd();
const R={
 ACTIVITIES:[["LOGIN","Daily login",2],["HIVE_CLAIM","Claim HIVE reward",3],["GOODS","Collect Factory Goods",5],["OPERATION","Complete Empire Operation",10],["FULFILLMENT","Complete Fulfillment",10],["RAT","Rat Cleanup",10],["CRATE","Open Daily Crate",5],["REPORT","Claim Empire Report",5],["MAINTENANCE","Factory Maintenance",5],["BANK","Imperial Bank Treasury Draw",5],["REDEMPTION","Submit 100 PV in regular Goods Redemption",5],["BUILD","Complete construction",10],["UPGRADE","Complete upgrade",10],["FOUNDRY","Craft blueprint",10],["PACK","Open Pack",10],["ACADEMY","Correct Empire Academy answer",3],["GIFT","Claim regular Imperial Gift Drop",5],["GOLDEN_GIFT","Claim Golden Gift",7],["CULTURE","Vote in Empire Culture",5,"event"],["TREASURE","Win Imperial Treasure Hunt",7],["WHEEL","Spin Activity Wheel",5],["IIB_TRADE","Execute an IIB trade",5,"event"]].map(([code,label,re,limit="daily"])=>({code,label,re,limit,...(code==="PACK"?{max_count:3,max_re:30}:{})})),
 MILESTONES:[70,140,210,280,350,420,490].map((re,i)=>({re,emp:[25,50,100,200,250,350,500][i],ap:[5,10,15,25,35,40,50][i],smp:re>=210?1:0,fragment:re>=350?1:0})),
 PRIZES:[["HIVE_10","10 HIVE"],["HIVE_15","15 HIVE"],["B4","B4 + B1 Blueprints"],["PACK","3 Genesis Packs"],["MINT","Imperial Mint Blueprint"]].map(([key,label],i)=>({key,label,re:1200*(i+1)})),
 DISTRICTS:["Food","Textile","Pharma","Chemical","Supermarket"],
 milestone:()=>({re:350,emp:250,ap:35,smp:1,fragment:1})
};
(async()=>{const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const event={phase:"ACTIVE",server_time:"2027-01-03T10:00:00Z",daily_cap:70,event_cap:490,activities:R.ACTIVITIES,milestones:R.MILESTONES,community_re:2900,prizes:R.PRIZES.map((p,i)=>({...p,district:R.DISTRICTS[i],progress:Math.min(1200,Math.max(0,2900-i*1200)),unlocked:2900>=p.re})),eligible_count:1,consolation_hive:3,payouts:[],proof:null};
 await page.route("**/*",async route=>{
  const u=new URL(route.request().url());const fulfill=(body,type="text/plain")=>route.fulfill({body,contentType:type,status:200,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,content-type"}});
  if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"GET,OPTIONS"}});
  if(u.pathname==="/empire-rebirth.html")return fulfill(fs.readFileSync(root+"/empire-rebirth.html","utf8"),"text/html");
  if(u.pathname==="/js/empire-rebirth.js")return fulfill(fs.readFileSync(root+"/js/empire-rebirth.js","utf8"),"application/javascript");
  if(u.pathname==="/js/player-auth.js")return fulfill("window.MDEAuth={getUsername:()=> 'alice',getToken:()=> 'test-fixture'};","application/javascript");
  if(u.pathname==="/empire-rebirth/registrations")return fulfill(JSON.stringify({success:true,total_registered:1,registered_players:[{username:"alice"}],registration_open:true,event}),"application/json");
  if(u.pathname==="/auth/rebirth")return fulfill(JSON.stringify({success:true,registered:true,total_re:365,today_re:40,draw_eligible:true,milestone:R.milestone(365),pv:70,daily:[{activity:"LOGIN",re:2},{activity:"WHEEL",re:5},{activity:"PACK",re:10}],history:[{activity:"CULTURE",re:5,utc_day:"2027-01-01"},{activity:"TREASURE",re:7,utc_day:"2027-01-01"}],rewards:[]}),"application/json");
  return fulfill("");
 });
 await page.goto("http://localhost/empire-rebirth.html");
 // Introductory sections stay immediately below the event hero, before the potentially long live dashboard.
 const introOrder=await page.locator("main.rb > section").evaluateAll(sections=>sections.slice(0,5).map(s=>s.id||s.className));
 assert.deepEqual(introOrder,["hero","rb-district-overview","rb-how-it-works","rb-registration","rb-live"]);
 await page.getByText("365 / 490", {exact:true}).waitFor();await page.getByText("Qualified",{exact:true}).waitFor();
 assert.equal(await page.locator("#rb-activities .live-line").count(),22);
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Correct Empire Academy answer"}).locator("strong").textContent(),"3 RE");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Claim regular Imperial Gift Drop"}).locator("strong").textContent(),"5 RE");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Claim Golden Gift"}).locator("strong").textContent(),"7 RE");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Vote in Empire Culture (once per event)"}).locator("strong").textContent(),"5 RE credited");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Execute an IIB trade (once per event)"}).locator("strong").textContent(),"5 RE");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Win Imperial Treasure Hunt"}).locator("strong").textContent(),"7 RE");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Spin Activity Wheel"}).locator("strong").textContent(),"5 RE credited");
 assert.equal(await page.locator("#rb-activities .live-line").filter({hasText:"Open Pack (up to 3 packs daily)"}).locator("strong").textContent(),"10 / 30 RE credited");
 assert.equal(await page.getByText("Pack opening earns 10 RE per pack, for the first 3 packs opened per UTC day",{exact:false}).count(),1);
 assert.equal(await page.getByText("eligible actions since 1 January 00:00 UTC",{exact:false}).count(),1);
 assert.equal(await page.getByText("A Golden Gift does not also count as a regular gift.",{exact:false}).count(),1);
 assert.equal(await page.getByText("RE counts on the UTC day the quiz result is published",{exact:false}).count(),1);
 assert.equal(await page.locator("#rb-community .live-card").count(),5);
 for(const title of ["10 HIVE","15 HIVE","B4 + B1 Blueprints","3 Genesis Packs","Imperial Mint Blueprint"]){
   assert.equal(await page.locator("#rb-community .live-card").filter({hasText:title}).count(),1);
 }
 for(const title of ["2nd · 3 Genesis Packs","3rd · B4 + B1 Blueprints","4th · 15 HIVE","5th · 10 HIVE"]){
   assert.equal(await page.getByText(title,{exact:true}).count(),1);
 }
 assert.equal(await page.locator("#rb-milestones .live-line").count(),7);
 assert.equal(await page.getByRole("heading",{name:"Personal milestone rewards — entire event"}).count(),1);
 assert.equal(await page.locator("#rb-milestones").getByText("490 total RE",{exact:true}).count(),1);
 assert.equal(await page.getByText("Milestones use your total RE accumulated throughout",{exact:false}).count(),1);
 assert.equal(await page.getByText("Factory construction and upgrades earn RE when they are completed during the event",{exact:false}).count(),1);
 assert.equal(await page.getByRole("link",{name:"Daily Empire Report",exact:true}).getAttribute("href"),"player-dashboard.html#daily-empire-report");
 assert.equal(await page.getByText("you do not need to complete every activity",{exact:false}).count(),1);
 assert.equal(await page.getByText("350 total event RE required",{exact:false}).count(),1);
 assert.equal(await page.getByText("Every remaining eligible player receives 3 HIVE",{exact:false}).count(),1);
 assert.equal(await page.locator("#rb-register").isDisabled(),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 event.phase="CLOSED";event.proof={block:{number:50,id:"a".repeat(40),time:"2027-01-08T13:00:00Z"},winners:[{label:"15 HIVE",username:"alice",key:"HIVE_15"},{label:"3 HIVE — guaranteed draw prize",username:"bob",key:"HIVE_CONSOLATION"},{label:"3 HIVE — guaranteed draw prize",username:"carol",key:"HIVE_CONSOLATION"}],ranking:[],eligible_players:["alice","bob","carol"]};event.payouts=[{username:"alice",reward_key:"HIVE_15",status:"PAID"},{username:"bob",reward_key:"HIVE_CONSOLATION",status:"PAID"},{username:"carol",reward_key:"HIVE_CONSOLATION",status:"PENDING"}];
 await page.evaluate(e=>window.dispatchEvent(new CustomEvent("rebirth-state",{detail:e})),event);
 await page.getByText("15 HIVE — @alice",{exact:true}).waitFor();
 assert.equal(await page.locator("#rb-draw .live-line").filter({hasText:"@bob"}).locator("strong").textContent(),"PAID");
 assert.equal(await page.locator("#rb-draw .live-line").filter({hasText:"@carol"}).locator("strong").textContent(),"PENDING");
 assert.equal(errors.length,0,errors.join(";"));
 console.log("PASS mocked dashboard and draw proof, viewport",width);
 await page.close();
}
await browser.close();})().catch(e=>{console.error(e);process.exit(1);});

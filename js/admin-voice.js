(function(){
 "use strict";
 const root=document.getElementById("imperial-voice-admin");if(!root)return;
 const $=id=>document.getElementById("voice-"+id);
 const api=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com")+"/admin/imperial-voice";
 let busy=false,loaded=false,editing=null;
 const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 const utc=d=>new Date(d).toISOString().slice(0,16).replace("T"," ")+" UTC";
 const choices=[];
 for(let i=0;i<6;i++){const label=add($("options"),"label","Option "+(i+1)+(i<2?"":" (optional)"));const input=document.createElement("input");input.maxLength=150;input.required=i<2;input.style.width="100%";label.append(input);choices.push(input);}
 // Editorial templates only. Selecting one never creates or schedules a poll.
 const bank=[
 {
  "category": "Game development",
  "question": "Which part of MydEmpire should receive the next major improvement?",
  "options": [
   "Factory management",
   "Goods manufacturing",
   "Imperial Bank",
   "Marketplace",
   "Empire Square"
  ]
 },
 {
  "category": "Game development",
  "question": "Which dashboard information would help you most?",
  "options": [
   "Daily production summary",
   "Upcoming obligations",
   "Reward history",
   "Asset performance",
   "Keep current layout"
  ]
 },
 {
  "category": "Game development",
  "question": "Which factory management improvement would be most useful?",
  "options": [
   "Better search and filters",
   "Easier bulk actions",
   "Clearer maintenance status",
   "Clearer renovation reminders",
   "No change needed"
  ]
 },
 {
  "category": "Game development",
  "question": "Which Marketplace improvement would you value most?",
  "options": [
   "Better filters",
   "Price history",
   "Saved searches",
   "Clearer listings",
   "Current features are enough"
  ]
 },
 {
  "category": "Game development",
  "question": "Which game information should be easier to find?",
  "options": [
   "Rules and requirements",
   "Reward calculations",
   "Asset values",
   "Event schedules",
   "Account activity"
  ]
 },
 {
  "category": "Game development",
  "question": "Which screen would you most like to see simplified?",
  "options": [
   "Dashboard",
   "Land and factories",
   "Empire Hub",
   "Shop",
   "Imperial Markets"
  ]
 },
 {
  "category": "Game development",
  "question": "What should be our main development priority?",
  "options": [
   "Better stability",
   "Faster loading",
   "New activities",
   "Improved mobile layout",
   "More detailed statistics"
  ]
 },
 {
  "category": "Game development",
  "question": "Which type of mobile improvement matters most?",
  "options": [
   "Larger controls",
   "Less scrolling",
   "Faster loading",
   "Better navigation",
   "I mainly play on desktop"
  ]
 },
 {
  "category": "Game development",
  "question": "How frequently would you like major game features introduced?",
  "options": [
   "Every week",
   "Every two weeks",
   "Monthly",
   "Only when well tested",
   "No preference"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "What was the hardest part of learning MydEmpire?",
  "options": [
   "Understanding EP and EMP",
   "Building factories",
   "Finding rewards",
   "Navigating the site",
   "Nothing was difficult"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "What would help new players get started?",
  "options": [
   "Step-by-step tutorial",
   "Short videos",
   "Interactive checklist",
   "More examples in Codex",
   "Help from other players"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "How clear are the instructions in MydEmpire?",
  "options": [
   "Very clear",
   "Mostly clear",
   "Somewhat confusing",
   "Often confusing",
   "I have not read them"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "Which onboarding topic deserves more explanation?",
  "options": [
   "Packs and assets",
   "Factory production",
   "Maintenance and renovation",
   "Rewards",
   "Marketplace trading"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "What is your preferred way to learn game features?",
  "options": [
   "Written guide",
   "Short video",
   "In-game tips",
   "Empire Academy",
   "Ask the community"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "How easy is it to find the feature you want?",
  "options": [
   "Very easy",
   "Usually easy",
   "Sometimes difficult",
   "Often difficult"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "Which device do you use most to play?",
  "options": [
   "Desktop or laptop",
   "Android phone",
   "iPhone",
   "Tablet",
   "Multiple devices equally"
  ]
 },
 {
  "category": "New players & accessibility",
  "question": "What is the main reason you might skip a daily game visit?",
  "options": [
   "Not enough time",
   "Forgot to log in",
   "No activity of interest",
   "Technical issue",
   "I visit daily"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which resource do you find most useful in your empire?",
  "options": [
   "EMP",
   "AP",
   "SMP",
   "Imperial Fragments",
   "All are equally useful"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which economic information would you like more transparency about?",
  "options": [
   "EMP supply",
   "EMP sinks",
   "HIVE reward distribution",
   "Marketplace activity",
   "Exchange liquidity"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which part of your empire requires the most planning?",
  "options": [
   "Factory expansion",
   "Maintenance",
   "Renovation",
   "Resource management",
   "Goods production"
  ]
 },
 {
  "category": "Economy & management",
  "question": "What is your preferred use of earned EMP?",
  "options": [
   "Expand factories",
   "Maintain or renovate",
   "Trade on the Exchange",
   "Save for future features",
   "Other activities"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which feature helps you plan your empire's growth most?",
  "options": [
   "Production statistics",
   "Asset inventory",
   "Reward history",
   "Codex",
   "Market prices"
  ]
 },
 {
  "category": "Economy & management",
  "question": "How useful are renovation reminders?",
  "options": [
   "Very useful",
   "Somewhat useful",
   "Need more detail",
   "Not useful",
   "Not applicable yet"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which reward format do you prefer for optional activities?",
  "options": [
   "Fixed small reward",
   "Random mystery reward",
   "Milestone rewards",
   "Recognition only",
   "No preference"
  ]
 },
 {
  "category": "Economy & management",
  "question": "Which would make your economic decisions easier?",
  "options": [
   "Clearer costs",
   "Expected production information",
   "Historical statistics",
   "Better inventory overview",
   "Current information is enough"
  ]
 },
 {
  "category": "Events & activities",
  "question": "Which MydEmpire activity do you enjoy the most?",
  "options": [
   "Mystery Gift Drop",
   "Treasure Hunt",
   "Empire Academy",
   "Imperial Bank",
   "Other activity"
  ]
 },
 {
  "category": "Events & activities",
  "question": "How difficult should Treasure Hunt clues be?",
  "options": [
   "Easy",
   "Moderate",
   "Challenging",
   "A mixture"
  ]
 },
 {
  "category": "Events & activities",
  "question": "Which Treasure Hunt schedule do you prefer?",
  "options": [
   "Short frequent hunts",
   "Fewer longer hunts",
   "Scheduled special hunts",
   "Random surprise hunts"
  ]
 },
 {
  "category": "Events & activities",
  "question": "What do you enjoy most about Empire Academy?",
  "options": [
   "Learning game rules",
   "Testing my knowledge",
   "Community discussion",
   "Rewards",
   "I have not participated"
  ]
 },
 {
  "category": "Events & activities",
  "question": "Which Empire Academy question type do you prefer?",
  "options": [
   "Game mechanics",
   "Strategy",
   "Resource management",
   "Calculations",
   "A mixture"
  ]
 },
 {
  "category": "Events & activities",
  "question": "How often would you like Imperial Voice polls?",
  "options": [
   "Daily",
   "2–3 times per week",
   "Once per week",
   "Only for important decisions"
  ]
 },
 {
  "category": "Events & activities",
  "question": "What type of community event would you enjoy most?",
  "options": [
   "Cooperative challenge",
   "Individual challenge",
   "Treasure hunt",
   "Trivia event",
   "Creative event"
  ]
 },
 {
  "category": "Events & activities",
  "question": "Which Mystery Gift feature makes it most exciting?",
  "options": [
   "Hidden reward",
   "Random timing",
   "Race to claim",
   "Variety of rewards",
   "All of these"
  ]
 },
 {
  "category": "Events & activities",
  "question": "What is your preferred event duration?",
  "options": [
   "A few hours",
   "One day",
   "Three days",
   "One week",
   "Depends on the event"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "How satisfied are you with your current MydEmpire experience?",
  "options": [
   "Very satisfied",
   "Satisfied",
   "Neutral",
   "Dissatisfied",
   "Very dissatisfied"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "What motivates you most to keep playing?",
  "options": [
   "Building my empire",
   "Competition",
   "Rewards",
   "Community",
   "Exploring features"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "What should Empire Square focus on?",
  "options": [
   "Game announcements",
   "Player discussions",
   "Events and activities",
   "Tips and strategies",
   "A balance of all"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "How often do you visit Empire Square?",
  "options": [
   "Several times daily",
   "Once daily",
   "A few times weekly",
   "Occasionally",
   "Rarely"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "How do you prefer to receive important game updates?",
  "options": [
   "Empire Square",
   "Dashboard notifications",
   "Discord",
   "Hive posts",
   "A combination"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "How useful are the current activity notifications?",
  "options": [
   "Very useful",
   "Mostly useful",
   "Too many",
   "Often missed",
   "I do not use them"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "Which kind of community recognition appeals to you?",
  "options": [
   "Activity leaderboard",
   "Helpful player recognition",
   "Creative contributions",
   "Personal milestones",
   "No recognition needed"
  ]
 },
 {
  "category": "Community & feedback",
  "question": "What would make you more likely to recommend MydEmpire?",
  "options": [
   "A simpler start",
   "More polished features",
   "More community events",
   "Clearer game information",
   "Better mobile experience"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "If you could receive one free surprise gift, which would you choose?",
  "options": [
   "100 EMP",
   "25 AP",
   "5 SMP",
   "1 Imperial Fragment"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "Which part of factory ownership do you find most satisfying?",
  "options": [
   "Starting construction",
   "Completing upgrades",
   "Increasing EP production",
   "Collecting goods",
   "Managing a large empire"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "What is your favourite part of discovering a new feature?",
  "options": [
   "Exploring how it works",
   "Finding a strategy",
   "Sharing it with others",
   "Seeing my progress"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "Which type of empire builder are you?",
  "options": [
   "Careful planner",
   "Fast expander",
   "Resource saver",
   "Active trader",
   "Mixed approach"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "What would you pick for a relaxed weekend activity?",
  "options": [
   "A short quiz",
   "A treasure hunt",
   "A community poll",
   "Casual chat",
   "No extra activity"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "What makes a game milestone most satisfying?",
  "options": [
   "Reaching a production target",
   "Completing a factory upgrade",
   "Collecting a rare asset",
   "Finishing a challenge",
   "Helping the community"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "Which visual style do you prefer for special event messages?",
  "options": [
   "Gold and imperial",
   "Colourful and festive",
   "Minimal and clean",
   "Different colours per event"
  ]
 },
 {
  "category": "Fun & preferences",
  "question": "What do you usually check first after logging in?",
  "options": [
   "Empire overview",
   "Rewards",
   "Empire Square",
   "Factories",
   "Market prices"
  ]
 }
];
 const bankCategory=$("bank-category"),bankSearch=$("bank-search"),bankQuestion=$("bank-question"),bankUse=$("bank-use");
 for(const category of new Set(bank.map(q=>q.category)))bankCategory.add(new Option(category,category));
 function bankSelection(){
  const q=bankQuestion.value===""?null:bank[Number(bankQuestion.value)];
  $("bank-preview").textContent=q?q.options.map((x,i)=>(i+1)+". "+x).join("\n"):"Choose a question to preview its voting options.";
  bankUse.disabled=!q||busy;
 }
 function filterBank(){
  const prev=bankQuestion.value,search=bankSearch.value.trim().toLowerCase(),category=bankCategory.value;
  const matches=bank.map((q,i)=>({q,i})).filter(({q})=>(!category||q.category===category)&&(!search||[q.question,...q.options,q.category].join(" ").toLowerCase().includes(search)));
  bankQuestion.replaceChildren(new Option("Select a ready-made question…",""));
  for(const {q,i} of matches)bankQuestion.add(new Option(q.question,String(i)));
  if(matches.some(({i})=>String(i)===prev))bankQuestion.value=prev;
  $("bank-count").textContent=matches.length+" of "+bank.length+" questions";
  bankSelection();
 }
 bankCategory.onchange=filterBank;bankSearch.oninput=filterBank;bankQuestion.onchange=bankSelection;
 bankUse.onclick=()=>{
  const q=bankQuestion.value===""?null:bank[Number(bankQuestion.value)];if(!q||busy)return;
  if($("question").value.trim()&&$("question").value.trim()!==q.question&&!confirm("Replace the question and options currently in the form?"))return;
  $("question").value=q.question;choices.forEach((input,i)=>input.value=q.options[i]||"");
  $("preview-box").hidden=true;$("question").focus();
  $("status").textContent="Question loaded. Edit or schedule it before publishing.";
 };
 filterBank();
 function mode(){const scheduled=$("mode").value==="scheduled";for(const id of ["date","time"]){$(id).disabled=!scheduled;$(id).required=scheduled;}}
 $("mode").onchange=mode;mode();
 function reset(){editing=null;$("form").reset();mode();$("form-title").textContent="Create poll";$("create").textContent="Create poll";$("preview-box").hidden=true;}
 $("reset").onclick=reset;
 function payload(){
  if(!$("form").reportValidity())return null;
  const options=choices.map(x=>x.value.trim()).filter(Boolean);
  if(options.length<2||new Set(options.map(x=>x.toLowerCase())).size!==options.length){$("status").textContent="Enter at least two distinct options.";return null;}
  const startsAt=$("mode").value==="scheduled"?$("date").value+"T"+$("time").value+"Z":null;
  if(startsAt&&(!Number.isFinite(Date.parse(startsAt))||Date.parse(startsAt)<=Date.now())){$("status").textContent="Choose a future UTC date and time.";return null;}
  return {action:editing?"edit":"create",...(editing?{id:editing}:{}),question:$("question").value.trim(),options,startsAt,hours:Number($("hours").value),privacy:$("privacy").value,visibility:$("visibility").value,changeVote:$("change").checked,notify:$("notify").checked};
 }
 $("preview").onclick=()=>{
  const p=payload();if(!p)return;const box=$("preview-box");box.replaceChildren();box.hidden=false;
  add(box,"h3",p.question);for(const x of p.options)add(box,"p","○ "+x);
  add(box,"small",(p.startsAt?utc(p.startsAt):"Immediately")+" · "+p.hours+" hours · "+$("privacy").selectedOptions[0].textContent+" · Results: "+$("visibility").selectedOptions[0].textContent);
 };
 $("form").onsubmit=e=>{e.preventDefault();const p=payload();if(p)run(p);};
 $("settings").onclick=()=>{if(!$("enabled").checked&&!confirm("Pause Imperial Voice and cancel scheduled polls? Active polls will finish."))return;run({action:"settings",enabled:$("enabled").checked});};
 $("refresh").onclick=()=>run();
 function edit(p){
  editing=p.id;$("form-title").textContent="Edit scheduled poll #"+p.id;$("create").textContent="Save poll";
  $("question").value=p.question;choices.forEach((x,i)=>x.value=p.options[i]||"");
  $("mode").value="scheduled";mode();const d=new Date(p.opens).toISOString();$("date").value=d.slice(0,10);$("time").value=d.slice(11,16);
  $("hours").value=Math.round((Date.parse(p.closes)-Date.parse(p.opens))/3600000);$("privacy").value=p.privacy;$("visibility").value=p.visibility;$("change").checked=p.changeVote;$("notify").checked=p.notify;
  $("preview-box").hidden=true;$("question").focus();
 }
 function display(data){
  $("enabled").checked=data.settings.enabled;
  const history=$("history");history.replaceChildren();
  if(!data.polls.length)add(history,"p","No polls created yet.");
  for(const p of data.polls){
   const card=add(history,"section","");card.style.cssText="border:1px solid #d9c9ec;border-radius:10px;padding:12px;margin:8px 0";
   add(card,"h3","#"+p.id+" · "+p.question);
   add(card,"p",(p.scheduled?"Scheduled":p.closed?"Closed":"Live")+" · "+utc(p.opens)+" — "+utc(p.closes)+" · "+p.total+" votes");
   add(card,"small","Privacy: "+p.privacy+" · Results: "+p.visibility+" · "+(p.changeVote?"Vote changes allowed":"One fixed vote")+" · Alert "+(p.notify?"on":"off"));
   for(let i=0;i<p.options.length;i++)add(card,"p",p.options[i]+" — "+(p.counts?.[i]||0)+" votes");
   if(p.votes?.length){const details=add(card,"details","");add(details,"summary","Private admin voting records ("+p.votes.length+")");for(const v of p.votes)add(details,"p","@"+v.username+" — "+p.options[v.choice]);}
   if(p.scheduled){
    const e=add(card,"button","Edit");e.type="button";e.onclick=()=>edit(p);
    const c=add(card,"button","Cancel");c.type="button";c.onclick=()=>{if(confirm("Cancel poll #"+p.id+"?"))run({action:"cancel",id:p.id});};
   }else if(!p.closed){const c=add(card,"button","Close now");c.type="button";c.onclick=()=>{if(confirm("Close poll now and publish final results?"))run({action:"close",id:p.id});};}
  }
 }
 async function run(body){
  if(busy)return;busy=true;for(const b of root.querySelectorAll("button"))b.disabled=true;$("status").textContent="Loading…";
  try{
   const r=await fetch(api,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
   const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");
   display(data);loaded=true;if(body?.action==="create"||body?.action==="edit")reset();
   $("status").textContent=(data.settings.enabled?"Enabled":"Paused")+(body?" · Saved":"");
  }catch(e){$("status").textContent=e.message;}finally{busy=false;for(const b of root.querySelectorAll("button"))b.disabled=false;bankSelection();}
 }
 const timer=setInterval(()=>{if(loaded){clearInterval(timer);return;}if(root.getClientRects().length&&root.clientWidth&&!busy)run();},1500);
})();

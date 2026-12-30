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
  }catch(e){$("status").textContent=e.message;}finally{busy=false;for(const b of root.querySelectorAll("button"))b.disabled=false;}
 }
 const timer=setInterval(()=>{if(loaded){clearInterval(timer);return;}if(root.getClientRects().length&&root.clientWidth&&!busy)run();},1500);
})();

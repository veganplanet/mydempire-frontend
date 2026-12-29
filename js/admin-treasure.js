(function(){
  "use strict";
  const root=document.getElementById("imperial-treasure-admin");if(!root)return;
  const $=id=>document.getElementById("treasure-"+id);
  const base=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com")+"/admin/imperial-treasure";
  let busy=false,loaded=false;
  const utc=value=>new Date(value).toISOString().slice(0,16).replace("T"," ")+" UTC";
  async function run(body){
    if(busy)return;busy=true;
    for(const button of root.querySelectorAll("button"))button.disabled=true;
    $("status").textContent="Loading…";
    try{
      const response=await fetch(base,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"});
      const data=await response.json();if(!response.ok)throw Error(data.error||"Request failed");
      const s=data.settings;$("enabled").checked=s.enabled;$("frequency").value=s.frequency;$("duration").value=s.duration;$("reward").value=s.reward;
      const selected=$("location").value;$("location").replaceChildren(new Option("Random location",""));
      for(const l of data.locations)$("location").add(new Option(l.label,l.key));
      $("location").value=selected;
      const rows=$("schedule");rows.replaceChildren();
      for(const h of [...data.hunts].sort((a,b)=>new Date(a.opens)-new Date(b.opens))){
        const tr=document.createElement("tr");
        const state=h.winner?"Claimed by @"+h.winner:new Date(h.closes)<=new Date()?"Expired":new Date(h.opens)<=new Date()?"Live":"Scheduled";
        for(const value of ["#"+h.id+(h.automatic?" · Auto":" · Manual"),utc(h.opens),utc(h.closes),h.label,h.reward+" EMP",state]){const td=document.createElement("td");td.textContent=value;tr.append(td);}
        const action=document.createElement("td");
        // Only the admin endpoint returns these exact hiding coordinates.
        if((state==="Live"||state==="Scheduled")&&/^[a-z0-9-]+\.html$/.test(h.page||"")&&/^[a-z0-9-]+$/.test(h.anchor||"")) {
          const link=document.createElement("a");link.href=h.page+"#"+encodeURIComponent(h.anchor);link.target="_blank";link.rel="noopener noreferrer";
          link.textContent=state==="Live"?"Preview chest ↗":"Open location ↗";
          link.title=state==="Live"?"Owner can inspect the chest without claiming; open the named tab if needed.":"The chest appears when the hunt starts.";
          action.append(link,document.createTextNode(" "));
        }
        if(!h.automatic&&state==="Scheduled"){
          const button=document.createElement("button");button.type="button";button.textContent="Cancel";button.disabled=true;
          button.onclick=()=>{if(confirm("Cancel scheduled Treasure Hunt #"+h.id+"?"))run({action:"cancel",id:h.id});};
          action.append(button);
        }
        tr.append(action);rows.append(tr);
      }
      $("status").textContent=(s.enabled?"Automatic hunts enabled":"Automatic hunts paused")+" · "+data.locations.length+" hiding locations"+(body?.action==="schedule"?" · Hunt scheduled":body?.action==="cancel"?" · Hunt cancelled":body?.action==="start"?" · Hunt started":body?" · Saved":"");
      if(body?.action==="schedule"){$("date").value="";$("time").value="";}
      loaded=true;
    }catch(e){$("status").textContent=e.message;}
    finally{busy=false;for(const button of root.querySelectorAll("button"))button.disabled=false;}
  }
  $("save").onclick=()=>run({enabled:$("enabled").checked,frequency:Number($("frequency").value),duration:Number($("duration").value),reward:Number($("reward").value)});
  $("refresh").onclick=()=>run();
  $("start").onclick=()=>run({action:"start",location:$("location").value});
  $("plan").onclick=()=>{
    const date=$("date"),time=$("time");
    if(!date.reportValidity()||!time.reportValidity())return;
    const startsAt=date.value+"T"+time.value+"Z";
    if(!Number.isFinite(Date.parse(startsAt))||Date.parse(startsAt)<=Date.now()){
      $("status").textContent="Choose a future date and time (UTC).";return;
    }
    run({action:"schedule",location:$("location").value,startsAt});
  };
  const timer=setInterval(()=>{if(loaded){clearInterval(timer);return;}if(root.getClientRects().length&&root.clientWidth&&!busy)run();},2000);
})();

(function(){
  "use strict";
  if(window.__mdeTreasure||!window.MDEAuth?.getUsername())return;
  window.__mdeTreasure=true;
  const page=location.pathname.split("/").pop();
  if(!["codex.html","shop.html","player-dashboard.html","factory-products.html","exchange.html","industrial-investment-board.html","marketplace.html","empire-hub.html"].includes(page))return;
  const base=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com")+"/square/treasure";
  let hunt=null,until=0,chest=null,busy=false,loading=false,previewScrolled=null;
  const style=document.createElement("style");
  style.textContent=".mde-treasure-chest{display:inline-flex!important;align-items:center;justify-content:center;width:28px;height:26px;min-width:28px;padding:2px!important;margin:2px 5px!important;border:0!important;border-radius:4px!important;background:transparent!important;vertical-align:middle;cursor:pointer;position:relative;z-index:2;box-shadow:none!important;line-height:1!important}.mde-treasure-chest:focus-visible{outline:2px solid #aa6c18!important}.mde-treasure-chest span{display:block;width:21px;height:15px;background:linear-gradient(#dfad49 0 35%,#8b4c21 36% 100%);border:2px solid #63401d;border-radius:5px 5px 3px 3px;box-shadow:inset 2px 0 #db9d39,inset -2px 0 #db9d39;position:relative}.mde-treasure-chest span:after{content:'';position:absolute;left:7px;top:4px;width:5px;height:6px;background:#ffdb78;border:1px solid #7b4c20;border-radius:1px}.mde-treasure-toast{position:fixed;bottom:75px;left:50%;transform:translateX(-50%);max-width:90vw;z-index:2147483000;background:#603d20;color:#fff4d3;border:1px solid #deac53;border-radius:10px;padding:12px 20px;box-shadow:0 4px 18px #0005;font:600 15px system-ui;text-align:center}";
  document.head.append(style);
  function remove(){chest?.remove();chest=null;}
  function toast(message){const el=document.createElement("div");el.className="mde-treasure-toast";el.setAttribute("role","status");el.textContent=message;document.body.append(el);setTimeout(()=>el.remove(),6000);}
  function mount(){
    if(!hunt||Date.now()>=until){hunt=null;remove();return;}
    const anchor=document.getElementById(hunt.anchor);
    if(!anchor||!anchor.getClientRects().length||!anchor.getBoundingClientRect().width){remove();return;}
    const target=anchor.matches("section,article")?(anchor.querySelector("h1,h2,h3,h4")||anchor):anchor;
    // Place beside the anchor, not inside dynamic numeric values or other controls.
    if(chest?.isConnected&&chest.previousElementSibling===target)return;
    remove();
    chest=document.createElement("button");chest.type="button";chest.className="mde-treasure-chest";
    chest.setAttribute("aria-label",hunt.preview?"Imperial Treasure — admin preview (no reward)":"Claim hidden Imperial Treasure");
    chest.title=hunt.preview?"Admin preview — players can claim this chest":"Imperial Treasure";
    if(hunt.preview)chest.dataset.preview="true";
    chest.append(document.createElement("span"));chest.disabled=busy;
    chest.addEventListener("click",claim);
    target.insertAdjacentElement("afterend",chest);
    if(hunt.preview&&location.hash==="#"+encodeURIComponent(hunt.anchor)&&previewScrolled!==hunt.id){
      previewScrolled=hunt.id;chest.scrollIntoView({block:"center",behavior:"instant"});
    }
  }
  async function refresh(){
    if(loading||busy||document.hidden)return;
    loading=true;
    try{
      const r=await fetch(base+"/page/"+encodeURIComponent(page),{cache:"no-store"});
      if(!r.ok){if(r.status===401||r.status===403||r.status===404){hunt=null;remove();}return;}
      const data=await r.json();hunt=data.hunt;until=Date.now()+Math.max(0,Number(hunt?.seconds||0))*1000;mount();
    }catch{}finally{loading=false;}
  }
  async function claim(){
    if(!hunt||busy||Date.now()>=until)return;
    if(hunt.preview){toast("Admin preview only — players can claim this treasure.");return;}
    busy=true;if(chest)chest.disabled=true;
    try{
      const r=await fetch(base+"/claim",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:hunt.id,token:hunt.token})});
      if(!r.ok)throw Error("Request failed");
      const data=await r.json();
      toast(data.won?"🏆 Treasure found! You earned "+data.reward+" EMP.":data.error||"This treasure is no longer available.");
      hunt=null;remove();
      window.dispatchEvent(new Event("mde:treasure-claimed"));
    }catch{toast("Unable to claim. Please try again.");}
    finally{busy=false;if(chest)chest.disabled=false;refresh();}
  }
  document.addEventListener("visibilitychange",refresh);
  setInterval(refresh,30000);setInterval(mount,1000);refresh();
})();

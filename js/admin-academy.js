(()=>{
"use strict";
const $=id=>document.getElementById("academy-"+id);
const endpoint=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com")+"/admin/empire-academy";
if(!$("admin-save"))return;
let page=1,busy=false,editing;
function add(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
function val(id){return $(id).value;}
async function load(body){
 if(busy)return;
 busy=true;$("admin-save").disabled=true;$("admin-status").textContent="Loading…";
 try{
  const response=await fetch(endpoint+"?page="+page,body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{});
  const data=await response.json();if(!response.ok)throw Error(data.error||"Academy unavailable");
  for(const k of ["enabled","ap","emp","hours"])$("admin-"+k).value=String(data.control[k]);
  $("admin-count").textContent=data.counts.unused+" unused / "+data.counts.total+" questions";
  $("admin-status").textContent=data.control.enabled?"Enabled":"Paused";
  $("admin-schedule").replaceChildren();
  for(const q of data.schedule){
   const row=add($("admin-schedule"),"p",new Date(q.opens).toISOString().slice(0,16).replace("T"," ")+" – "+new Date(q.closes).toISOString().slice(0,16).replace("T"," ")+" UTC · "+(q.settled?"Completed":Date.now()<Date.parse(q.opens)?"Upcoming":"Active")+" · "+q.participants+" answers · "+q.ap+" AP / "+q.emp+" EMP"+(q.winner?" · @"+q.winner:""));
   add(row,"small"," — "+q.prompt);
  }
  if(!data.schedule.length)add($("admin-schedule"),"p","No scheduled quizzes.");
  $("admin-questions").replaceChildren();
  for(const q of data.questions){
   const row=add($("admin-questions"),"p",q.category+" · "+q.prompt+" ");
   const btn=add(row,"button",q.reserved?"Locked":q.enabled?"Edit":"Edit (disabled)");btn.type="button";btn.disabled=q.reserved;btn.onclick=()=>edit(q);
  }
  $("admin-page").textContent="Page "+page+" of "+Math.max(1,Math.ceil(data.counts.total/20));
  $("admin-prev").disabled=page<=1;$("admin-next").disabled=page*20>=data.counts.total;
  $("admin-save").disabled=false;
  if(body?.action==="question")$("admin-editor").hidden=true;
 }catch(e){$("admin-status").textContent=e.message;}
 finally{busy=false;}
}
function edit(q){
 editing=q?.id;$("admin-editor").hidden=false;
 for(const k of ["category","prompt","explanation","difficulty","correct"])$("edit-"+k).value=q?.[k]??(k==="difficulty"?"Intermediate":k==="correct"?"0":"");
 $("edit-enabled").checked=q?.enabled??true;
 $("edit-options").replaceChildren();
 for(let i=0;i<4;i++){
  const label=add($("edit-options"),"label",String.fromCharCode(65+i)+" ");
  const input=add(label,"input","");input.id="academy-opt-"+i;input.value=q?.options[i]??"";input.required=true;input.maxLength=240;
 }
 $("admin-editor").scrollIntoView({block:"nearest"});
}
$("admin-save").onclick=()=>load({action:"settings",enabled:val("admin-enabled")==="true",ap:Number(val("admin-ap")),emp:Number(val("admin-emp")),hours:Number(val("admin-hours"))});
$("admin-refresh").onclick=()=>load();
$("admin-prev").onclick=()=>{if(page>1){page--;load();}};
$("admin-next").onclick=()=>{page++;load();};
$("admin-new").onclick=()=>edit();
$("edit-cancel").onclick=()=>$("admin-editor").hidden=true;
$("admin-editor").onsubmit=e=>{e.preventDefault();load({action:"question",id:editing,category:val("edit-category"),prompt:val("edit-prompt"),explanation:val("edit-explanation"),options:[0,1,2,3].map(i=>val("opt-"+i)),correct:Number(val("edit-correct")),difficulty:val("edit-difficulty"),enabled:$("edit-enabled").checked});};
window.MDEAdminAcademy=()=>load();
})();

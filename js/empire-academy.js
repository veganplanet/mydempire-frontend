(()=>{
"use strict";
if(!window.MDEAuth?.getUsername())return;
const root=document.getElementById("academy-archive");
if(!root)return;
const api=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"http://localhost:10000":"https://mydempire-backend-1.onrender.com")+"/square/academy/archive/";
function add(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;}
root.hidden=false;
root.innerHTML='<style>#academy-archive .academy-intro{padding:14px 18px;background:#fff9e7;border:1px solid #ecd6a0;border-radius:12px;color:#302817}#academy-archive .academy-intro p{margin:6px 0}#academy-archive .academy-rules{display:flex;gap:8px 20px;flex-wrap:wrap;font-size:14px}#academy-archive .academy-item{border-bottom:1px solid #d8dee8;padding:15px 2px}#academy-archive .academy-item h3{margin:5px 0;font-size:17px}#academy-archive .academy-item p{margin:6px 0}#academy-archive .academy-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:14px 0}#academy-archive .academy-bar button,#academy-archive select{padding:8px 12px;border-radius:8px;border:1px solid #a1aabc;background:white;color:#18283d}#academy-archive .academy-bar button:disabled{opacity:.45}#academy-archive .academy-correct{color:#167047;font-weight:700}</style><div class="academy-intro"><h2>Empire Academy</h2><p>Build a stronger empire by learning practical game mechanics, managing resources efficiently and sharing strategies with fellow players.</p><div class="academy-rules"><span>New quiz every 15 hours in Empire Square · 12 hours to answer</span><span>Free participation · Four options · Answer once</span><span>1 AP per correct answer · 10 EMP to one randomly selected correct player</span><span>Results revealed after closing · No archive rewards</span></div></div><div class="academy-bar"><h2 style="margin:0">Quiz archive</h2><label>Category <select id="academy-category"><option value="all">All categories</option></select></label><span id="academy-count" role="status"></span></div><div id="academy-list"></div><div class="academy-bar"><button id="academy-prev">Previous</button><span id="academy-page"></span><button id="academy-next">Next</button></div>';
const $=id=>root.querySelector("#academy-"+id);let page=1,category="all",ticket=0;
async function load(){
 const current=++ticket; $("prev").disabled=$("next").disabled=true;$("count").textContent="Loading…";
 try{
  const response=await fetch(api+page+"/"+encodeURIComponent(category),{signal:AbortSignal.timeout(18000)});
  if(!response.ok)throw Error("Unable to load quizzes.");
  const data=await response.json();if(current!==ticket)return;
  $("list").replaceChildren();
  $("category").replaceChildren(new Option("All categories","all"),...data.categories.map(c=>new Option(c,c)));
  $("category").value=category;
  for(const q of data.rows){
   const item=add($("list"),"article","");item.className="academy-item";
   add(item,"small",q.category+" · "+new Date(q.closes).toISOString().slice(0,10)+" UTC");
   add(item,"h3",q.prompt);
   const options=add(item,"ol","");options.type="A";
   q.options.forEach((o,i)=>{const li=add(options,"li",o);if(i===q.correct){li.className="academy-correct";li.append(" ✓");}});
   add(item,"p","Explanation: "+q.explanation);
   if(q.submitters?.length) add(item,"p","Answered by "+q.submitters.map(name=>"@"+name).join(", ")).style.overflowWrap="anywhere";
   add(item,"small",q.correct_count+" of "+q.participants+" correct · "+(q.winner?"Winner: @"+q.winner:"No winner")+(q.selected!=null?" · Your answer: "+q.options[q.selected]:""));
  }
  if(!data.rows.length)add($("list"),"p","No completed quizzes yet.");
  const pages=Math.max(1,Math.ceil(data.total/10));
  $("count").textContent=data.total?((page-1)*10+1)+"–"+Math.min(page*10,data.total)+" of "+data.total:"0 completed";
  $("page").textContent="Page "+page+" of "+pages;
  $("prev").disabled=page<=1;$("next").disabled=page>=pages;
 }catch(e){if(current===ticket)$("count").textContent=e.message+" Select the tab again to retry.";}
}
$("category").onchange=()=>{category=$("category").value;page=1;load();};
$("prev").onclick=()=>{if(page>1){page--;load();}};
$("next").onclick=()=>{page++;load();};
window.MDEAcademyArchive=()=>{page=1;return load();};
})();

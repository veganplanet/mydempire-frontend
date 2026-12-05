(function(){
'use strict';
const base=(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://localhost:10000':'https://mydempire-backend-1.onrender.com')+'/admin/iib-wallet-purchases';
const el=id=>document.getElementById(id);let pending=[];
function auth(){return {'x-admin-key':sessionStorage.getItem('MYDEMPIRE_ADMIN_KEY')||''};}
function selected(){
 const ids=[...document.querySelectorAll('.iib-wallet-check:checked')].map(x=>x.value);
 const total=pending.filter(p=>ids.includes(String(p.id))).reduce((sum,p)=>sum+BigInt(p.hive_amount),0n);
 el('iib-wallet-selected').textContent='Selected pending total: '+total.toString()+' HIVE';return ids;
}
async function load(){
 try{
  el('iib-wallet-status').textContent='Loading…';
  const r=await fetch(base,{headers:auth(),cache:'no-store'}),data=await r.json();
  if(!r.ok||!data.success)throw Error(data.error||'Unable to load purchases');
  pending=data.purchases.filter(p=>!p.transferred_at);
  el('iib-wallet-summary').textContent='Pending manual transfer: '+data.pendingHive+' HIVE across '+data.pendingCount+' purchases. Showing the latest 500 purchases.';
  const table=el('iib-wallet-rows');table.replaceChildren();
  for(const p of data.purchases){
   const tr=document.createElement('tr'),checkCell=document.createElement('td');
   if(!p.transferred_at){const box=document.createElement('input');box.type='checkbox';box.className='iib-wallet-check';box.value=String(p.id);box.addEventListener('change',selected);checkCell.append(box);}
   tr.append(checkCell);
   for(const value of ['@'+p.username,p.hive_amount,(BigInt(p.iic_micro)/1000000n).toString(),new Date(p.created_at).toLocaleString(),p.transferred_at?(p.transfer_txid?'Recorded: '+p.transfer_txid:'Recorded without transaction ID'):'Pending']){
    const td=document.createElement('td');td.textContent=value;tr.append(td);
   }
   table.append(tr);
  }
  selected();el('iib-wallet-status').textContent='';
 }catch(e){el('iib-wallet-status').textContent=e.message||'Unable to load purchases.';}
}
el('iib-wallet-refresh').addEventListener('click',load);
el('iib-wallet-record').addEventListener('click',async()=>{
 const ids=selected(),txId=el('iib-wallet-tx').value.trim().toLowerCase();
 if(!ids.length){el('iib-wallet-status').textContent='Select pending purchases first.';return;}
 if(txId&&!/^[a-f0-9]{40}$/.test(txId)){el('iib-wallet-status').textContent='Enter a valid transaction ID or leave it blank.';return;}
 try{
  const r=await fetch(base+'/record-transfer',{method:'POST',headers:{...auth(),'Content-Type':'application/json'},body:JSON.stringify({ids,txId})}),data=await r.json();
  if(!r.ok||!data.success)throw Error(data.error||'Unable to record transfer');
  el('iib-wallet-tx').value='';await load();el('iib-wallet-status').textContent='Transfer recorded for '+data.marked+' purchases.';
 }catch(e){el('iib-wallet-status').textContent=e.message||'Unable to record transfer.';}
});
})();

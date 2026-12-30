(function(){
function directionLabel(direction,closed=false){
 const label=direction==='UP'?'↗ Upside':direction==='DOWN'?'↘ Downside':direction==='BOTH'?'↗ Upside / ↘ Downside':'Direction unavailable';
 return closed?'Closed · '+label:label;
}
'use strict';
const base=(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://localhost:10000':'https://mydempire-backend-1.onrender.com')+'/api/iib/v2';
const ids=['food','textile','pharma','chemical','supermarket'];
const labels={food:'🌾 Food',textile:'🧵 Textile',pharma:'💊 Pharma',chemical:'⚗️ Chemical',supermarket:'🛒 Supermarket'};
const el=id=>document.getElementById(id);
const state={eligible:null,viewPlayer:'',active:false,weekId:null,account:null,prices:{},purchase:null,busy:false,separateFree:false,freePosition:null,positions:[],dashboardPrices:{},weekEndsAt:null};
function username(){return window.MDEAuth?.getUsername()||'';}
function key(kind){return 'myd_iib_'+kind+'_'+username();}
function message(text,error,inline=false){el('message').textContent=inline?'':text;el('message').className=error?'error':'ok';const local=el('withdrawError');if(local){local.textContent=inline?text:'';local.hidden=!inline;}}
function micro(value){
 if(typeof value!=='string'||!/^\d+$/.test(value))return '—';
 const rounded=(BigInt(value)+500n)/1000n;return (rounded/1000n).toString()+'.'+(rounded%1000n).toString().padStart(3,'0').replace(/0+$/,'').padEnd(2,'0');
}
function displayWalletHive(value){const match=/^(\d+)(?:\.(\d+))?$/.exec(String(value));return match?match[1]+'.'+(match[2]||'').padEnd(3,'0').slice(0,3):'unavailable';}
function exactMicro(n){return (n/1000000n).toString()+'.'+(n%1000000n).toString().padStart(6,'0');}
function maxWithdraw(){const p=state.positions.find(p=>p.industry===el('industry').value),q=state.dashboardPrices[el('industry').value];return p&&q&&(p.direction||'UP')===el('direction').value?BigInt(p.valueMicro??(BigInt(p.unitsMicro)*BigInt(q.priceMicro)/1000000n)):0n;}
async function api(path,options={}){
 const response=await fetch(base+path,{cache:'no-store',...options,headers:{Accept:'application/json',...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||data.success!==true){const error=Error(data.error||'IIB service unavailable');error.status=response.status;throw error;}
 return data;
}
function render(){
 const root=el('prices');root.replaceChildren();
 for(const id of ids){
  const box=document.createElement('div');box.className='sector';
  const title=document.createElement('strong');title.textContent=labels[id];
  const price=document.createElement('span');price.textContent=state.prices[id]?((Number(state.prices[id].priceMicro)/100000000-1)*100).toFixed(2)+'% this week':'Awaiting update';
  box.append(title,price);root.append(box);
 }
 const signed=!!username(),viewing=!!state.viewPlayer,ready=state.active&&signed&&state.eligible===true&&!state.busy&&!viewing;
 el('loginStatus').textContent=signed?(state.eligible===false?'Signed in as @'+username()+' · Read-only: 1,000 EP/day is needed to participate.':state.eligible===null?'Signed in as @'+username()+' · Checking eligibility…':'Signed in as @'+username()):'Read-only view. Sign in with Hive Keychain to participate.';
 el('boardSignIn').hidden=signed;
 el('boardSignIn').disabled=state.busy;
 el('enroll').disabled=!ready||BigInt(state.account?.freeGrantMicro||'0')>0n;
 el('buy').disabled=!ready||!state.account;
 el('sell').disabled=!ready||!state.account;
 el('maxInvest').disabled=!ready||!state.account||BigInt(state.account.cashMicro||'0')===0n;
 el('maxWithdraw').disabled=!ready||!state.account||maxWithdraw()===0n;
 el('investFree').disabled=!ready||!state.account||!state.separateFree||!!state.freePosition||String(state.account.freeGrantMicro)!=='1000000000';
 el('investFree').hidden=!state.separateFree;
 el('purchase').disabled=!ready||!state.purchase?.enabled||!!localStorage.getItem(key('payment'));
 el('claim').disabled=!signed||state.busy||viewing||state.eligible!==true;
 el('walletPurchase').disabled=!ready||!!localStorage.getItem(key('walletPurchase'));
 el('retryWalletPurchase').hidden=!signed||!localStorage.getItem(key('walletPurchase'));
 el('retryWalletPurchase').disabled=!ready;
 el('retryTrade').hidden=viewing||!signed||!sessionStorage.getItem(key('order'));
 const selected=state.prices[el('industry').value];
 let notice=el('withdrawBalance');
 if(!notice){notice=document.createElement('div');notice.id='withdrawBalance';notice.className='notice';notice.setAttribute('aria-live','polite');el('units').before(notice);const error=document.createElement('p');error.id='withdrawError';error.className='error';error.hidden=true;error.setAttribute('role','alert');el('units').after(error);}
 notice.hidden=!signed||!state.account||viewing;
 if(!notice.hidden){
  const id=el('industry').value, free=state.separateFree&&state.freePosition?.industry===id?state.freePosition:null;
  const position=state.positions.find(p=>p.industry===id), quote=state.dashboardPrices[id];
  const available=position&&!quote?'unavailable':micro(maxWithdraw().toString())+' IIC';
  const date=state.weekEndsAt?' until '+new Date(state.weekEndsAt).toUTCString():' until the weekly reset';
  notice.textContent='Purchased investment available to withdraw: '+available+'. '+(free?'Free investment: '+micro(free.valueMicro)+' IIC — locked'+date+'; it expires at reset.':'No locked free investment in this industry.');
 }
 el('quote').textContent=selected?'Industry change this week: '+((Number(selected.priceMicro)/100000000-1)*100).toFixed(2)+'%.':'No current market value.';
}
let publicInvestments=null;
async function refreshPlayers(){
 const select=el('view-player'),chosen=state.viewPlayer;
 try{
  const data=await api('/investments');publicInvestments=data;
  select.replaceChildren();
  const own=document.createElement('option');own.value='';own.textContent=username()?'My account (@'+username()+')':'My account';select.append(own);
  for(const p of data.players||[]){
   if(p.username===username())continue;
   const option=document.createElement('option');option.value=p.username;option.textContent='@'+p.username;select.append(option);
  }
  if(chosen&&!Array.from(select.options).some(o=>o.value===chosen)){
   const option=document.createElement('option');option.value=chosen;option.textContent='@'+chosen;select.append(option);
  }
  select.value=chosen;
 }catch(_){publicInvestments=null;}
}
function renderViewedPlayer(){
 if(!state.viewPlayer)return;
 const name=state.viewPlayer,player=publicInvestments?.players?.find(p=>p.username===name);
 el('account-title').textContent='@'+name+' investment account';
 el('view-player-status').textContent='Viewing @'+name+' · read-only. Return to My account to trade.';
 el('loginStatus').textContent='Public player view';el('boardSignIn').hidden=true;
 el('account').textContent=player?'Available: '+micro(String(player.availableMicro))+' IIC':'Player investments are unavailable or no longer active this week.';
 el('holdings').replaceChildren();el('freePosition').hidden=true;
 const box=el('liveProfit');box.replaceChildren();box.hidden=!player;
 if(!player)return;
 let loss=0n,total=BigInt(player.availableMicro||'0');
 const reward=document.createElement('strong');reward.className='iib-reward';reward.textContent='Estimated EMP reward: '+micro(player.rewardMicro)+' EMP';
 const title=document.createElement('strong'),rows=document.createElement('div');
 for(const item of player.investments){
  const profit=BigInt(item.profitMicro);if(profit<0n)loss-=profit;total+=BigInt(item.valueMicro);
  const row=document.createElement('div');row.className='row';
  const left=document.createElement('span');left.textContent=(labels[item.industry]||item.industry)+' · '+(item.kind==='free'?'Free':item.kind==='combined'?'Combined':'Purchased');
  const right=document.createElement('span');right.textContent='Current '+micro(item.valueMicro)+' IIC · '+(profit>0n?'+':profit<0n?'-':'')+micro((profit<0n?-profit:profit).toString())+' IIC · '+micro(item.rewardMicro)+' EMP';
  const badge=document.createElement('small');
  badge.style.cssText='display:block;width:fit-content;margin:3px 0;padding:2px 7px;border-radius:8px;font-weight:700;line-height:1.4;';
  const down=item.direction==='DOWN',neutral=item.closed||(!down&&item.direction!=='UP');
  badge.style.background=neutral?'#e8edf3':down?'#ffedd5':'#ccfbf1';
  badge.style.color=neutral?'#334155':down?'#9a3412':'#115e59';
  badge.textContent=directionLabel(item.direction,item.closed);
  left.append(badge);
  row.append(left,right);rows.append(row);
  const detail=document.createElement('small');detail.textContent='Invested: '+micro(item.investedMicro)+' IIC · Withdrawn after fees: '+micro(item.withdrawnMicro)+' IIC';rows.append(detail);
 }
 title.className=loss>0n?'error':'ok';title.textContent='Loss in losing investments: '+micro(loss.toString())+' IIC';
 const totalLine=document.createElement('div');totalLine.textContent='Total current value: '+micro(total.toString())+' IIC';
 const hint=document.createElement('small');hint.textContent='Estimated at current published values; the final reward is calculated at the weekly reset.';
 const deduction=document.createElement('div');deduction.textContent=typeof player.estimatedIicDeductionMicro==='string'?'Estimated IIC deduction at reset: '+micro(player.estimatedIicDeductionMicro)+' IIC (purchased only)':'Estimated IIC deduction unavailable.';
 box.append(reward,deduction,title,totalLine,rows,hint);
}
el('view-player').addEventListener('change',()=>{
 state.viewPlayer=el('view-player').value;
 if(!state.viewPlayer){el('account-title').textContent='Your investment account';el('view-player-status').textContent='Your account is selected.';void refresh();return;}
 render();renderViewedPlayer();
});
let leaderboardData=null,leaderboardPeriod='current';
function renderLeaderboard(){
 const current=leaderboardPeriod==='current',board=leaderboardData?.[leaderboardPeriod],rows=el('leaderboardRows');rows.replaceChildren();
 el('leaderboardCurrent').setAttribute('aria-pressed',String(current));
 el('leaderboardPrevious').setAttribute('aria-pressed',String(!current));
 if(!board||!board.players.length){el('leaderboardStatus').textContent=current?'No eligible participants yet this week.':'No settled results available for the previous week.';return;}
 el('leaderboardStatus').textContent=(current?'Estimated rewards':'Final rewards')+' · Week ending '+new Date(board.week.endsAt).toUTCString();
 board.players.forEach((player,index)=>{
  const tr=document.createElement('tr');
  const values=[String(index+1),'@'+player.username,micro(player.rewardMicro)+' EMP',player.returnPercent===null?'—':(Number(player.returnPercent)>0?'+':'')+player.returnPercent+'%'];
  for(const value of values){const td=document.createElement('td');td.textContent=value;tr.append(td);}
  rows.append(tr);
 });
}
async function refreshLeaderboard(){
 try{leaderboardData=await api('/leaderboard');renderLeaderboard();}
 catch(_){el('leaderboardRows').replaceChildren();el('leaderboardStatus').textContent='Leaderboard unavailable. Please refresh.';}
}
el('leaderboardCurrent').onclick=()=>{leaderboardPeriod='current';renderLeaderboard();};
el('leaderboardPrevious').onclick=()=>{leaderboardPeriod='previous';renderLeaderboard();};
async function refresh(){
 void refreshLeaderboard();
 await refreshPlayers();
 try{
  const market=await api('/market');
  state.active=market.active===true;state.weekId=market.week?.id||null;state.weekEndsAt=market.week?.endsAt||null;
  state.prices=Object.fromEntries((market.prices||[]).filter(p=>ids.includes(p.industry)).map(p=>[p.industry,p]));
  el('status').textContent=state.active?'Market open':'The market is not currently open.';
  el('week').textContent=market.week?'Week ends '+new Date(market.week.endsAt).toUTCString():'';
  const rate=el('reward-rate');if(rate){const current=market.week?.rewardPercent,next=market.nextRewardPercent;rate.textContent=Number.isInteger(current)?'Current reward: '+current+' EMP per 100 IIC profit'+(Number.isInteger(next)?' · Next cycle: '+next+' EMP per 100 IIC profit':''):'Weekly EMP reward rate unavailable.';}
  const deduction=el('deduction-rate');if(deduction){const current=market.week?.iicDeductionPercent,next=market.nextIicDeductionPercent;deduction.textContent=Number.isInteger(current)?'Purchased IIC deduction: '+current+' IIC per 100 EMP earned from purchased investments'+(Number.isInteger(next)?' · Next cycle: '+next+' IIC per 100 purchased-investment EMP':'')+' · Free IIC rewards exempt.':'Purchased IIC deduction rate unavailable.';}
  const example=el('deduction-example');if(example&&Number.isInteger(market.week?.rewardPercent)&&Number.isInteger(market.week?.iicDeductionPercent)){const reward=BigInt(market.week.rewardPercent)*1000000n,fee=reward*BigInt(market.week.iicDeductionPercent)/100n;example.textContent='Current cycle example: 1,000 purchased IIC + 100 IIC profit earns '+micro(reward.toString())+' EMP, deducts '+micro(fee.toString())+' IIC, and carries forward '+micro((1000000000n-fee).toString())+' IIC (no other losses).';}
  const apRule=el('ap-reward-rule');if(apRule){const split=market.week?.splitApRewards;apRule.textContent=split===true?'Weekly AP: 1 for free IIC, 2 for purchased IIC, 3 for both.':split===false?'Current week: 3 AP for participating. Next cycle: 1 AP for free IIC, 2 AP for purchased IIC, 3 AP for both.':'AP rewards are calculated at the weekly reset.';}
 }catch(e){state.active=false;state.prices={};el('status').textContent='Market data unavailable.';if(el('reward-rate'))el('reward-rate').textContent='Weekly EMP reward rate unavailable.';if(el('deduction-rate'))el('deduction-rate').textContent='Purchased IIC deduction rate unavailable.';if(el('ap-reward-rule'))el('ap-reward-rule').textContent='AP rewards are calculated at the weekly reset.';}
 try{state.purchase=await api('/purchase-options');}catch(e){state.purchase=null;}
 state.eligible=null;state.account=null;state.positions=[];state.dashboardPrices={};state.separateFree=false;state.freePosition=null;el('holdings').replaceChildren();
 el('liveProfit').hidden=true;el('liveProfit').textContent='';
 if(username()){
  try{const wallet=await api('/wallet-hive');el('walletHiveBalance').textContent='Wallet HIVE: '+displayWalletHive(wallet.balance)+' HIVE';}catch(_){el('walletHiveBalance').textContent='Wallet HIVE balance unavailable.';}
  try{const eligibility=await api('/eligibility');state.eligible=eligibility.eligible===true;}catch(_){state.eligible=null;}
  try{
   const data=await api('/dashboard');const d=data.dashboard;state.account=d?.account||null;state.separateFree=!!d?.separateFree;state.freePosition=d?.freePosition||null;state.positions=d?.positions||[];state.dashboardPrices=Object.fromEntries((d?.prices||[]).map(p=>[p.industry,p]));
   const freeBox=el('freePosition');freeBox.hidden=!state.separateFree;if(state.separateFree)freeBox.textContent=state.freePosition?'Free investment: '+(labels[state.freePosition.industry]||state.freePosition.industry)+' · '+directionLabel(state.freePosition.direction)+' · '+micro(state.freePosition.valueMicro)+' IIC · '+micro(state.freePosition.rewardMicro)+' EMP estimated · locked until reset':'Free IIC: '+(state.account?.freeGrantMicro==='1000000000'?'1,000 available to invest in one industry':'not yet allocated');
   el('account').textContent=state.account?'Available: '+micro(String(state.account.cashMicro))+' IIC':'No IIB account for this week yet.';
   if(d?.active&&state.account&&Array.isArray(d.positions)&&Array.isArray(d.prices)){
    try{
     const whole=value=>{if(typeof value!=='string'||!/^[0-9]+$/.test(value))throw Error('Missing balance');return BigInt(value);};
     let total=whole(state.account.cashMicro);
     const baseline=(d.separateFree?0n:whole(state.account.freeGrantMicro))+whole(state.account.contributedMicro)+whole(state.account.carriedForwardMicro);
     const quoteMap=new Map(d.prices.map(p=>[p.industry,p]));
     for(const p of d.positions){
      const units=whole(p.unitsMicro);
      if(units===0n)continue;
      const quote=quoteMap.get(p.industry);
      if(!quote)throw Error('Missing market value');
      const price=whole(quote.priceMicro);
      if(price===0n)throw Error('Invalid market value');
      total+=p.valueMicro!=null?whole(p.valueMicro):units*price/1000000n;
     }
     const profit=total-baseline;
     if(!Array.isArray(d.industryResults))throw Error('Industry results unavailable');
     let loss=d.industryResults.reduce((sum,r)=>{if(!/^-?[0-9]+$/.test(r.profitMicro))throw Error('Invalid industry result');const n=BigInt(r.profitMicro);return n<0n?sum-n:sum;},0n);
     if(d.freePosition){const n=BigInt(d.freePosition.profitMicro);if(n<0n)loss-=n;}
     const box=el('liveProfit');box.replaceChildren();
     const title=document.createElement('strong');
     title.textContent='Loss in losing investments: '+micro(loss.toString())+' IIC';
     title.className=loss>0n?'error':'ok';
     const details=document.createElement('div');
     if(!Array.isArray(d.industryResults)||typeof d.estimatedEmpRewardMicro!=='string')throw Error('Industry results unavailable');
     details.textContent=(d.separateFree?'Purchased IIC current value: ':'Total value: ')+micro(total.toString())+' IIC';
     const reward=document.createElement('strong');reward.className='iib-reward';reward.textContent='Estimated EMP reward: '+micro(d.estimatedEmpRewardMicro)+' EMP';
     const sectors=document.createElement('div');
     for(const result of d.industryResults.filter(r=>r.active)){
      if(!/^-?[0-9]+$/.test(result.profitMicro)||!/^\d+$/.test(result.rewardMicro))throw Error('Invalid industry result');
      const amount=BigInt(result.profitMicro),line=document.createElement('div');
      line.className=amount<0n?'error':'ok';
      const holding=state.positions.find(p=>p.industry===result.industry && BigInt(p.unitsMicro)>0n);
      line.textContent=(labels[result.industry]||result.industry)+' · '+(holding?directionLabel(holding.direction):'Closed')+': '+(amount>0n?'+':amount<0n?'-':'')+micro((amount<0n?-amount:amount).toString())+' IIC · '+micro(result.rewardMicro)+' EMP';
      sectors.append(line);
     }
     const hint=document.createElement('small');
     hint.textContent='Each profitable industry earns EMP independently. Estimates use the latest published values; the final reward is calculated at the weekly reset.';
     const deduction=document.createElement('div');deduction.textContent=typeof d.estimatedIicDeductionMicro==='string'?'Estimated IIC deduction at reset: '+micro(d.estimatedIicDeductionMicro)+' IIC (purchased only)':'Estimated IIC deduction unavailable.';
     const carry=document.createElement('div');carry.textContent=typeof d.estimatedPurchasedCarryForwardMicro==='string'?'Estimated purchased IIC carried forward: '+micro(d.estimatedPurchasedCarryForwardMicro)+' IIC':'';carry.hidden=!carry.textContent;
     box.append(reward,deduction,carry,title,details,sectors,hint);box.hidden=false;
    }catch(_){
     const box=el('liveProfit');box.textContent='Weekly profit / loss is unavailable until all investment values load.';box.hidden=false;
    }
   }
   for(const position of d?.positions||[]){
    if(BigInt(position.unitsMicro)===0n)continue;
    const row=document.createElement('div');row.className='row';
    const title=document.createElement('span');title.textContent=labels[position.industry]||position.industry;
    const direction=document.createElement('small');direction.style.display='block';direction.style.fontWeight='600';direction.className=position.direction==='DOWN'?'error':'ok';direction.textContent=position.direction==='DOWN'?'↘ DOWN · Bearish':'↗ UP · Bullish';title.append(direction);
    const value=document.createElement('strong');const quote=state.prices[position.industry];
    const investmentValue=position.valueMicro??(quote?(BigInt(position.unitsMicro)*BigInt(quote.priceMicro)/1000000n).toString():null);
    value.textContent=investmentValue!==null?micro(investmentValue)+' IIC current value':'Value unavailable';
    row.append(title,value);el('holdings').append(row);
   }
  }catch(e){el('account').textContent='Account unavailable. Please refresh.';}
  const pending=localStorage.getItem(key('payment'));if(pending&&pending!=='unknown')el('txid').value=pending;
 }else {el('account').textContent='Sign in to view your IIC and holdings.';el('walletHiveBalance').textContent='Wallet HIVE: sign in to view';}
 render();renderViewedPlayer();
}
async function run(fn){if(state.busy||state.viewPlayer||state.eligible!==true)return;state.busy=true;render();try{await fn();}catch(e){message(e.message||'Request failed.',true);}finally{state.busy=false;render();}}
el('maxInvest').onclick=()=>{if(state.account)el('units').value=exactMicro(BigInt(state.account.cashMicro));};
el('maxWithdraw').onclick=()=>{el('units').value=exactMicro(maxWithdraw());};
el('refresh').onclick=()=>{if(!state.busy)void refresh();};
el('industry').onchange=render;
el('direction').onchange=render;
el('enroll').onclick=()=>run(async()=>{await api('/enroll',{method:'POST',body:'{}'});message('Enrollment complete.');await refresh();});
async function sendOrder(order){
 await api('/trade',{method:'POST',body:JSON.stringify(order)});
 sessionStorage.removeItem(key('order'));message('Order completed.');await refresh();
}
function order(side){return run(async()=>{
 if(sessionStorage.getItem(key('order')))throw Error('Retry the pending order before placing another one.');
 const amount=el('units').value.trim();
 if(!/^(0|[1-9][0-9]*)(?:\.[0-9]{1,6})?$/.test(amount)||Number(amount)<=0)throw Error('Enter a positive IIC amount, up to six decimal places.');
 if(side==='BUY'&&Number(amount)<1000)throw Error('Minimum investment is 1,000 IIC.');
 if(side==='SELL'){
  const parts=amount.split('.'),requested=BigInt(parts[0])*1000000n+BigInt((parts[1]||'').padEnd(6,'0'));
  const position=state.positions.find(p=>p.industry===el('industry').value);
  if(position&&!state.dashboardPrices[el('industry').value]){message('The withdrawable balance is unavailable. Please refresh.',true,true);return;}
  if(requested>maxWithdraw()){message('You can withdraw only your purchased investment in this industry ('+micro(maxWithdraw().toString())+' IIC available). Free investment is locked until the weekly reset.',true,true);return;}
 }
 if(!crypto.randomUUID)throw Error('Secure order IDs are unavailable in this browser.');
 const order={industry:el('industry').value,side,amount,direction:el('direction').value,clientOrderId:crypto.randomUUID()};
 sessionStorage.setItem(key('order'),JSON.stringify({weekId:state.weekId,order}));
 try{await sendOrder(order);}catch(e){if(e.status===400||e.status===403)sessionStorage.removeItem(key('order'));message(e.message+(e.status===400||e.status===403?'':' If the result is uncertain, retry the same order.'),true);}
});}
el('investFree').onclick=()=>run(async()=>{await api('/free-investment',{method:'POST',body:JSON.stringify({industry:el('industry').value,direction:el('direction').value})});message('Free investment locked until the weekly reset.');await refresh();});
el('buy').onclick=()=>order('BUY');el('sell').onclick=()=>order('SELL');
el('retryTrade').onclick=()=>run(async()=>{const pending=sessionStorage.getItem(key('order'));if(!pending)throw Error('No pending order.');const saved=JSON.parse(pending);if(!state.weekId||saved.weekId!==state.weekId)throw Error('This pending order belongs to an earlier week; contact support before placing another order.');await sendOrder(saved.order);});
async function claim(txId){
 if(!/^[a-f0-9]{40}$/.test(txId))throw Error('Enter a valid 40-character transaction ID.');
 await api('/hive-purchase/claim',{method:'POST',body:JSON.stringify({txId,operationIndex:0})});
 localStorage.removeItem(key('payment'));message('HIVE payment credited to your IIC account.');await refresh();
}
el('claim').onclick=()=>run(async()=>{await claim(el('txid').value.trim().toLowerCase());});
async function finishWalletPurchase(saved){
 try{
  await api('/wallet-purchase',{method:'POST',body:JSON.stringify(saved)});
  localStorage.removeItem(key('walletPurchase'));message('Wallet HIVE purchase credited to your IIC account.');await refresh();
 }catch(e){
  if(e.status===400||e.status===403)localStorage.removeItem(key('walletPurchase'));
  throw Error(e.message+(e.status===400||e.status===403?'':' Retry the same purchase to check the result.'));
 }
}
el('walletPurchase').onclick=()=>run(async()=>{
 if(localStorage.getItem(key('walletPurchase')))throw Error('Retry the pending Wallet HIVE purchase first.');
 const amount=el('hiveAmount').value.trim();
 if(!/^[1-9][0-9]{0,5}$/.test(amount)||Number(amount)>100000)throw Error('Enter a positive whole HIVE amount.');
 if(!crypto.randomUUID)throw Error('Secure purchase IDs are unavailable in this browser.');
 const saved={hiveAmount:amount,requestId:crypto.randomUUID()};
 localStorage.setItem(key('walletPurchase'),JSON.stringify(saved));await finishWalletPurchase(saved);
});
el('retryWalletPurchase').onclick=()=>run(async()=>{
 const pending=localStorage.getItem(key('walletPurchase'));if(!pending)throw Error('No pending Wallet HIVE purchase.');
 await finishWalletPurchase(JSON.parse(pending));
});
el('purchase').onclick=()=>run(async()=>{
 if(!window.hive_keychain)throw Error('Install or enable Hive Keychain first.');
 if(localStorage.getItem(key('payment')))throw Error('A previous payment needs to be credited first.');
 // Refresh server options immediately before opening the wallet.
 const options=await api('/purchase-options');
 if(!options.enabled||!options.recipient||options.memo!=='mydempire:iib'||options.iicPerHive!==1000)throw Error('HIVE purchases are unavailable.');
 const eligibility=await api('/hive-purchase/eligibility');
 if(eligibility.eligible!==true)throw Error('You need at least 1,000 EP/day and an open IIB week to purchase IIC.');
 const amount=Number(el('hiveAmount').value);
 if(!Number.isSafeInteger(amount)||amount<1||amount>100000)throw Error('Enter a positive whole HIVE amount.');
 localStorage.setItem(key('payment'),'unknown');
 let result;
 try{result=await new Promise(resolve=>window.hive_keychain.requestTransfer(username(),options.recipient,amount.toFixed(3),options.memo,'HIVE',resolve));}
 catch(e){throw Error('Wallet response unavailable. Check your wallet history before sending again.');}
 if(!result?.success){localStorage.removeItem(key('payment'));throw Error(result?.message||'Payment cancelled.');}
 const id=String(result.result?.id||result.result?.transaction_id||result.tx_id||result.transaction_id||'').toLowerCase();
 if(!/^[a-f0-9]{40}$/.test(id)){message('Payment sent. Enter its transaction ID below, then select Retry payment credit.',true);return;}
 localStorage.setItem(key('payment'),id);el('txid').value=id;
 try{await claim(id);}catch(e){message('Payment sent. Credit is pending: '+e.message+' Retry payment credit shortly.',true);}
});
// Both login buttons use a signed Hive session and stay on this board.
async function connectBoardWallet(){
 if(state.busy)return;
 const suggested=new URLSearchParams(location.search).get('user')||localStorage.getItem('mde_username')||'';
 const entered=prompt('Enter your Hive username to connect:',suggested);
 if(entered===null)return;
 const name=entered.trim().replace(/^@/,'').toLowerCase();
 if(!name){message('Enter your Hive username.',true);return;}
 state.busy=true;render();
 try{
  await window.MDEAuth.signIn(name);
  // Drop any username query parameter; authentication uses the signed session.
  location.replace('industrial-investment-board.html');
 }catch(error){message(error.message||'Unable to sign in.',true);}
 finally{state.busy=false;render();}
}
document.getElementById('boardSignIn').addEventListener('click',connectBoardWallet);
const loginButton=document.getElementById('appbarLoginBtn');
if(loginButton)loginButton.addEventListener('click',connectBoardWallet);
refresh();setInterval(refresh,60000);
})();

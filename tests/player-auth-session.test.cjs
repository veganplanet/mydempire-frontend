const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/player-auth.js', 'utf8');
function storage() { const map = new Map(); return {getItem: k => map.has(k) ? map.get(k) : null, setItem: (k,v) => map.set(k,String(v)), removeItem: k => map.delete(k)}; }
function tab(shared, session) {
 const calls=[];
 const window={fetch: async (input, init) => {calls.push({input,init});return {ok:true,json:async()=>({success:true,challenge:'challenge',challengeId:'id',token:'verified-token',username:'mydempire',expiresAt:new Date(Date.now()+60000).toISOString()})}}, hive_keychain:{requestSignBuffer:(u,c,p,cb)=>cb({success:true,result:'signed'})}};
 const ctx={window,localStorage:shared,sessionStorage:session,location:{hostname:'www.mydempire.com',href:'https://www.mydempire.com/'},URL,Request,Headers,Date,alert:()=>{},document:{},console};
 vm.runInNewContext(source,ctx);return {auth:window.MDEAuth,fetch:window.fetch,calls};
}
(async()=>{
 const shared=storage(), old=storage(), fresh=storage();
 old.setItem('mde_player_session','old-token');old.setItem('mde_player_session_user','mydempire');old.setItem('mde_player_session_expiry',new Date(Date.now()+60000).toISOString());
 const a=tab(shared,old), b=tab(shared,fresh);
 assert.equal(a.auth.getUsername(),'mydempire');assert.equal(b.auth.getToken(),'old-token');
 await b.fetch('https://mydempire-backend-1.onrender.com/player/test');assert.equal(b.calls[0].init.headers.get('authorization'),'Bearer old-token');
 await b.fetch('https://example.com/');assert.equal(b.calls[1].init,undefined);
 old.setItem('mde_player_session','old-token');old.setItem('mde_player_session_user','mydempire');old.setItem('mde_player_session_expiry',new Date(Date.now()+60000).toISOString());
 b.auth.clearSession();assert.equal(a.auth.getToken(),'');assert.equal(tab(shared,old).auth.getToken(),'');
 await a.auth.signIn('@mydempire');assert.equal(b.auth.getToken(),'verified-token');assert.equal(b.auth.getUsername(),'mydempire');
 shared.setItem('mde_player_session_shared_v1',JSON.stringify({token:'expired',username:'mydempire',expiresAt:'2000-01-01'}));assert.equal(a.auth.getToken(),'');assert.equal(b.auth.getToken(),'');
 shared.setItem('mde_player_session_shared_v1','broken');assert.equal(a.auth.getUsername(),'');
 console.log('PASS: legacy migration, shared windows, API token scope, logout, sign-in, expiry and malformed session');
})().catch(e=>{console.error(e);process.exit(1)});

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto'),PonteGEDCOM=require('./gedcom.js');
const src=fs.readFileSync(__dirname+'/app.js','utf8');let n=0;const check=(v,t)=>{assert.ok(v,t);console.log('PASS',t);n++};
const data=PonteGEDCOM.example(2);data.persons=data.persons.map((p,i)=>({...p,id:i===0?'ABCD-123':'FAKE-'+i}));
function create({query='',pending=null,configured=true}={}){
 const items=new Map(),calls=[],storage=new Map();if(pending)storage.set('nta-ponte-oauth-v1',JSON.stringify(pending));
 function el(id){if(!items.has(id))items.set(id,{id,value:id==='generations'?'4':'',textContent:'',checked:false,hidden:false,disabled:false,addEventListener(){},setAttribute(){},replaceChildren(){},append(){},remove(){},click(){}});return items.get(id)}
 let navigation='';const loc={href:'https://jsinatro.github.io/nta/ponte-genealogica/'+query,search:query,assign(u){navigation=u}};
 const ctx={window:{PONTE_CONFIG:{clientId:configured?'fake-client-id':'',environment:'beta'},addEventListener(){}},document:{getElementById:el,documentElement:{dataset:{}},querySelector(){return{}},createElement(){return el('row'+Math.random())},body:{append(){}}},NTATheme:{bind(){return()=>{}}},location:loc,history:{replaceState(){}},sessionStorage:{setItem(k,v){storage.set(k,v)},getItem(k){return storage.get(k)},removeItem(k){storage.delete(k)}},crypto:webcrypto,TextEncoder,URL,URLSearchParams,PonteGEDCOM,btoa,AbortController,DOMException,setTimeout,clearTimeout,fetch:async(u,opts)=>{calls.push({u,opts});return{ok:true,status:200,json:async()=>u.endsWith('/token')?{access_token:'fixture-token-only'}:u.includes('/ancestry?')?data:{persons:[{id:'OTHER-123'}]}}},console};
 vm.createContext(ctx);vm.runInContext(src,ctx);
 return {el,calls,storage,get navigation(){return navigation}};
}
(async()=>{
 const c=create({configured:false});check(c.el('login').disabled&&!c.el('pid').disabled&&c.calls.length===0,'no public client key, no pretend login or auto-query');
 const x=create();x.el('pid').value='abcd-123';x.el('generations').value='7';x.el('living').checked=true;await x.el('login').onclick();let p=JSON.parse(x.storage.get('nta-ponte-oauth-v1'));check(p.requestedId==='ABCD-123'&&p.requestedGenerations===7&&p.includeLiving===true,'preserves ID and options over redirect');
 const url=new URL(x.navigation);check(url.host==='identbeta.familysearch.org'&&url.searchParams.get('code_challenge_method')==='S256'&&url.searchParams.get('state')===p.nonce&&!url.searchParams.has('person'),'official login PKCE and state; ID not sent in authorization URL');
 const y=create({query:'?code=fixture-code&state='+encodeURIComponent(p.nonce),pending:p});await new Promise(r=>setTimeout(r,35));check(y.calls.length===2&&y.calls[0].u.endsWith('/token')&&y.calls[1].u.includes('/ancestry?'),'exchange token then ancestry query instead of replacing chosen ID');
 const req=new URL(y.calls[1].u);check(req.searchParams.get('person')==='ABCD-123'&&req.searchParams.get('generations')==='7','selected ID and generation reached API');
 check(y.el('pid').value==='ABCD-123'&&!y.el('download').disabled&&!y.storage.has('nta-ponte-oauth-v1'),'result ready and pending state removed');
 const z=create({query:'?code=fixture-code&state=bad',pending:p});await new Promise(r=>setTimeout(r,10));check(!z.calls.length&&z.el('connection').textContent.includes('inválido'),'wrong state rejected without API calls');
 const q=create();q.el('pid').value='bad format';await q.el('login').onclick();check(!q.navigation&&!q.storage.size,'invalid ID prevents auth initiation');
 const v=create();await v.el('demo').onclick();check(!v.el('download').disabled&&v.calls.length===0&&v.el('result-message').textContent.includes('fictício'),'offline demonstration still works');
 console.log('TOTAL',n)
})().catch(e=>{console.error(e);process.exit(1)})

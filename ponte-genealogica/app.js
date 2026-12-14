"use strict";
(()=>{
const $=id=>document.getElementById(id), config=window.PONTE_CONFIG||{}, envs={production:{api:"https://api.familysearch.org",ident:"https://ident.familysearch.org"},beta:{api:"https://apibeta.familysearch.org",ident:"https://identbeta.familysearch.org"}};
let clientId=String(config.clientId||""),environment=envs[config.environment]?config.environment:"production",token="",result=null,controller=null, demo=false;
const redirect=new URL("./",location.href);redirect.search="";redirect.hash="";
const storageKey="nta-ponte-oauth-v1";
const validId=id=>/^[A-Z0-9]{1,16}-[A-Z0-9]{1,16}$/.test(id);
const readId=()=>$("pid").value.trim().toUpperCase();
const readGen=()=>Math.max(1,Math.min(8,Number($("generations").value)||4));
const text=(id,v)=>{$(id).textContent=v;};
const setTheme=t=>{document.documentElement.dataset.theme=t;const light=t==="light";$("theme").textContent=light?"☾ Modo escuro":"☀ Modo claro";$("theme").setAttribute("aria-pressed",String(!light));$("theme").setAttribute("aria-label",light?"Ativar modo escuro":"Ativar modo claro");document.querySelector('meta[name="theme-color"]').content=light?"#fffaf8":"#0b1019";};
const chooseTheme=NTATheme.bind(setTheme);$("theme").onclick=()=>chooseTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
function state(){
 $("login").disabled=!clientId||!!token||!!controller;
 $("login").textContent=(!demo&&validId(readId()))?"Entrar e preparar GEDCOM ↗":"Entrar com FamilySearch ↗";
 $("logout").hidden=!token;
 $("mine").disabled=!token||!!controller;
 $("fetch").disabled=(!token&&!demo)||!!controller;
 $("cancel").hidden=!controller;
 $("download").disabled=!result;
 $("clear").disabled=!result;
 $("demo").disabled=!!controller||!!token;
 $("apply").disabled=!!token||!!controller;
 $("generations").disabled=!!controller;
 $("living").disabled=!!controller;
 $("pid").disabled=!!controller||demo;
}
function ready(){text("connection",token?"Conectado ao FamilySearch · "+(environment==="beta"?"ambiente Beta":"produção"):demo?"Demonstração fictícia ativa — nenhum dado do FamilySearch foi consultado.":clientId?"Integração configurada nesta sessão. Entre com sua conta para continuar.":"Integração oficial aguardando App Key e aprovação do FamilySearch. Use o método assistido acima ou experimente a demonstração fictícia.");state();}
function clear(){result=null;$("preview").replaceChildren();$("preview").hidden=true;$("metrics").hidden=true;text("result-message","Nenhum arquivo preparado.");state();}
function stop(){if(controller)controller.abort();}
function wipe(){stop();controller=null;token="";demo=false;$("pid").value="";clear();try{sessionStorage.removeItem(storageKey)}catch{}ready();}
function b64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function random(){return b64(crypto.getRandomValues(new Uint8Array(32)));}
async function login(){
 try{
  if(!clientId)throw Error("A integração precisa de uma App Key autorizada.");
  const requestedId=demo?"":readId(),requestedGenerations=readGen(),includeLiving=!demo&&$("living").checked;
  if(requestedId&&!validId(requestedId))throw Error("Informe um ID válido no painel de recorte, ou deixe em branco para identificar sua própria pessoa.");
  clear();demo=false;$("pid").value=requestedId;$("living").checked=includeLiving;
  const verifier=random(),nonce=random(),hash=b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))));
  sessionStorage.setItem(storageKey,JSON.stringify({verifier,nonce,clientId,environment,created:Date.now(),requestedId,requestedGenerations,includeLiving}));
  const url=new URL(envs[environment].ident+"/cis-web/oauth2/v3/authorization");
  url.search=new URLSearchParams({client_id:clientId,redirect_uri:redirect.href,response_type:"code",state:nonce,code_challenge:hash,code_challenge_method:"S256"});
  location.assign(url.href);
 }catch(e){text("connection",e.message);}
}
async function api(path,signal,method="GET",access=token,env=environment){
 const url=envs[env].api+path, headers={Accept:"application/x-fs-v1+json",Authorization:"Bearer "+access};
 if(path==="/platform/tree/current-person")headers["X-Expect-Override"]="200-ok";
 for(let attempt=0;attempt<3;attempt++){
  const res=await fetch(url,{headers,method,signal,cache:"no-store",credentials:"omit"});
  if(res.status===429&&attempt<2){const seconds=Math.min(15,Math.max(2,Number(res.headers.get("Retry-After"))||2**(attempt+1)));text("progress","Limite temporário do FamilySearch. Aguardando "+seconds+" s…");await new Promise((resolve,reject)=>{const timer=setTimeout(resolve,seconds*1000);signal?.addEventListener("abort",()=>{clearTimeout(timer);reject(new DOMException("Cancelado","AbortError"))},{once:true});});continue;}
  if(!res.ok){if(res.status===401){wipe();throw Error("Sessão expirada. Conecte-se novamente.");}if(res.status===403)throw Error("A conta ou App Key não tem acesso a esse recurso.");if(res.status===404||res.status===410)throw Error("Pessoa não encontrada, removida ou indisponível.");if(res.status===429)throw Error("Limite temporário de consultas. Tente novamente mais tarde.");throw Error("FamilySearch retornou HTTP "+res.status+".");}
  if(res.status===204)return {};
  return res.json();
 }
}
async function myId(){
 if(!token)return;controller=new AbortController();const c=controller;state();text("progress","Identificando sua pessoa…");
 try{const data=await api("/platform/tree/current-person",c.signal);if(c.signal.aborted)return;const p=data.persons?.[0];if(!p?.id)throw Error("ID não localizado automaticamente. Informe seu ID de pessoa manualmente.");$("pid").value=p.id;text("progress","Seu ID foi identificado.");}catch(e){if(c.signal.aborted)return;text("progress","Não foi possível identificar automaticamente. Informe seu ID manualmente. "+e.message);}finally{if(controller===c)controller=null;state();}
}
async function callback(){
 const q=new URLSearchParams(location.search);if(!q.has("code")&&!q.has("error"))return;
 $("direct-layout").hidden=false;$("toggle-direct").setAttribute("aria-expanded","true");$("toggle-direct").textContent="Ocultar modo direto";
 history.replaceState({},document.title,redirect.pathname);
 let pending;try{pending=JSON.parse(sessionStorage.getItem(storageKey)||"null");sessionStorage.removeItem(storageKey);}catch{}
 if(q.has("error")){text("connection","A autorização não foi concluída. Você pode tentar novamente.");return;}
 if(!pending||q.get("state")!==pending.nonce||Date.now()-pending.created>600000||!envs[pending.environment]){text("connection","Retorno OAuth inválido ou expirado. Inicie um novo login.");return;}
 clientId=pending.clientId;environment=pending.environment;$("key").value=clientId;$("env").value=environment;
 controller=new AbortController();const c=controller;state();text("connection","Concluindo autorização oficial…");
 try{
  const res=await fetch(envs[environment].ident+"/cis-web/oauth2/v3/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json"},body:new URLSearchParams({grant_type:"authorization_code",client_id:clientId,code:q.get("code"),redirect_uri:redirect.href,code_verifier:pending.verifier}),credentials:"omit",cache:"no-store",signal:c.signal});
  if(!res.ok)throw Error("Autorização não concluída (HTTP "+res.status+"). Verifique a App Key e o callback cadastrados.");
  const data=await res.json();if(!data.access_token)throw Error("FamilySearch não retornou uma sessão válida.");token=data.access_token;
  if(c.signal.aborted){token="";return;}
  controller=null;
  const requestedId=String(pending.requestedId||"").trim().toUpperCase();
  $("generations").value=String(Math.max(1,Math.min(8,Number(pending.requestedGenerations)||4)));
  $("living").checked=pending.includeLiving===true;
  ready();
  if(validId(requestedId)){$("pid").value=requestedId;state();await prepare();}
  else{await myId();}
 }catch(e){if(!c.signal.aborted)text("connection",e.message+" Se persistir, confirme a autorização e a configuração CORS com o FamilySearch.");}finally{if(controller===c)controller=null;state();}
}
function show(r){
 result=r;text("persons",r.persons);text("families",r.families);text("private",r.hidden);$("metrics").hidden=false;
 $("preview").replaceChildren();for(const p of r.preview.slice(0,40)){const row=document.createElement("div");row.textContent=p.name+(p.id?" · "+p.id:"");$("preview").append(row);}
 if(r.preview.length>40){const row=document.createElement("div");row.textContent="…"+(r.preview.length-40)+" outras pessoas no arquivo."; $("preview").append(row);}
 $("preview").hidden=false;text("result-message",(demo?"Exemplo fictício":"Recorte do FamilySearch")+" pronto para baixar. "+(r.warnings.length?r.warnings.length+" vínculos ambíguos ignorados. ":"")+"Nenhum dado foi publicado.");state();
}
async function prepare(){
 if(!token&&!demo)return;
 clear();const id=$("pid").value.trim().toUpperCase(),gen=Number($("generations").value),includeLiving=$("living").checked;
 if(!demo&&!validId(id)){text("progress","Informe o ID da pessoa, como XXXX-XXX.");return;}
 if(demo){show(PonteGEDCOM.parse(PonteGEDCOM.example(gen),{demo:true,includeLiving}));text("progress","Demonstração preparada.");return;}
 controller=new AbortController();const c=controller;state();text("progress","Consultando a ascendência no FamilySearch…");
 try{
  const query=new URLSearchParams({person:id,generations:String(gen),personDetails:""});
  const data=await api("/platform/tree/ancestry?"+query,c.signal);
  if(c.signal.aborted)return;
  show(PonteGEDCOM.parse(data,{rootId:id,includeLiving}));text("progress","Consulta concluída.");
 }catch(e){if(c.signal.aborted){text("progress","Consulta cancelada.");}else{text("progress","Não foi possível preparar o GEDCOM. "+e.message+(e instanceof TypeError?" Verifique a conexão ou a configuração CORS da aplicação.":""));}}
 finally{if(controller===c)controller=null;state();}
}
$("key").value=clientId;$("env").value=environment;text("callback",redirect.href);
$("apply").onclick=()=>{const key=$("key").value.trim();if(!/^[A-Za-z0-9_-]{5,100}$/.test(key)){text("connection","Informe somente o Client ID público autorizado.");return;}clientId=key;environment=$("env").value;if(demo){$("living").checked=false;$("pid").value="";}demo=false;clear();ready();$("setup").open=false;};
$("login").onclick=login;$("logout").onclick=()=>{const old=token,env=environment;wipe();if(old)fetch(envs[env].api+"/platform/logout",{method:"POST",headers:{Authorization:"Bearer "+old},credentials:"omit",cache:"no-store"}).catch(()=>{});text("connection","Sessão local encerrada e dados removidos.");};
function startDemo(){demo=true;$("pid").value="D1";$("living").checked=true;ready();prepare();}
$("mine").onclick=myId;$("demo").onclick=()=>{startDemo();};
$("fetch").onclick=prepare;$("cancel").onclick=stop;$("clear").onclick=clear;
$("download").onclick=()=>{if(!result)return;const url=URL.createObjectURL(new Blob([result.gedcom],{type:"application/x-gedcom;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=demo?"nta-ponte-exemplo-ficticio.ged":"nta-ascendencia-"+$("pid").value.trim().replace(/[^A-Z0-9-]/gi,"")+"-"+new Date().toISOString().slice(0,10)+".ged";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
for(const id of ["living","generations","pid"])$(id).addEventListener("change",()=>{if(result)clear();state();});
$("pid").addEventListener("input",state);
window.addEventListener("pagehide",()=>{if(token||result){stop();token="";result=null;demo=false;$("preview").replaceChildren();$("pid").value="";}});window.addEventListener("pageshow",e=>{if(e.persisted){wipe();}});
try{const p=JSON.parse(sessionStorage.getItem(storageKey)||"null");if(p&&Date.now()-p.created>600000)sessionStorage.removeItem(storageKey);}catch{}
ready();if(new URLSearchParams(location.search).has("code")||new URLSearchParams(location.search).has("error"))callback();else if(clientId){$("direct-layout").hidden=false;$("toggle-direct").setAttribute("aria-expanded","true");$("toggle-direct").textContent="Ocultar modo direto";}
})();

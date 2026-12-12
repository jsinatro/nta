'use strict';
const AtlasPublisher=(()=>{
let token='', ready=false, opening=false, pendingSnapshot=null;
const local=location.origin==='http://127.0.0.1:8769';
const W=()=>AtlasWorkspace;
const el=(...args)=>W().el(...args);
function button(label,fn,primary=false){const b=el('button',label,'tool-btn'+(primary?' edit-primary':''));b.type='button';b.onclick=fn;return b}
async function api(path,body){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Atlas-Token':token},body:JSON.stringify(body),cache:'no-store'});
 const data=await r.json();if(!r.ok)throw Error(data.error||'Falha no serviço local.');return data;
}
function active(){const a=W().getActive();if(!a||a.demo||!a.bytes)throw Error('Abra ou importe o GEDCOM mestre do Endogamia (não o exemplo).');return a}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('nta-atlas-publicador-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function read(key){const d=await db();try{return await new Promise((resolve,reject)=>{const r=d.transaction('drafts').objectStore('drafts').get(key);r.onsuccess=()=>resolve(r.result||{key,bios:[],photos:[]});r.onerror=()=>reject(r.error)})}finally{d.close()}}
async function change(key,fn){const d=await db();try{await new Promise((resolve,reject)=>{const t=d.transaction('drafts','readwrite'),s=t.objectStore('drafts'),r=s.get(key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Rascunho não salvo.'));r.onsuccess=()=>{const v=r.result||{key,bios:[],photos:[]};fn(v);s.put(v)}})}finally{d.close()}}
function ident(a,id){const f=AtlasEdit.fields(decodeAtlasGedcom(a.bytes),id).familySearchId; if(!/^[A-Z0-9]+-[A-Z0-9]+$/.test(f))throw Error('Esta pessoa não tem ID FamilySearch válido. Abra Editar e preencha o ID, se conhecido.');return f==='KZJS-B46'?'0':f}
function notice(message){W().dialog('Atlas Publicador',(box,error)=>{box.append(el('p',message,'edit-muted'),error)})}
async function person(id,kind){
 try{
 const a=active(), key=a.id, publicId=ident(a,id), draft=await read(key), name=people[id]?.name||id;
 if(kind==='bio'){
 const current=draft.bios.find(x=>x.id===publicId);const existing=current?current.text:(await api('person',{id:publicId})).biography;
 W().dialog('Biografia para o portal',(box,error,d)=>{
 box.append(el('p',name+' · '+publicId+' · rascunho local até a publicação.','edit-muted'));
 const form=el('form'), field=W().field(form,'Biografia (Markdown)','text',existing,'textarea');field.maxLength=50000;field.rows=12;field.required=true;
 W().submit(form,box,error,d,async()=>{if(!field.value.trim())throw Error('Informe a biografia.');await change(key,v=>{v.bios=v.bios.filter(x=>x.id!==publicId);v.bios.push({id:publicId,text:field.value,base:current?current.base:existing,uid:crypto.randomUUID(),name})})},'Salvar rascunho');
 });
 }else{
 W().dialog('Fotografia para o portal',(box,error,d)=>{
 box.append(el('p',name+' · '+publicId+' · use somente foto autorizada para publicação, sem pessoas protegidas.','edit-muted'));
 const form=el('form'),file=W().field(form,'Fotografia (JPG, PNG ou WebP)','photo','','file');file.accept='image/jpeg,image/png,image/webp';file.required=true;
 const caption=W().field(form,'Legenda / contexto','caption'),credit=W().field(form,'Crédito / procedência','credit'),portrait=W().field(form,'Usar como retrato individual','portrait',true,'checkbox');
 W().submit(form,box,error,d,async()=>{const f=file.files[0];if(!f||f.size>10*1024*1024)throw Error('Escolha uma fotografia de até 10 MB.');const data=AtlasAdvanced.encode64(await f.arrayBuffer());await change(key,v=>v.photos.push({id:publicId,data,caption:caption.value,credit:credit.value,portrait:portrait.checked,uid:crypto.randomUUID(),name,filename:f.name,mime:f.type}))},'Salvar rascunho');
 });
 }
 }catch(e){notice(e.message)}
}
function decorate(id){if(!ready)return;const area=P.querySelector('.person-header .edit-actions');if(!area||area.querySelector('.atlas-publisher-actions'))return;
 const div=el('div',undefined,'atlas-publisher-actions');div.append(button('Biografia do portal',()=>person(id,'bio')),button('Foto do portal',()=>person(id,'photo')));area.append(div)
}
async function publishing(){
 if(opening)return;opening=true;
 try{
 const a=active(),key=a.id;let drafts=await read(key);
 W().dialog('Publicar no Endogamia Barbalhense',(box,error,d)=>{
 const content=el('div'),output=el('div'),actions=el('div',undefined,'edit-actions');error.style.whiteSpace='pre-wrap';
 box.append(el('p','Acervo: '+a.name+' · o GEDCOM mestre nunca será enviado ao GitHub.','edit-muted'),content,output,actions,error);
 const tree=el('input');tree.type='checkbox';tree.checked=!drafts.bios.length&&!drafts.photos.length;
 const l=el('label','Atualizar a árvore pública usando o GEDCOM atual','edit-field');l.prepend(tree);content.append(l);
 const list=el('div');content.append(list);
 function render(){
 list.replaceChildren(el('p','Rascunhos: '+drafts.bios.length+' biografia(s) · '+drafts.photos.length+' foto(s).'));
 for(const [type,items] of [['bios',drafts.bios],['photos',drafts.photos]])for(const item of items){
 const row=el('div',undefined,'edit-actions');row.append(el('span',(type==='bios'?'Biografia: ':'Foto: ')+item.name+(item.filename?' — '+item.filename:'')));
 row.append(button('Remover rascunho',async()=>{if(!confirm('Descartar apenas este rascunho local?'))return;try{await change(key,v=>{v[type]=v[type].filter(x=>x.uid!==item.uid)});drafts=await read(key);render();output.replaceChildren()}catch(e){error.textContent=e.message}}));list.append(row)
 }}
 render();
 let busy=false;
 function setBusy(on){busy=on;for(const b of box.querySelectorAll('button,input'))b.disabled=on;d.addEventListener('cancel',preventCancel)}
 function preventCancel(e){if(busy)e.preventDefault()}
 async function finish(r,snapshot){
 output.replaceChildren(el('p',r.message));
 if(r.pending){pendingSnapshot={key,snapshot};output.append(button('Repetir envio',async()=>{if(busy)return;setBusy(true);try{await finish(await api('retry',{}),snapshot)}catch(e){error.textContent=e.message}finally{setBusy(false)}}));return}
 if(r.published){pendingSnapshot=null;const uids=new Set([...snapshot.bios,...snapshot.photos].map(x=>x.uid));await change(key,v=>{v.bios=v.bios.filter(x=>!uids.has(x.uid));v.photos=v.photos.filter(x=>!uids.has(x.uid))});drafts=await read(key);render();output.append(el('p','Commit: '+r.commit.slice(0,12)));const link=el('a','Abrir portal');link.href='https://www.endogamiabarbalhense.com.br/';link.target='_blank';link.rel='noopener noreferrer';output.append(link)}
 }
 actions.append(button('Gerar prévia',async()=>{
 if(busy)return;if(pendingSnapshot){error.textContent='Repita o envio pendente primeiro.';return}setBusy(true);error.textContent='';output.replaceChildren(el('p','Validando acervo e sincronizando a cópia local…'));
 try{
 const current=active();if(current.id!==key)throw Error('O acervo mudou. Reabra a publicação.');
 const snapshot=await read(key), revision=current.revision;const result=await api('preview',{gedcom:AtlasAdvanced.encode64(current.bytes),updateTree:tree.checked,bios:snapshot.bios,photos:snapshot.photos});
 output.replaceChildren();if(result.unchanged){output.append(el('p',result.message));return}
 const s=result.summary;output.append(el('h3','Revisão antes do envio'),el('p',result.tree?'Árvore: '+s.old+' → '+s.new+' pessoas públicas; '+s.added+' novas, '+s.modified+' alteradas, '+s.removed+' removidas. Famílias: '+s.families_old+' → '+s.families_new+'.':'A árvore pública não será alterada.'));
 for(const item of result.items)output.append(el('p',item));
 for(const item of snapshot.bios){const details=el('details'),summary=el('summary','Revisar texto: '+item.name),pre=el('pre',item.text);pre.style.whiteSpace='pre-wrap';details.append(summary,pre);output.append(details)}
 for(const item of snapshot.photos){const details=el('details'),summary=el('summary','Revisar foto: '+item.name),img=el('img');img.src='data:'+( ['image/jpeg','image/png','image/webp'].includes(item.mime)?item.mime:'image/jpeg')+';base64,'+item.data;img.alt='Foto a publicar';img.style.maxWidth='100%';img.style.maxHeight='240px';details.append(summary,img,el('p',item.caption),el('p',item.credit));output.append(details)}

 output.append(el('p','Arquivos autorizados: '+result.files.join(', '),'edit-muted'));
 const confirmBtn=button('Confirmar e publicar',async()=>{if(busy)return;error.textContent='';try{
 const now=active(),fresh=await read(key);
 if(now.id!==key||now.revision!==revision||JSON.stringify(fresh)!==JSON.stringify(snapshot))throw Error('O acervo ou os rascunhos mudaram. Gere outra prévia.');
 if(!confirm('Confirma publicar estes dados e imagens na internet?'))return;
 setBusy(true);await finish(await api('publish',{plan:result.plan}),snapshot);
 }catch(e){error.textContent=e.message}finally{setBusy(false)}},true);output.append(confirmBtn);
 }catch(e){output.replaceChildren();error.textContent=e.message}finally{setBusy(false)}
 },true));
 tree.onchange=()=>output.replaceChildren();
 if(pendingSnapshot?.key===key){const snapshot=pendingSnapshot.snapshot;output.append(el('p','Há envio pendente nesta sessão.'),button('Repetir envio',async()=>{if(busy)return;setBusy(true);try{await finish(await api('retry',{}),snapshot)}catch(e){error.textContent=e.message}finally{setBusy(false)}}));}

 });
 }catch(e){notice(e.message)}finally{opening=false}
}
async function init(){
 if(!local)return;
 const b=document.getElementById('atlas-publish');if(!b)return;
 try{const response=await fetch('/api/session',{cache:'no-store'});if(!response.ok)return;token=(await response.json()).token;if(!token)return;ready=true;b.hidden=false;b.onclick=publishing;if(typeof selected!=='undefined'&&selected)decorate(selected)}catch{}
}
return {init,decorate};
})();

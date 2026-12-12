'use strict';
(()=>{
const C=Crivo,$=id=>document.getElementById(id),E=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const descriptions={'Pessoas':'Identidades, nomes, variantes e evidências de homonímia.','Parentescos':'Filiações, referências, ciclos e múltiplos caminhos de ascendência.','Famílias':'Uniões, registros repetidos e parentesco entre parceiros.','Eventos':'Datas, cronologia e natureza dos eventos.','Lugares':'Hierarquia, grafias e coordenadas — sem adivinhar localidades.','Fontes':'Fontes semelhantes, citações e menções individuais.'};
let doc=null,original='',filename='',analysis=null,queue=[],decisions={},history=[],redo=[],module='Pessoas',page=0,dbPromise=null,saveTimer=null,active=null,preview=null,visible=[];
const status=s=>{$('status').textContent=s};
function theme(v){document.documentElement.dataset.theme=v;try{localStorage.setItem('nta-theme-v1',v)}catch{}}
try{theme(localStorage.getItem('nta-theme-v1')==='dark'?'dark':'light')}catch{theme('light')}
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='light'?'dark':'light');
function download(name,data,type='text/plain;charset=utf-8'){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function db(){if(dbPromise)return dbPromise;dbPromise=new Promise((res,rej)=>{let req=indexedDB.open('crivo-local-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('sessions');req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error)});return dbPromise;}
function session(){return {format:'crivo-session-v1',filename,original,current:C.serialize(doc),queue,decisions,history,redo,module,page,size:$('page-size').value,filter:$('filter').value,query:$('query').value}}
async function persist(){if(!doc)return;try{const d=await db(),value=session();await new Promise((res,rej)=>{const t=d.transaction('sessions','readwrite');t.objectStore('sessions').put(value,'active');t.oncomplete=res;t.onerror=()=>rej(t.error)});}catch(e){status('Armazenamento local indisponível. Use Salvar sessão JSON para continuar depois. '+e.message);}}
function schedule(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,350)}
function updateQueue(){analysis=C.audit(doc);const known=new Map(queue.map(c=>[c.key,c]));for(const c of analysis.cases)known.set(c.key,c);const live=new Set(analysis.cases.map(c=>c.key));queue=[...known.values()].filter(c=>live.has(c.key)||decisions[c.key]);}
function reset(text,name){doc=C.parse(text);original=text;filename=name;queue=[];decisions={};history=[];redo=[];module='Pessoas';page=0;updateQueue();$('filter').value='pending';$('query').value='';render();schedule();status('Importação concluída. Original preservado na sessão; baixe uma cópia de segurança.');}
function stats(cases){let n=cases.length,done=0,later=0,ignored=0;for(const c of cases){const s=decisions[c.key]?.status;if(s==='later')later++;else if(s==='ignored')ignored++;else if(s)done++;}return {n,done,later,ignored,seen:done+later+ignored,pending:n-done-later-ignored,pct:n?Math.round((done+later+ignored)/n*100):100};}
function renderNav(){let html='';for(const m of C.MODS){const s=doc?stats(queue.filter(c=>c.module===m)):null;html+='<div><button data-module="'+E(m)+'" class="'+(m===module?'active':'')+'">'+E(m)+' <small>'+(s?s.pending:'—')+'</small></button><progress max="100" value="'+(s?s.pct:0)+'" aria-label="Progresso '+E(m)+'"></progress></div>'}$('modules').innerHTML=html;for(const b of $('modules').querySelectorAll('button'))b.onclick=()=>{module=b.dataset.module;page=0;render();schedule()};}
function label(id){const r=analysis.model.ix.get(id);return r?(r.tag==='INDI'?C.label(r)+' ('+id+')':id+' '+r.tag):id}
function list(a){return a.length?a.map(label).join(' · '):'Não informado'}
function person(id){const m=analysis.model,r=m.ix.get(id);if(!r)return '<article class="person">'+E(id)+' · referência indisponível</article>';
 let h='<article class="person"><small class="muted">'+E(r.tag+' '+id)+'</small><h3>'+E(r.tag==='INDI'?C.label(r):r.tag==='SOUR'?C.val(r,'TITL')||C.val(r,'AUTH')||id:id)+'</h3>';
 if(r.tag==='INDI'){const z=m.links.get(id);h+='<dl><dt>FamilySearch</dt><dd>'+E(C.fs(r).join(' · ')||'Não informado')+'</dd><dt>Sexo</dt><dd>'+E(C.val(r,'SEX')||'Não informado')+'</dd><dt>Variantes</dt><dd>'+E(C.names(r).join(' · '))+'</dd><dt>Pais</dt><dd>'+E(list([...z.parents]))+'</dd><dt>Cônjuges</dt><dd>'+E(list([...z.spouses]))+'</dd><dt>Filhos</dt><dd>'+E(list([...z.children]))+'</dd><dt>Filiação</dt><dd>'+E(z.origins.map(x=>x.fid+' '+(x.pedi||'não especificada')+' '+x.stat).join(' · ')||'—')+'</dd></dl>';}
 if(r.tag==='FAM')h+='<dl><dt>Parceiros</dt><dd>'+E(list([...C.refs(r,'HUSB'),...C.refs(r,'WIFE')]))+'</dd><dt>Filhos</dt><dd>'+E(list(C.refs(r,'CHIL')))+'</dd></dl>';
 const ev=C.events(r);if(ev.length)h+='<details open><summary>Eventos ('+ev.length+')</summary><ul>'+ev.map(x=>'<li>'+E(x.tag+' · '+(x.date||'Sem data')+' · '+(x.place||'Sem local'))+'</li>').join('')+'</ul></details>';
 const src=C.sourceInfo(m,r);if(src.length)h+='<details><summary>Fontes ('+src.length+')</summary>'+src.map(x=>'<p class="small">'+E(x.id+' · '+x.title+' · '+x.page+(x.quality?' · QUAY '+x.quality:'')+(x.text?' · '+x.text:''))+'</p>').join('')+'</details>';
 if(r.tag==='INDI')h+='<details><summary>Onde pesquisar?</summary><ul>'+C.research(m,id).map(x=>'<li>'+E(x)+'</li>').join('')+'</ul></details>';
 h+='<details><summary>GEDCOM integral do registro</summary><pre>'+E(C.render(r).join('\n'))+'</pre></details></article>';return h;
}
function evidence(c){const ev=c.evidence;if(!ev&&!c.paths)return '';let h='';if(ev?.plus||ev?.minus)h+='<div class="evidence"><div><b class="positive">A favor</b><ul>'+((ev.plus||[]).map(x=>'<li>'+E(x)+'</li>').join('')||'<li>Sem evidência suficiente</li>')+'</ul></div><div><b class="negative">Contra / cautelas</b><ul>'+((ev.minus||[]).map(x=>'<li>'+E(x)+'</li>').join('')||'<li>Nenhuma contradição detectada nesta comparação</li>')+'</ul></div></div><p><b>Indício '+E(ev.confidence)+'</b> · escore heurístico '+E(ev.score)+' (não é probabilidade). '+E(ev.recommendation)+'</p>';
 const paths=ev?.ancestry||c.paths;if(paths?.length)h+='<details><summary>Ascendência compartilhada / caminhos ('+paths.length+')</summary>'+paths.map(p=>'<p class="small"><b>'+E(label(p.id))+'</b> '+(p.degree?' · '+p.degree+' passos pelos caminhos exibidos':'')+'<br>'+E((p.pathA||p.paths?.[0]||[]).map(label).join(' → '))+'<br>'+E((p.pathB||p.paths?.[1]||[]).map(label).join(' → '))+'</p>').join('')+'<p class="small muted">Busca limitada a 6–8 gerações e 4.096 caminhos; não prova identidade.</p></details>';
 return h;}
function render(){renderNav();$('welcome').hidden=!!doc;$('work').hidden=!doc;for(const id of ['save','original','report','export','undo','redo','rescan'])$(id).disabled=!doc;if(!doc)return;
 const s=stats(queue);$('file-label').textContent=filename+' · GEDCOM '+doc.version+' · '+analysis.model.people.size.toLocaleString('pt-BR')+' pessoas · '+analysis.model.families.size.toLocaleString('pt-BR')+' famílias · '+analysis.errors.length+' alertas estruturais';
 $('module-title').textContent=module;$('module-desc').textContent=descriptions[module];$('overall').value=s.pct;$('overall-percent').textContent=s.pct+'%';
 $('metrics').innerHTML=[[s.seen,'Analisados'],[s.done,'Resolvidos'],[s.ignored,'Ignorados'],[s.pending+s.later,'Pendentes (incl. adiados)']].map(([v,k])=>'<div class="metric"><b>'+v.toLocaleString('pt-BR')+'</b><span>'+k+'</span></div>').join('');
 const filter=$('filter').value,q=$('query').value.trim().toLowerCase(),size=+$('page-size').value;
 const arr=queue.filter(c=>c.module===module&&(filter==='all'||filter==='pending'&&!decisions[c.key]||filter==='later'&&decisions[c.key]?.status==='later'||filter==='done'&&['done','ignored'].includes(decisions[c.key]?.status))&&(!q||[c.kind,c.description,...c.ids.map(label)].join(' ').toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(arr.length/size));page=Math.min(Math.max(page,0),pages-1);visible=arr.slice(page*size,(page+1)*size);$('page-label').textContent='Bloco '+(page+1)+' de '+pages+' · '+arr.length+' casos';$('prev').disabled=page===0;$('next').disabled=page>=pages-1;$('undo').disabled=!history.length;$('redo').disabled=!redo.length;
 $('cases').innerHTML=visible.map((c,i)=>'<article class="case"><div class="case-head"><div><div class="section-title">CASO '+(page*size+i+1)+' · '+E(c.module)+'</div><h2>'+E(c.kind)+'</h2></div><span class="pill">'+E(decisions[c.key]?.status==='later'?'Investigar':decisions[c.key]?'Revisado':c.severity||'A conferir')+'</span></div><p>'+E(c.description)+'</p>'+(c.proposal?'<p><b>Sugestão: </b>'+E(c.proposal)+'</p>':'')+'<div class="compare">'+c.ids.map(person).join('')+'</div>'+evidence(c)+(decisions[c.key]?'<p class="decision">Decisão: '+E(decisions[c.key].action+' · '+decisions[c.key].reason)+'</p>':'')+'<div class="case-footer"><button class="primary" data-review="'+i+'">Registrar decisão</button>'+(c.ids.filter(x=>analysis.model.people.has(x)).length>=2?'<button data-kin="'+i+'">Calcular parentesco</button>':'')+'</div><div id="kin-'+i+'"></div></article>').join('')||'<div class="case"><h2>Nenhum caso neste filtro</h2><p class="muted">Escolha outro módulo, filtro ou execute uma nova análise.</p></div>';
 for(const b of $('cases').querySelectorAll('[data-review]'))b.onclick=()=>openDecision(visible[+b.dataset.review]);for(const b of $('cases').querySelectorAll('[data-kin]'))b.onclick=()=>{const i=+b.dataset.kin,c=visible[i],ids=c.ids.filter(x=>analysis.model.people.has(x)),k=C.kinship(analysis.model,...ids);$('kin-'+i).textContent=k?'Coancestria φ: '+(k.phi*100).toFixed(3)+'%; F de possível descendente: '+(k.phi*100).toFixed(3)+'%; F individuais: '+(k.fa*100).toFixed(3)+'% / '+(k.fb*100).toFixed(3)+'%. '+k.unknownParentSlots+' posições parentais desconhecidas; '+k.assumedOrigins+' origens presumidas. Fundadores supostos não aparentados; estimativa condicional, não prova genética.':'Cálculo indisponível (ciclo, dados insuficientes ou limite de 1.800 ancestrais).';};
}
function key(r){return r.id||'!'+r.tag}
function diff(a,b){const x=new Map(a.roots.map((r,i)=>[key(r),{r,i}])),y=new Map(b.roots.map((r,i)=>[key(r),{r,i}])),out=[];
 for(const [k,v] of x){const w=y.get(k);if(!w||v.r!==w.r)out.push({k,old:v.r,oldIndex:v.i,next:w?.r||null,nextIndex:w?.i??-1})}for(const [k,v] of y)if(!x.has(k))out.push({k,old:null,oldIndex:-1,next:v.r,nextIndex:v.i});return out;}
function patch(d,changes,forward){const keys=new Set(changes.map(c=>c.k)),roots=d.roots.filter(r=>!keys.has(key(r))),adds=changes.map(c=>({r:forward?c.next:c.old,i:forward?c.nextIndex:c.oldIndex})).filter(x=>x.r).sort((a,b)=>a.i-b.i);for(const x of adds)roots.splice(x.i,0,x.r);return {...d,roots};}
function commit(next,c,action,reason,s){const old=decisions[c.key]||null,decision={status:s,action,reason,at:new Date().toISOString(),ids:c.ids};history.push({changes:diff(doc,next),key:c.key,old,decision,case:c});redo=[];doc=next;decisions[c.key]=decision;updateQueue();render();schedule();status('Decisão registrada. '+(analysis.errors.length?'Existem '+analysis.errors.length+' alertas estruturais a revisar.':'Validação estrutural sem alertas.'))}
$('undo').onclick=()=>{const h=history.pop();if(!h)return;doc=patch(doc,h.changes,false);if(h.old)decisions[h.key]=h.old;else delete decisions[h.key];redo.push(h);updateQueue();render();schedule();status('Operação desfeita.')};$('redo').onclick=()=>{const h=redo.pop();if(!h)return;doc=patch(doc,h.changes,true);decisions[h.key]=h.decision;history.push(h);updateQueue();render();schedule();status('Operação refeita.')};
function openDecision(c){active=c;preview=null;const mergeable=c.merge&&c.ids.length===2&&c.ids.every(x=>analysis.model.ix.has(x));const hasPerson=c.ids.some(x=>analysis.model.people.has(x));$('decision-content').innerHTML='<h2>'+E(c.kind)+'</h2><p>'+E(c.ids.join(' · '))+'</p><label>Decisão<select id="action"><option value="separate">Manter separados / preservar como está</option><option value="later">Investigar posteriormente</option><option value="ignore">Ignorar ocorrência</option><option value="correct">Corrigir campo</option><option value="transfer">Transferir informação para nota</option>'+(mergeable?'<option value="merge">Unificar (simular antes)</option>':'')+(hasPerson?'<option value="link">Vincular a uma família</option>':'')+'<option value="mention">Separar menções / preservar variantes como hipótese</option></select></label><div id="fields"></div><label>Justificativa do genealogista (obrigatória)<textarea id="reason" rows="3" placeholder="Documento, evidência ou motivo da decisão"></textarea></label><div id="simulation"></div><div class="actions"><button id="prepare" class="primary">Visualizar alteração</button><button id="apply" disabled>Confirmar decisão</button></div>';
 const fields=()=>{preview=null;$('apply').disabled=true;$('simulation').textContent='';const a=$('action').value;let h='';
 if(a==='merge')h='<label>Registro principal<select id="principal">'+c.ids.map(x=>'<option value="'+E(x)+'">'+E(label(x))+'</option>').join('')+'</select></label><p class="small muted">O outro registro será incorporado. A simulação bloqueia alterações estruturais perigosas e preserva fontes e IDs anteriores.</p>';
 if(a==='correct'||a==='transfer'){h='<label>Registro<select id="record">'+c.ids.filter(x=>analysis.model.ix.has(x)).map(x=>'<option value="'+E(x)+'">'+E(label(x))+'</option>').join('')+'</select></label><label>Campo<select id="field"></select></label><label id="new-value">Novo valor<input id="value"></label>';}
 if(a==='link')h='<label>Pessoa<select id="person">'+c.ids.filter(x=>analysis.model.people.has(x)).map(x=>'<option>'+E(x)+'</option>').join('')+'</select></label><label>ID da família (ex. @F123@)<input id="family" value="'+E(c.ids.find(x=>analysis.model.families.has(x))||'')+'"></label><label>Papel<select id="role"><option>CHIL</option><option>HUSB</option><option>WIFE</option></select></label><label>Tipo de filiação (para filho)<select id="pedi"><option value="">Não informada</option><option>BIRTH</option><option>ADOPTED</option><option>FOSTER</option><option>SEALING</option></select></label>';
 $('fields').innerHTML=h;if(a==='transfer')$('new-value').hidden=true;if(a==='correct'||a==='transfer'){const fill=()=>{const r=analysis.model.ix.get($('record').value);if(!r)return;const opts=[...C.walk(r)].filter(([n])=>a==='correct'?['DATE','PLAC','NAME','SEX','LATI','LONG'].includes(n.tag):['DATE','PLAC','LATI','LONG'].includes(n.tag)||/^@[^@\s]+@$/.test(n.value)&&!analysis.model.ix.has(n.value)&&n.value!=='@VOID@');$('field').innerHTML=opts.map(([n,path])=>'<option value="'+E(path.join('.'))+'" '+(c.ids[0]===$('record').value&&c.path?.join('.')===path.join('.')?'selected':'')+'>'+E(n.tag+' · '+n.value+' ['+path.join('.')+']')+'</option>').join('');const pick=()=>{const p=$('field').value.split('.').filter(Boolean).map(Number);$('value').value=c.path?.join('.')===p.join('.')&&c.proposal?c.proposal:C.get(r,p)?.value||''};$('field').onchange=pick;pick()};$('record').onchange=fill;fill();}
 };
 $('action').onchange=fields;fields();$('decision-content').addEventListener('input',invalidate,{once:false});$('decision-content').addEventListener('change',invalidate,{once:false});$('prepare').onclick=prepare;$('apply').onclick=apply;$('decision-dialog').showModal();
}
function invalidate(e){if(['apply','prepare'].includes(e.target.id))return;preview=null;if($('apply'))$('apply').disabled=true;}
function prepare(){try{if(analysis.errors.some(e=>e.type==='ID duplicado'))throw Error('IDs duplicados na origem: edição bloqueada para evitar perda de registros; corrija a declaração no arquivo de origem.');const c=active,a=$('action').value,reason=$('reason').value.trim();if(!reason)throw Error('Informe a justificativa.');let next=doc,warnings=[],s=a==='later'?'later':a==='ignore'?'ignored':'done';
 if(a==='merge'){const keep=$('principal').value,remove=c.ids.find(x=>x!==keep),m=C.merge(doc,keep,remove,reason);if(m.blockers.length)throw Error('Fusão bloqueada: '+m.blockers.join(' · '));next=m.next;warnings=m.warnings;}
 else if(a==='correct'){if(!$('field').value)throw Error('Não há campo selecionado.');next=C.correct(doc,$('record').value,$('field').value.split('.').map(Number),$('value').value,reason);}
 else if(a==='transfer'){if(!$('field').value)throw Error('Não há campo selecionado.');next=C.transfer(doc,$('record').value,$('field').value.split('.').map(Number),reason);}
 else if(a==='link')next=C.link(doc,$('person').value,$('family').value.trim(),$('role').value,$('pedi').value,reason);
 else for(const id of c.ids)next=C.recordDecision(next,id,a==='separate'?'Manter separado/preservado':a==='later'?'Investigar posteriormente':a==='ignore'?'Ocorrência ignorada':'Menções/variantes preservadas como hipótese',reason);
 const changes=diff(doc,next);preview={next,c,a,reason,s};$('simulation').innerHTML='<h3>Antes e depois</h3><p>'+changes.length+' registros afetados. '+E(warnings.join(' · '))+'</p>'+changes.map(x=>'<details '+(changes.length<3?'open':'')+'><summary>'+E(x.k)+'</summary><div class="diff"><pre>'+E(x.old?C.render(x.old).join('\n'):'[novo]')+'</pre><pre>'+E(x.next?C.render(x.next).join('\n'):'[incorporado]')+'</pre></div></details>').join('')+(a==='merge'?'<p class="negative">Esta é uma fusão de identidade. Confirme apenas após examinar a documentação.</p>':'');$('apply').disabled=false;
 }catch(e){preview=null;$('apply').disabled=true;$('simulation').textContent=e.message;}}
function apply(){if(!preview)return;const {next,c,a,reason,s}=preview;if(a==='merge'&&!confirm('Autoriza explicitamente esta fusão? A operação fica registrada e pode ser desfeita.'))return;commit(next,c,a,reason,s);preview=null;$('decision-dialog').close();}
$('close-dialog').onclick=()=>$('decision-dialog').close();
$('prev').onclick=()=>{page--;render();schedule()};$('next').onclick=()=>{page++;render();schedule()};for(const id of ['filter','page-size','query'])$(id).oninput=()=>{page=0;render();schedule()};$('rescan').onclick=()=>{updateQueue();render();schedule();status('Reanálise concluída. Decisões anteriores preservadas.')}
$('open').onclick=$('start').onclick=()=>$('file').click();$('load-session').onclick=()=>$('session-file').click();
function replacing(){return !doc||confirm('Abrir outro acervo? Salve a sessão atual primeiro se desejar preservar o progresso.');}
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(!replacing())return;status('Analisando arquivo local…');await new Promise(r=>setTimeout(r,30));const t=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await f.arrayBuffer());reset(t,f.name);}catch(e){status('Importação interrompida: '+e.message+'; use GEDCOM UTF-8.')}finally{$('file').value=''}};
function loadSession(s){if(s.format!=='crivo-session-v1')throw Error('Formato de sessão incompatível.');const d=C.parse(s.current);C.parse(s.original);doc=d;original=s.original;filename=s.filename;queue=Array.isArray(s.queue)?s.queue:[];decisions=s.decisions||{};history=s.history||[];redo=s.redo||[];module=C.MODS.includes(s.module)?s.module:'Pessoas';page=s.page||0;$('page-size').value=s.size||'7';$('filter').value=s.filter||'pending';$('query').value=s.query||'';updateQueue();render();schedule();status('Sessão privada retomada.');}
$('session-file').onchange=async e=>{try{if(e.target.files[0]&&replacing())loadSession(JSON.parse(await e.target.files[0].text()))}catch(e){status(e.message)}finally{$('session-file').value=''}};
$('restore').onclick=async()=>{try{if(!replacing())return;const d=await db(),s=await new Promise((res,rej)=>{const r=d.transaction('sessions').objectStore('sessions').get('active');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});if(!s)throw Error('Nenhuma sessão local salva.');loadSession(s)}catch(e){status(e.message)}};
$('save').onclick=()=>download(filename.replace(/\.ged(com)?$/i,'')+'.crivo.json',JSON.stringify(session()),'application/json');
$('original').onclick=()=>download(filename,original);
$('report').onclick=()=>download('crivo_relatorio.json',JSON.stringify({version:doc.version,review:stats(queue),structural:analysis.errors,cases:queue.map(c=>({...c,decision:decisions[c.key]||null})),history:history.map(h=>({key:h.key,decision:h.decision,changes:h.changes.map(x=>({id:x.k,before:x.old?C.render(x.old).join('\n'):null,after:x.next?C.render(x.next).join('\n'):null}))}))},null,2),'application/json');
$('export').onclick=()=>{const errors=C.validate(doc);if(errors.length){status('Exportação saneada bloqueada: '+errors.length+' alertas estruturais. Consulte Parentescos e corrija primeiro; o original continua disponível.');return;}const content=history.length?C.serialize(doc):original;try{C.parse(content);download(filename.replace(/\.ged(com)?$/i,'')+'_crivo.ged',content);status('GEDCOM exportado após validação. Importável no Atlas; mantenha a cópia original.')}catch(e){status(e.message)}};
// Fictional demo: first cousins (one ancestral couple), homonymous siblings, one duplicate identity pair.
const demo=`0 HEAD
1 SOUR CRIVO
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Bento /Vale/
1 SEX M
1 FAMS @F1@
0 @I2@ INDI
1 NAME Clara /Vale/
1 SEX F
1 FAMS @F1@
0 @I3@ INDI
1 NAME Ulisses /Vale/
1 SEX M
1 FAMC @F1@
1 FAMS @F2@
0 @I4@ INDI
1 NAME Iara /Vale/
1 SEX F
1 FAMC @F1@
1 FAMS @F3@
0 @I5@ INDI
1 NAME Lua /Vale/
1 SEX F
1 BIRT
2 DATE 1900
2 PLAC Vila Fictícia, CE
1 FAMC @F2@
1 FAMS @F4@
0 @I6@ INDI
1 NAME Sol /Horizonte/
1 SEX M
1 BIRT
2 DATE 1901
1 FAMC @F3@
1 FAMS @F4@
0 @I7@ INDI
1 NAME Estela /Horizonte/
1 SEX F
1 FAMC @F4@
0 @I8@ INDI
1 NAME Lua /Vale/
1 SEX F
1 BIRT
2 DATE 1890
1 FAMC @F2@
0 @I9@ INDI
1 NAME Nilo /Nuvem/
1 SEX M
1 BIRT
2 DATE 13/02/1902
1 _FSFTID FICT-000
1 SOUR @S1@
2 PAGE 52
0 @I10@ INDI
1 NAME Nilo /Nuvem/
1 SEX M
1 BIRT
2 DATE 13 FEB 1902
1 _FSFTID FICT-000
1 SOUR @S1@
2 PAGE 52
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 CHIL @I4@
0 @F2@ FAM
1 HUSB @I3@
1 CHIL @I5@
1 CHIL @I8@
0 @F3@ FAM
1 WIFE @I4@
1 CHIL @I6@
0 @F4@ FAM
1 HUSB @I6@
1 WIFE @I5@
1 CHIL @I7@
0 @S1@ SOUR
1 TITL Livro fictício da Vila
0 TRLR
`;
$('example').onclick=$('start-demo').onclick=()=>{if(replacing())reset(demo,'exemplo_ficticio.ged')};renderNav();
})();

/* DOM contract and workflow smoke test — not a visual browser test. */
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),N=require('../engine');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),elements=new Map();
class E{
 constructor(tag='div'){this.tagName=tag;this.children=[];this._text='';this.value='';this.disabled=false;this.dataset={};this.checked=false;this.className='';this.classList={add:x=>this.className+=' '+x};}
 set textContent(s){this._text=String(s);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ');}
 append(...c){for(const x of c){this.children.push(x);x.parent=this;}}
 replaceChildren(...c){this.children=[];this._text='';this.append(...c)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 click(){if(!this.disabled)this.onclick?.()}
}
for(const m of html.matchAll(/<([\w-]+)[^>]*\bid="([^"]+)"/g))elements.set(m[2],new E(m[1]));
const $=id=>{const e=elements.get(id);assert.ok(e,'Missing element: '+id);return e};
const doc={getElementById:$,createElement:t=>new E(t),createTextNode:t=>{const e=new E('#text');e.textContent=t;return e},body:new E('body'),documentElement:{dataset:{theme:'light'}}};
let blob;
const ctx=vm.createContext({console,document:doc,window:{NTATheme:{choose:x=>doc.documentElement.dataset.theme=x}},confirm:()=>true,Blob,URL:{createObjectURL:b=>{blob=b;return 'blob:mock'},revokeObjectURL:()=>{}},setTimeout:()=>0,TextDecoder,Uint8Array,btoa,atob});
vm.runInContext(fs.readFileSync(path.join(root,'../crivo-genealogico/engine.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(root,'engine.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
const all=(node=$('work'))=>[node,...node.children.flatMap(x=>all(x))],find=(fn)=>{const e=all().find(fn);assert.ok(e,'Element missing: '+$('title').textContent+' / '+$('status').textContent);return e},click=t=>find(x=>x.tagName==='button'&&x.textContent===t).click(),next=()=>{$('next').click();assert.ok(!$('status').className.includes('bad'),$('status').textContent)};
(async()=>{
click('Carregar exemplo fictício');next();
find(x=>x.tagName==='button'&&x.textContent.includes('Helena Vale · @I1@')).click();click('Selecionar');find(x=>x.placeholder==='Justificativa documental obrigatória').value='Teste de identidade fictícia';click('Confirmar identidade comum');next();
find(x=>x.placeholder==='Justificativa da decisão').value='Manter homônimos distintos';click('Manter separados');
$('undo').click();assert.ok(all().some(x=>x.textContent==='Manter separados'));$('redo').click();
next();next();next();next();assert.match($('work').textContent,/Consolidado · ascendência/);next();
assert.match($('work').textContent,/Estrutura aprovada/);const check=find(x=>x.tagName==='input'&&x.type==='checkbox');check.checked=true;check.onchange();next();
click('Baixar GEDCOM consolidado');const out=await blob.text();assert.equal(N.validate(N.parse(out)).length,0);assert.match(out,/@I0049@ INDI/);
click('Salvar sessão reversível JSON');const saved=await blob.text();assert.equal(JSON.parse(saved).format,'NEXO_SESSION_1');$('session-file').onchange({target:{files:[{text:async()=>saved}]}});
await new Promise(r=>setImmediate(r));assert.match($('status').textContent,/Sessão retomada/);assert.match($('work').textContent,/Retorne à validação/);
$('theme').click();assert.equal(doc.documentElement.dataset.theme,'dark');
// Explicit local Atlas exchange, using the same synthetic session with a real checksum.
const Bridge=require('../../nta-nexo-transfer');if(!global.crypto)Object.defineProperty(global,'crypto',{value:require('node:crypto').webcrypto});const initial=JSON.parse(saved).state;
let envelope=await Bridge.prepare({id:'demo-atlas',name:initial.master.name,revision:4,bytes:new TextEncoder().encode(initial.master.text).buffer});
let delivered=null;ctx.NTANexoTransfer={...Bridge,read:async()=>envelope,deliver:async x=>{delivered=x;envelope=x;}};
$('reset').click();click('Usar árvore enviada pelo Atlas');for(let i=0;i<30&&!$('status').textContent.includes('Mestre do Atlas recebido');i++)await new Promise(r=>setTimeout(r,10));assert.match($('status').textContent,/Mestre do Atlas recebido/);
const uploads=all().filter(x=>x.tagName==='input'&&x.type==='file');assert.equal(uploads.length,2);
uploads[1].files=[{name:initial.complement.name,arrayBuffer:async()=>new TextEncoder().encode(initial.complement.text).buffer}];uploads[1].onchange();await new Promise(r=>setImmediate(r));next();
find(x=>x.tagName==='button'&&x.textContent.includes('Helena Vale · @I1@')).click();click('Selecionar');find(x=>x.placeholder==='Justificativa documental obrigatória').value='Teste de identidade fictícia';click('Confirmar identidade comum');next();
find(x=>x.placeholder==='Justificativa da decisão').value='Manter homônimos distintos';click('Manter separados');
next();next();next();next();next();const confirmCheck=find(x=>x.tagName==='input'&&x.type==='checkbox');confirmCheck.checked=true;confirmCheck.onchange();next();
click('Entregar resultado ao Atlas');
for(let i=0;i<30&&!delivered;i++)await new Promise(r=>setTimeout(r,10));
assert(delivered,$('status').textContent);assert.equal(delivered.status,'ready');assert.equal(delivered.treeId,'demo-atlas');assert.match($('status').textContent,/Resultado entregue/);
console.log('PASS: recebimento local do mestre Atlas, nove etapas e entrega do resultado validado.');
console.log('PASS: importação fictícia, conexão, decisão, desfazer/refazer, nove etapas, GEDCOM exportado, sessão restaurada, tema.');
})().catch(e=>{console.error(e);process.exitCode=1});

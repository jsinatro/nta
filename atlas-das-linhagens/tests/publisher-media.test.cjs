'use strict';
/* Synthetic DOM and IndexedDB, no real portal or genealogy. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const all=n=>[n,...n.children.flatMap(all)];
class Element{
 constructor(tag,text='',cls=''){this.tag=tag;this.textContent=text||'';this.className=cls||'';this.children=[];this.dataset={};this.attrs={};this.style={};this.parent=null;this.hidden=false;this.classList={add:c=>{this.className+=" "+c},toggle:(c,on)=>{const parts=this.className.split(' ').filter(x=>x&&x!==c);if(on)parts.push(c);this.className=parts.join(' ')}}}
 get isConnected(){return this.tag==='root'||!!this.parent?.isConnected}
 append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n)}}
 prepend(n){n.remove();n.parent=this;this.children.unshift(n)}
 after(n){n.remove();n.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this)+1,0,n)}
 insertAdjacentElement(_,n){this.after(n)}
 insertBefore(n,ref){n.remove();n.parent=this;this.children.splice(this.children.indexOf(ref),0,n)}
 replaceWith(n){n.remove();n.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this),1,n);this.parent=null}
 replaceChildren(...nodes){for(const n of [...this.children])n.remove();this.append(...nodes)}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}}
 setAttribute(k,v){this.attrs[k]=v}
 querySelectorAll(s){if(s.includes(' ')){const [a,b]=s.split(' ');return this.querySelectorAll(a).flatMap(n=>n.querySelectorAll(b))}return all(this).slice(1).filter(n=>{if(s[0]==='.')return n.className.split(' ').includes(s.slice(1));const m=s.match(/^\[data-([\w-]+)(?:=([\w-]+))?\]$/);if(m){const key=m[1].replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return key in n.dataset&&(m[2]===undefined||n.dataset[key]===m[2])}return n.tag===s})}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 scrollIntoView(){}
 addEventListener(){}
}
const el=(...a)=>new Element(...a);
const root=el('root'),profile=el('article'),publish=el('button'),gallery=el('button');root.append(publish,gallery,profile);
function makeProfile(name){const header=el('div','','person-header'),avatar=el('div',name[0],'avatar'),copy=el('div'),actions=el('div','','edit-actions'),nav=el('nav','','fs-tabs'),mem=el('button','Memórias');mem.dataset.fsTab='memories';nav.append(mem);copy.append(actions);header.append(avatar,copy);profile.replaceChildren(header,nav)}
makeProfile('Pessoa Fictícia');
let data={key:'tree',bios:[],photos:[]};
const req=(result,cb)=>{const r={result};queueMicrotask(()=>{r.onsuccess?.();cb?.()});return r};
const indexedDB={open(){return req({close(){},transaction(){const tx={objectStore(){return {get(){return req(structuredClone(data))},put(v){data=structuredClone(v);queueMicrotask(()=>tx.oncomplete?.())}}}};return tx}})}};
const ged='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Pessoa /Fictícia/\n1 _FSFTID KZJS-B46\n1 DEAT Y\n0 @I2@ INDI\n1 NAME Pessoa /Privada/\n1 _FSFTID ABCD-123\n1 _LIVING Y\n0 TRLR\n';
const published=[
 {file:'foto-1.webp',ids:['0'],title:'Retrato atual',caption:'',credit:'Acervo',portrait:true,people:['Pessoa Fictícia']},
 {file:'foto-2.webp',ids:['0'],title:'Foto individual',caption:'Outra foto',credit:'Acervo',portrait:false,people:['Pessoa Fictícia']},
 {file:'foto-3.webp',ids:['0','X'],title:'Grupo',caption:'',credit:'Acervo',portrait:false,people:['Pessoa Fictícia','Outra']},
 {file:'foto-4.webp',ids:['X'],title:'Outra pessoa',caption:'',credit:'',portrait:true,people:['Outra']}
];
let dialogAction=null,lastDialog=null;const requests=[],dialogs=[],active={id:'tree',bytes:new TextEncoder().encode(ged).buffer};
const ctx=vm.createContext({console,TextEncoder,TextDecoder,crypto:require('node:crypto').webcrypto,indexedDB,location:{origin:'http://127.0.0.1:8769'},P:profile,selected:'I1',fsTab:'overview',fsActive:()=>true,applyFsTab:()=>{},confirm:()=>true,people:{I1:{name:'Pessoa Fictícia'},I2:{name:'Pessoa Privada'}},document:{getElementById:id=>id==='atlas-publish'?publish:id==='atlas-gallery'?gallery:null},AtlasAdvanced:{encode64:()=> 'synthetic'},AtlasWorkspace:{el,getActive:()=>active,dialog:(title,build)=>{dialogs.push(title);const box=el('div');lastDialog=box;build(box,el('p'),{close(){},addEventListener(){}})},submit:(form,box,error,d,fn)=>{dialogAction=fn}},fetch:async(url,opts)=>{const body=opts?.body?JSON.parse(opts.body):{};requests.push({url,body});return {ok:true,json:async()=>url==='/api/session'?{token:'fake'}:url==='/api/gallery'?{photos:published,personId:body.id,personPublished:true}:url==='/api/preview'?{tree:body.updateTree,summary:{old:1122,new:1021,removed:101},masterWarning:'Árvore preservada',items:[],files:['galeria/indice.json'],plan:'synthetic'}:{} }}});
for(const file of ['../crivo-genealogico/engine.js','gedcom.js','editor-model.js','reports-model.js','portrait-crop.js','publisher.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx,{filename:file});
vm.runInContext('AtlasPortraitCrop.mount=()=>({load(){},value(){return {x:.25,y:.25,w:.5,h:.5}}})',ctx);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 await vm.runInContext('AtlasPublisher.init()',ctx);await flush();
 let avatar=profile.querySelector('.atlas-profile-photo'),section=profile.querySelector('[data-fs-section=photos]');
 assert.equal(avatar.querySelector('img').src,'/api/gallery-image/foto-1.webp');
 assert.equal(section.querySelectorAll('.atlas-person-photo-card').length,3);
 assert.equal(profile.querySelector('[data-fs-tab=photos]').textContent,'Fotos (3)');
 assert.equal(section.querySelectorAll('button').filter(b=>b.textContent==='Definir como foto de perfil').length,2);
 await section.querySelectorAll('button').find(b=>b.textContent==='Definir como foto de perfil').onclick();assert.equal(dialogs.at(-1),'Enquadrar foto de perfil');await dialogAction();await flush();
 assert.equal(data.photos.length,1);assert.equal(data.photos[0].existing,'foto-2.webp');assert.equal(data.photos[0].makePrimary,true);assert.equal(data.photos[0].portraitCrop.x,.25);
 assert.equal(avatar.querySelector('img').src,'/api/gallery-image/foto-2.webp');
 assert.equal(section.querySelectorAll('.atlas-person-photo-card').length,3);
 await section.querySelectorAll('button').find(b=>b.textContent==='Descartar rascunho').onclick();await flush();
 assert.equal(data.photos.length,0);assert.equal(avatar.querySelector('img').src,'/api/gallery-image/foto-1.webp');
 ctx.selected='I2';makeProfile('Pessoa Privada');vm.runInContext("AtlasPublisher.decorate('I2')",ctx);await flush();
 assert.equal(profile.querySelector('.atlas-profile-photo').disabled,true);
 assert.equal(profile.querySelector('[data-fs-section=photos]').querySelectorAll('.atlas-person-photo-card').length,0);
 assert.equal(profile.querySelector('[data-fs-section=photos]').querySelectorAll('[data-photo-upload]').every(b=>b.disabled),true);
 assert.equal(dialogs.length,1);
 // An editorial draft with an old requiresTree flag must not auto-select the tree.
 vm.runInContext('AtlasEdit.missingAtlasIds=()=>[]',ctx);
 data.photos=[{uid:'edit-1',id:'0',existing:'foto-2.webp',filename:'foto-2.webp',name:'Pessoa Fictícia',requiresTree:true}];
 await vm.runInContext('AtlasPublisher.publishAll()',ctx);
 const treeLabel=all(lastDialog).find(n=>n.tag==='label'&&n.textContent.startsWith('Atualizar a árvore'));
 assert.equal(treeLabel.children[0].checked,false);
 await all(lastDialog).find(n=>n.tag==='button'&&n.textContent==='Gerar prévia').onclick();
 const editorial=requests.findLast(r=>r.url==='/api/preview');
 assert.equal(editorial.body.updateTree,false);
 assert.equal(editorial.body.photos.length,1);
 assert.ok(all(lastDialog).some(n=>n.textContent==='A árvore pública não será alterada.'));
 assert.ok(all(lastDialog).some(n=>n.textContent==='Árvore preservada'));
 assert.equal(data.photos.length,1);
 await vm.runInContext('AtlasPublisher.publishTree()',ctx);
 const tree=all(lastDialog).find(n=>n.tag==='label'&&n.textContent.startsWith('Atualizar a árvore'));
 assert.equal(tree.children[0].checked,true);
 await all(lastDialog).find(n=>n.tag==='button'&&n.textContent==='Revisar alterações').onclick();
 const exclusive=requests.findLast(r=>r.url==='/api/preview');
 assert.equal(exclusive.body.updateTree,true);
 assert.equal(exclusive.body.photos.length,0);
 assert.equal(data.photos.length,1);
 console.log('Publicador: retrato, galeria individual, promoção em rascunho, desfazer e privacidade OK.');
})().catch(e=>{console.error(e);process.exitCode=1});

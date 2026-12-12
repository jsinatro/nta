'use strict';
/* DOM contract smoke test; actual browser layout still requires manual testing. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
class Element{
 constructor(tag,text){this.tagName=tag;this.textContent=text||'';this.children=[];this.dataset={};this.style={};this.attrs={};this.value='';this.className='';this.hidden=false;this.classList={add:(x)=>this.className+=' '+x,toggle(){}}}
 append(...nodes){this.children.push(...nodes)} prepend(...nodes){this.children.unshift(...nodes)}
 replaceChildren(...nodes){this.children=nodes} add(node){this.append(node)} setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]} addEventListener(){} scrollIntoView(){} click(){this.onclick?.()}
 get firstChild(){return this.children[0]}
 querySelector(selector){const cls=selector.startsWith('.')?selector.slice(1):null;for(const child of this.children){if(!(child instanceof Element))continue;if(cls&&child.className.split(' ').includes(cls))return child;const nested=child.querySelector(selector);if(nested)return nested}return null}
}
const elements=new Map(),el=(tag,text,cls)=>{const e=new Element(tag,text);if(cls)e.className=cls;return e},panel=el('section'),nav=el('nav',undefined,'studio-nav'),content=el('div',undefined,'studio-content');
panel.append(nav,content);panel.hidden=true;elements.set('atlas-studio',panel);
for(const id of ['atlas-publish','atlas-gallery']){const e=el('button');e.hidden=true;elements.set(id,e)}
const doc={createElementNS:(ns,tag)=>el(tag),documentElement:el('html'),getElementById(id){if(!elements.has(id))elements.set(id,el('button'));return elements.get(id)}};
const context=vm.createContext({console,crypto:require('node:crypto').webcrypto,document:doc,location:{hash:'#pessoa=D1'},localStorage:{getItem:()=>null,setItem(){}},requestAnimationFrame:fn=>fn(),Option:function(label,value){return Object.assign(el('option',label),{value})},AtlasWorkspace:{el,getActive:()=>null,download(){},dialog(){throw Error('Unexpected modal')},field(){},submit(){},values(){}},fsActive:()=>true,applyFsTab(){},fsScrollPerson(){}});
for(const f of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','records-model.js','records-ui.js','crivo-model.js','crivo-ui.js','preserve.js','visual-model.js','visual-ui.js','endogamy-model.js','endogamy-ui.js','studio-ui.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
context.sample=fs.readFileSync(path.join(root,'data','exemplo.ged'),'utf8');context.activeBytes=new TextEncoder().encode(context.sample).buffer;context.TextDecoder=TextDecoder;context.people=vm.runInContext('parseAtlasGedcom(sample).individuals',context);context.selected=Object.keys(context.people)[0];
vm.runInContext('AtlasStudio.init()',context);
const keys=['dashboard','people','families','kinship','visuals','endogamy','events','places','sources','citations','gallery','bios','research','reports','settings'];
function all(node){return [node,...node.children.filter(x=>x instanceof Element).flatMap(all)]}
for(const key of keys){vm.runInContext('AtlasStudio.open('+JSON.stringify(key)+')',context);const problems=all(content).filter(x=>x.className==='edit-error');assert.equal(problems.length,0,key+': '+problems.map(x=>x.textContent).join(';'));assert(content.children.length>1,key+' empty')}
vm.runInContext("AtlasStudio.open('research')",context);assert(all(content).some(x=>x.textContent==='Importar pendências Crivo / Prisma'));vm.runInContext("AtlasStudio.open('settings')",context);assert(all(content).some(x=>x.textContent==='Checkpoints automáticos'));
vm.runInContext("AtlasStudio.open('kinship')",context);const calc=all(content).find(x=>x.textContent==='Calcular parentesco e repetições');assert(calc);calc.click();assert(all(content).some(x=>x.textContent.startsWith('Colapso de pedigree')));
vm.runInContext("AtlasStudio.open('visuals')",context);
const view=all(content).find(x=>x.attrs['aria-label']==='Visualização');assert(view);
for(const key of ['costados','genogram','timeline','map','paths','pedigree']){view.value=key;view.onchange();assert(all(content).some(x=>x.className.includes('visual-output')))}
vm.runInContext("AtlasStudio.open('endogamy')",context);
for(const title of ['Calcular coeficientes','Analisar uniões do acervo','Famílias fundadoras','Rede familiar']){
const button=all(content).find(x=>x.textContent===title);assert(button);button.click();assert.equal(all(content).filter(x=>x.className==='edit-error').length,0,title+': '+all(content).filter(x=>x.className==='edit-error').map(x=>x.textContent).join(';'));
}
console.log('Atlas Studio UI: 15 seções e cálculo renderizados em DOM de teste.');

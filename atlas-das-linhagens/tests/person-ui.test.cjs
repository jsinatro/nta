'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
class Element{
 constructor(tag,text='',cls=''){this.tag=tag;this.textContent=text||'';this.className=cls||'';this.children=[];this.dataset={};this.attrs={};this.parent=null;}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
 setAttribute(k,v){this.attrs[k]=v}
 replaceWith(n){const i=this.parent.children.indexOf(this);this.parent.children[i]=n;n.parent=this.parent;this.parent=null}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}}
 querySelector(s){const f=n=>s.startsWith('.')?n.className.split(' ').includes(s.slice(1)):s.startsWith('[data-fs-section=')?n.dataset.fsSection===s.slice(17,-1):false;return flatten(this).slice(1).find(f)||null}
 click(){this.onclick?.()}
}
const flatten=n=>[n,...n.children.flatMap(flatten)];
const el=(...args)=>new Element(...args);
const profile=el('article'),facts=el('section'),family=el('section');
facts.dataset.fsSection='facts';family.dataset.fsSection='family';
facts.append(el('div','','facts'),el('div','','fs-extra'),el('div','','studio-profile-extra'));
family.append(el('div','','kin'),el('div','','fs-family-content'));profile.append(facts,family);
const calls=[],workspace={el,personEditor:(...v)=>calls.push(['person',...v]),quickPersonEditor:(...v)=>calls.push(['quick',...v]),relationship:(...v)=>calls.push(['relative',...v]),history:(...v)=>calls.push(['history',...v])};
const context=vm.createContext({assert,console,TextEncoder,TextDecoder,crypto:require('node:crypto').webcrypto,P:profile,document:{documentElement:{dataset:{atlasExperience:'simple'}}},AtlasWorkspace:workspace,AtlasRecordUI:{eventForm:(...v)=>calls.push(['event',...v]),profileEvents:(...v)=>calls.push(['events',...v])},AtlasSourceUI:{manage:(...v)=>calls.push(['source',...v])}});
for(const f of ['gedcom.js','editor-model.js','records-model.js','person-model.js','person-ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),context,{filename:f});
context.sample=fs.readFileSync(path.join(__dirname,'..','data','exemplo.ged'),'utf8');
context.activeBytes=new TextEncoder().encode(context.sample).buffer;
context.people=vm.runInContext('parseAtlasGedcom(sample).individuals',context);
vm.runInContext("AtlasPersonUI.decorate('D1')",context);
const buttons=flatten(profile).filter(n=>n.tag==='button');
assert(profile.querySelector('.atlas-context-list'));
assert(profile.querySelector('.atlas-family-cards'));
assert(!profile.querySelector('.facts'));
assert(!profile.querySelector('.kin'));
assert(profile.querySelector('.atlas-profile-details'));
assert(buttons.some(n=>n.textContent==='Corrigir vínculos desta família'));
buttons.find(n=>n.attrs['aria-label']==='Editar Nome completo').click();
assert.deepEqual(calls.at(-1),['quick','D1','name']);
const vitalValue=flatten(profile).find(n=>n.className.includes('atlas-editable-value')&&n.children[0]?.textContent==='Nome completo');assert(vitalValue);vitalValue.click();assert.deepEqual(calls.at(-1),['quick','D1','name']);
buttons.find(n=>n.attrs['aria-label']==='Editar Nascimento').click();
assert.equal(calls.at(-1)[0],'event');assert.equal(calls.at(-1)[2].tag,'BIRT');
buttons.find(n=>n.attrs['aria-label']==='Fontes de Nascimento').click();
assert.equal(calls.at(-1)[0],'source');assert.equal(calls.at(-1)[1],'D1');assert(/^[0-9]+$/.test(calls.at(-1)[2]));
buttons.find(n=>n.attrs['aria-label']==='Adicionar Batismo').click();
assert.equal(calls.at(-1)[2],null);assert.equal(calls.at(-1)[3],'CHR');
buttons.find(n=>n.textContent==='+ Adicionar irmão(ã) nesta família').click();
assert.equal(calls.at(-1)[2].role,'sibling');assert.equal(calls.at(-1)[2].familyId,'F1');
assert(buttons.some(n=>n.dataset.id==='D2'));
assert.equal(vm.runInContext('decodeAtlasGedcom(activeBytes)',context),context.sample.replace(/^\uFEFF/,''));
console.log('Atlas ficha: botões de dados vitais e fontes, cartões e destino familiar corretos; nenhuma gravação na renderização.');

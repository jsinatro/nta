'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto').webcrypto;
if(!global.crypto)Object.defineProperty(global,'crypto',{value:crypto});
const C=require('../../crivo-genealogico/engine'),N=require('../../nexo-genealogico/engine'),B=require('../../nta-nexo-transfer');
const head='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n',tail='0 TRLR\n';
const base=head+'0 @I1@ INDI\n1 NAME Lina /Fictícia/\n1 SEX F\n1 _ATLASID ATLAS-12345678901234567890123456789012\n1 _ABIO Memória particular\n1 _ATASK task1\n2 _TITLE Pesquisar documento\n2 TYPE Documento\n2 _STATE Aberta\n1 BIRT\n2 DATE 1800\n1 SOUR @S1@\n0 @S1@ SOUR\n1 TITL Fonte mestre\n0 @O1@ OBJE\n1 FILE foto.jpg\n'+tail;
const comp=head+'0 @I2@ INDI\n1 NAME Lina /Fictícia/\n1 SEX F\n1 FAMC @F1@\n0 @I3@ INDI\n1 NAME Pedro /Fictício/\n1 SEX M\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I3@\n1 CHIL @I2@\n'+tail;
const encode=s=>new TextEncoder().encode(s).buffer;
const item={id:'tree-1',name:'Ficticia.ged',revision:7,bytes:encode(base),original:encode(base),media:[{id:'O1',bytes:new Uint8Array([1,2,3])}],history:[]};
const result=N.simulate(N.parse(base),N.parse(comp),{decisions:{'@I2@':{action:'merge',target:'@I1@',reason:'identidade fictícia confirmada'}}});
test('real Nexo simulation returns only to exact Atlas tree/revision; protected metadata survives',async()=>{
 const exchange=await B.prepare(item,'I1');const out=await B.complete(exchange,item.bytes,result.text),preview=await B.verify(C,out,item);
 assert.equal(preview.before.people,1);assert.equal(preview.after.people,2);assert.equal(preview.after.families,1);assert.equal(preview.altered,1);
 await assert.rejects(B.verify(C,out,{...item,id:'outra'}),/mudou/);
 await assert.rejects(B.verify(C,out,{...item,revision:8}),/mudou/);
 await assert.rejects(B.verify(C,out,{...item,bytes:encode(base.replace('1800','1801'))}),/mestre/);
 await assert.rejects(B.verify(C,{...out,result:encode(base)},item),/corrompido/);
 await assert.rejects(B.complete(exchange,encode(comp),result.text),/mestre/);
 await assert.rejects(B.verify(C,{...out,expires:Date.now()-1},item),/expirada/);
 assert.throws(()=>B.preview(C,base,result.text.replace('Memória particular','texto alterado')),/protegidos/);
 assert.throws(()=>B.preview(C,base,result.text.replace('0 @O1@ OBJE\n1 FILE foto.jpg\n','')),/ausente/);
 assert.throws(()=>B.preview(C,base,result.text.replace('1 CHIL @I1@','1 CHIL @I404@')),/estrutural/);
 assert.throws(()=>B.preview(C,base,result.text.replace('5.5.1','7.0')),/versão/);
});
test('Nexo hypothesis remains documentary, not primary or a biological edge',()=>{
 const artificial=comp.replace('Pedro /Fictício/','Saraivas do Crato').replace('1 SEX M\n','');
 const r=N.simulate(N.parse(base),N.parse(artificial),{decisions:{'@I2@':{action:'merge',target:'@I1@',reason:'teste'}}});assert.match(r.text,/_CRIVO_PEDI PESQUISA/);
 const c=vm.createContext({assert,crypto,fixture:r.text});
 for(const f of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','endogamy-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),c);
 vm.runInContext(`const d=AtlasEdit.parse(fixture),raw=parseAtlasGedcom(fixture),p=raw.individuals.I1;
 assert.equal(p.parentFamilies.length,1);assert.equal(p.fatherId,null);assert(!raw.individuals[p.parentFamilies[0].husbandId].childrenIds.includes('I1'));assert.equal(p.parentFamilyStatus[p.parentFamilies[0].id].hypothesis,true);
 const studio=AtlasStudioModel.index(d,raw.individuals);assert.equal(studio.graph.get('I1').length,0);const endo=AtlasEndogamyModel.input(d);assert.equal(endo.nodes.get('I1').type,'blocked');`,c);
});
function fakeDB(){
 const stores=new Map();
 return {open(name){const req={};setImmediate(()=>{const existed=stores.has(name);if(!existed)stores.set(name,new Map());const tables=stores.get(name);req.result={createObjectStore(k){tables.set(k,new Map())},transaction(k){
  const table=tables.get(k),tx={stopped:false,abort(){this.stopped=true;setImmediate(()=>this.onabort?.())},objectStore(){return {get(key){const q={};setImmediate(()=>{q.result=structuredClone(table.get(key));q.onsuccess?.();if(!tx.stopped)setImmediate(()=>tx.oncomplete?.())});return q},put(value,key=value.id){table.set(key,structuredClone(value))},delete(key){table.delete(key)}}}};return tx;
 }};if(!existed)req.onupgradeneeded?.();req.onsuccess?.()});return req}};
}
test('exchange lifecycle and actual Atlas write preserve original/media/history; stale concurrent write rejected',async()=>{
 const c=vm.createContext({assert,crypto,Crivo:C,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,indexedDB:fakeDB(),console,localStorage:{setItem(){},getItem(){return null}},document:{getElementById(){return null}},fixture:item,complement:result.text,activeBytes:null,activeFilename:'',selected:'I1',loadTicket:0,feedback(){},loadDataset(raw,bytes,name,source,person){c.activeBytes=bytes;c.activeFilename=name;c.selected=person}});
 for(const file of ['../nta-nexo-transfer.js','gedcom.js','editor-model.js','workspace.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c);
 await vm.runInContext(`(async()=>{
 const B=NTANexoTransfer,W=AtlasWorkspace;await W.write(fixture);W.display(fixture,'I1');
 const exchange=await B.prepare(fixture,'I1');assert.equal(await B.read(),null);await B.send(exchange);assert.equal((await B.read()).status,'master');
 await assert.rejects(B.send(await B.prepare(fixture)),/andamento/);
 const ready=await B.complete(exchange,fixture.bytes,complement);await B.deliver(ready);assert.equal((await B.read()).status,'ready');await assert.rejects(B.deliver(ready),/mudou/);
 const merged=await W.incorporateNexo(await B.read());assert.equal(merged.revision,8);assert.equal(merged.id,fixture.id);assert.equal(merged.original,fixture.original);assert.equal(merged.media,fixture.media);assert.equal(merged.history[0].bytes,fixture.bytes);assert.equal(selected,'I1');assert.equal((await W.get(fixture.id)).revision,8);
 assert.equal(await B.clear(ready.token),true);assert.equal(await B.read(),null);
 const x=await B.prepare(merged);const y=await B.complete(x,merged.bytes,complement);await W.write({...merged,revision:9},8);
 await assert.rejects(W.incorporateNexo(y),/outra aba/);assert.equal((await W.get(fixture.id)).revision,9);
 })()`,c);
});

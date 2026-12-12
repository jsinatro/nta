'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const c=vm.createContext({assert,crypto:require('node:crypto').webcrypto,TextEncoder});
for(const file of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','records-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c);
for(const version of ['5.5.1','7.0']) {
 c.fixture=`0 HEAD
1 GEDC
2 VERS ${version}
0 @A@ INDI
1 NAME Ana /Teste/
1 BIRT
2 DATE 1900
2 PLAC Local original
2 SOUR @S@
3 PAGE folha 2
2 _UNKNOWN preservado
1 RESI
2 DATE 1920
2 PLAC Local original
2 SOUR @S@
3 PAGE folha 3
0 @B@ INDI
1 NAME Bruno /Teste/
0 @F@ FAM
1 HUSB @B@
1 WIFE @A@
0 @S@ SOUR
1 TITL Livro original
0 TRLR
`;
 vm.runInContext(`(()=>{
 const d=AtlasEdit.parse(fixture),R=AtlasRecords;
 const country=R.savePlace(d,null,{name:'Brasil'}),state=R.savePlace(d,null,{name:'Ceará',parent:country}),city=R.savePlace(d,null,{name:'Barbalha',parent:state,latitude:'-7.3',longitude:'-39.3'});
 assert.equal(R.placePath(d,city),'Barbalha, Ceará, Brasil');
 let e=R.events(d).find(e=>e.tag==='RESI');R.saveEvent(d,'A',e.index,{...e,placeId:city});
 e=R.events(d).find(e=>e.tag==='RESI');assert.equal(e.placeId,city);assert.equal(e.citations,1);
 R.share(d,'A',e.index,'B');let group=R.events(d).filter(e=>e.group);assert.equal(group.length,2);assert.equal(group[1].citations,0);
 e=group[0];assert.throws(()=>R.saveEvent(d,'A',e.index,{...e,date:'1930'}));
 R.saveEvent(d,'A',e.index,{...e,date:'1930'},{all:true});assert(R.events(d).filter(e=>e.group).every(e=>e.date==='1930'));
 assert.throws(()=>R.share(d,'A',e.index,'B'));
 R.savePlace(d,state,{name:'Estado do Ceará',parent:country});assert(R.events(d).filter(e=>e.group).every(e=>e.place==='Barbalha, Estado do Ceará, Brasil'));
 assert.throws(()=>R.savePlace(d,country,{name:'Brasil',parent:city}),/ciclos/);
 const repo=R.saveRepository(d,null,{name:'Arquivo histórico',address:'Rua x',website:'https://example.org'});
 R.linkRepository(d,'S',repo,'Livro 10');assert.equal(R.repositoriesForSource(d,'S')[0].call,'Livro 10');assert.equal(R.repositories(d)[0].sources[0],'S');
 R.saveEvent(d,'F',null,{tag:'MARR',date:'1921',place:'Barbalha'});assert(R.events(d).some(e=>e.record==='F'&&e.tag==='MARR'));
 assert.throws(()=>R.saveEvent(d,'A',null,{tag:'BIRT',date:'1901'}));
 R.saveEvent(d,'A',null,{tag:'BIRT',date:'1901',alternate:true});
 const birt=R.events(d).find(e=>e.tag==='BIRT');R.saveEvent(d,'A',birt.index,{...birt,date:'1899'});assert(AtlasEdit.serialize(d).includes('2 _UNKNOWN preservado'));assert(AtlasEdit.serialize(d).includes('3 PAGE folha 2'));
 const shared=R.events(d).find(e=>e.record==='A'&&e.group);assert.throws(()=>AtlasEdit.editFact(d,'A',shared.index,{...shared}),/vínculo/);assert.throws(()=>AtlasEdit.removeFact(d,'A',shared.index,shared.tag),/vinculado/);
 R.saveMarkers(d,'A','Revisar, Família fundadora, Revisar');assert.equal(R.markers(d).get('A').length,2);
 const out=AtlasEdit.utf8(d),again=AtlasEdit.parse(out);assert.equal(R.places(again).length,3);assert.equal(R.events(again).filter(e=>e.group).length,2);
 const people=parseAtlasGedcom(out).individuals;assert.equal(Object.keys(people).length,2);assert.equal(AtlasStudioModel.index(again,people).sources.length,1);
 })()`,c,{timeout:3000});
}

console.log('Atlas documental: GEDCOM 5.5.1 e 7, eventos compartilhados, hierarquia, citações, repositórios e preservação aprovados');

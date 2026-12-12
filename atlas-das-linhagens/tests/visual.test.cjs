'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const c=vm.createContext({assert,console,crypto:require('node:crypto').webcrypto});
for(const f of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','visual-model.js'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),c,{filename:f});
c.fixture=`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Central
1 FAMC @F1@
1 BIRT
2 DATE 1900
1 BAPM
2 DATE ABT 1900
0 @I2@ INDI
1 NAME Mae
1 SEX F
1 FAMC @F2@
0 @I3@ INDI
1 NAME Avo
1 FAMC @F3@
0 @I4@ INDI
1 NAME Adotivo
0 @I5@ INDI
1 NAME Criança
1 FAMC @F4@
2 PEDI adopted
0 @F1@ FAM
1 WIFE @I2@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I3@
1 CHIL @I2@
0 @F3@ FAM
1 HUSB @I1@
1 CHIL @I3@
0 @F4@ FAM
1 HUSB @I4@
1 CHIL @I5@
0 TRLR
`;
vm.runInContext(`
const d=AtlasStudioModel.index(AtlasEdit.parse(fixture),parseAtlasGedcom(fixture).individuals),V=AtlasVisualModel;
const p=V.pedigree(d,'I1',3);
assert.equal(p.slots.length,15);
assert.equal(p.slots[1].id,'');assert.equal(p.slots[2].id,'I2'); // absent father must not shift mother
assert.equal(p.slots[5].id,'');assert.equal(p.slots[6].id,'');assert(p.warnings.length);
assert.equal(V.pedigree(d,'I5',2).slots.filter(x=>x.id).length,1); // adopted excluded
const synthetic={persons:[{id:'a',parentFamilies:[{id:'fa',husbandId:'b',wifeId:'c'}]},{id:'b',parentFamilies:[{id:'fb',husbandId:'d',wifeId:'a'}]},{id:'c',parentFamilies:[{id:'fc',husbandId:'d'}]},{id:'d',parentFamilies:[]}],origins:new Map([['a','fa'],['b','fb'],['c','fc']]),graph:new Map([['a',['b','c']],['b',['d','a']],['c',['d']]])};
const x=V.pedigree(synthetic,'a',3);assert.equal(x.counts.get('d'),2);assert(x.slots.some(s=>s.cycle&&s.id==='a'));assert.equal(x.counts.get('a'),1);
assert.equal(V.exactYear('12 JAN 1900'),1900);assert.equal(V.exactYear('BEF 1900'),null);assert.equal(V.exactYear('BET 1900 AND 1901'),null);
assert.equal(V.chronology(d,'I1')[0].date,'1900');assert.equal(V.chronology(d,'I1')[1].year,null);
assert(V.familyGroups(d,'I1').some(g=>g.families.some(f=>f.id==='F1')));
d.registeredPlaces=[{id:'P',latitude:'0',longitude:'0',name:'Equador'},{id:'Q',latitude:'',longitude:'',name:'Desconhecido'}];
d.events[0].placeId='P';d.events[1].placeId='Q';
assert.equal(V.locations(d,'I1').mapped.length,1);assert.equal(V.locations(d,'I1').mapped[0].lat,0);assert.equal(V.locations(d,'I1').missing.length,1);
`,c);
console.log('Visualizações: posições, lacunas, repetição, ciclo, adoção, datas e coordenadas aprovadas.');

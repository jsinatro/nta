'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const context=vm.createContext({assert,crypto:require('node:crypto').webcrypto,TextEncoder});
for(const f of ['gedcom.js','editor-model.js','person-model.js','records-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),context,{filename:f});
vm.runInContext(`
const I=AtlasPersonInput;
assert.equal(I.name('Ana Maria','de Sousa','Filha','Ana Maria /de Sousa/ Filha'),'Ana Maria /de Sousa/ Filha');
assert.equal(I.name('Ana','de Sousa','','Ana /Silva/'),'Ana /de Sousa/');
assert.equal(I.name('Ana','','',''),'Ana');
assert.equal(I.date('29/02/2000'),'29 FEB 2000');
assert.throws(()=>I.date('29/02/1900'),/inválida/);
assert.throws(()=>I.date('31/04/1875'),/inválida/);
assert.equal(I.date('12 de março de 1875'),'12 MAR 1875');
assert.equal(I.date('03/1875'),'MAR 1875');
assert.equal(I.date('cerca de 1875'),'ABT 1875');
assert.equal(I.date('entre 12/04/1875 e 1876'),'BET 12 APR 1875 AND 1876');
assert.equal(I.date('de 1875 a 1880'),'FROM 1875 TO 1880');
assert.equal(I.dateDisplay('BEF 2 JAN 1900'),'antes de 02/01/1900');
for(const raw of ['BET 1 JAN 1870 AND 31 DEC 1871','@#DJULIAN@ 3 FEB 1800','(DATA DÚVIDA)','1900/1901','12/11/1900','ABT 1900']){
 assert.equal(I.date(I.dateDisplay(raw),raw),raw);
}
const sample=\`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Ana /Silva/
2 GIVN Ana
2 SURN Silva
1 BIRT
2 DATE 12 JAN 1875
2 PLAC Barbalha, Ceará
2 SOUR @S1@
3 PAGE 2
2 _UNKNOWN dado original
1 FAMC @F1@
1 NOTE Preservar
0 @I2@ INDI
1 NAME Maria /Silva/
1 FAMC @F1@
0 @I3@ INDI
1 NAME João /Silva/
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I3@
1 CHIL @I1@
1 CHIL @I2@
0 @S1@ SOUR
1 TITL Livro
0 TRLR\`;
const d=AtlasEdit.parse(sample),R=AtlasRecords,previous=AtlasEdit.fields(sample,'I1');
AtlasEdit.updatePerson(d,'I1',{...previous,name:I.name('Ana Maria','Silva','',previous.name),birthDate:I.date('13/01/1875',previous.birthDate)});
let rendered=AtlasEdit.serialize(d);
assert.match(rendered,/2 GIVN Ana Maria/);assert.match(rendered,/2 SURN Silva/);assert.match(rendered,/2 DATE 13 JAN 1875/);
assert.match(rendered,/2 SOUR @S1@\\n3 PAGE 2/);assert.match(rendered,/_UNKNOWN dado original/);
const e=R.events(d,new Set(['I1'])).find(e=>e.tag==='BIRT');R.saveEvent(d,'I1',e.index,{...e,date:I.date('cerca de 1875')});
assert.match(AtlasEdit.serialize(d),/2 DATE ABT 1875/);assert.match(AtlasEdit.serialize(d),/2 SOUR @S1@/);
const newId=AtlasEdit.addPerson(d,{name:'Rita /Silva/',sex:'F',birthDate:'1880'});
AtlasEdit.relate(d,'I1',newId,'sibling','F1');rendered=AtlasEdit.serialize(d);
const p=parseAtlasGedcom(rendered).individuals;
assert.equal(p[newId].fatherId,'I3');assert(p.I1.parentFamilies[0].children.includes(newId));assert.match(rendered,new RegExp('1 FAMC @F1@'));
assert.throws(()=>AtlasEdit.relate(d,'I1','I3','sibling','F1'));
const protectedDoc=AtlasEdit.parse(sample.replace('1 FAMC @F1@\\n1 NOTE','1 FAMC @F1@\\n2 PEDI adopted\\n1 NOTE'));
const protectedBefore=AtlasEdit.serialize(protectedDoc);
assert.throws(()=>AtlasEdit.unlinkSafe(protectedDoc,'I1','F1','CHIL'),/detalhes documentais/);
assert.equal(AtlasEdit.serialize(protectedDoc),protectedBefore);
const plan=AtlasEdit.unlinkPlan(d,newId,'F1','CHIL');assert.equal(plan.role,'CHIL');assert.equal(plan.children.length,3);
AtlasEdit.unlinkSafe(d,newId,'F1','CHIL');
const corrected=parseAtlasGedcom(AtlasEdit.serialize(d)).individuals;
assert(corrected[newId]);assert.equal(corrected[newId].parentFamilies.length,0);assert.equal(corrected.I1.fatherId,'I3');assert.equal(corrected.I2.fatherId,'I3');
const changedName=AtlasEdit.parse(sample.replace('1 NAME Ana /Silva/','1 SEX OTHER\\n1 NAME Ana /Silva/'));
AtlasEdit.updateIdentity(changedName,'I1',{name:'Ana Augusta /Silva/'});
assert.match(AtlasEdit.serialize(changedName),/1 SEX OTHER/);
assert.match(AtlasEdit.serialize(changedName),/2 SOUR @S1@/);
assert(I.matches(p.I1,'ana barbalha 1875',p));assert(I.personText(p.I1,p).includes('João Silva'));
`,context);
console.log('Atlas pessoa: nomes, datas PT, preservação documental, filtro contextual, parentesco e reciprocidade aprovados.');

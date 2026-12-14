'use strict';
const assert=require('node:assert/strict'), C=require('../engine'), fs=require('node:fs');
const demo=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8').match(/const demo=`([\s\S]*?)`;/)[1];
const inspect=(text,a,b)=>C.evidence(C.model(C.parse(text)),a,b);
const sibling=inspect(demo,'@I5@','@I8@');
assert.equal(sibling.classification,'Possíveis irmãos homônimos');assert.equal(sibling.confidence,'insuficiente');
const twin=demo.replace('2 DATE 1900\n2 PLAC','2 DATE 10 MAR 1900\n2 PLAC').replace('2 DATE 1890','2 DATE 10 MAR 1900');
assert.equal(inspect(twin,'@I5@','@I8@').classification,'Possíveis gêmeos ou registros duplicados');
assert(C.audit(C.parse(twin)).cases.some(c=>c.kind==='Possíveis gêmeos'));
const reuse=demo.replace('2 DATE 1890\n1 FAMC','2 DATE 1890\n1 DEAT\n2 DATE 1891\n1 FAMC');
assert.equal(inspect(reuse,'@I5@','@I8@').classification,'Possível reutilização de nome');
assert.equal(inspect(demo,'@I1@','@I5@').classification,'Ascendente/descendente');
const ambiguous=twin.replaceAll('10 MAR 1900','02/03/1900');assert.notEqual(inspect(ambiguous,'@I5@','@I8@').classification,'Possíveis gêmeos ou registros duplicados');
const names=demo.replace('1 NAME Lua /Vale/','1 NAME Lua /Vale/\n2 TYPE BIRTH\n2 NICK Lulú\n1 NAME Lua /Horizonte/\n2 TYPE MARRIED');
const profile=C.nameProfile(C.model(C.parse(names)).people.get('@I5@'));
assert.equal(profile[0].kind,'Nascimento');assert.deepEqual(profile[0].nick,['Lulú']);assert.equal(profile[1].kind,'Casamento');
assert.equal(C.nameProfile(C.model(C.parse(demo)).people.get('@I5@'))[0].kind,'Não especificado');
const variant=demo.replace('1 NAME Lua /Vale/','1 NAME Lua Maria Helena /Vale/').replace('0 @I8@ INDI\n1 NAME Lua /Vale/','0 @I8@ INDI\n1 NAME Lua Maria Helena /Horizonte/');
assert(C.audit(C.parse(variant)).cases.some(c=>c.kind==='Possíveis variantes de nome'&&c.ids.includes('@I5@')&&c.ids.includes('@I8@')));
const documents=demo.replace('1 SOUR @S1@\n2 PAGE 52\n0 @I10@','1 SOUR @S1@\n2 PAGE 52\n2 QUAY 2\n2 DATA\n3 TEXT O padrinho foi Nilo.\n0 @I10@').replace('1 BIRT\n2 DATE 13 FEB 1902\n1 _FSFTID FICT-000\n1 SOUR @S1@\n2 PAGE 52','1 BIRT\n2 DATE 13 FEB 1902\n2 SOUR @S1@\n3 PAGE 52\n3 QUAY 3\n3 DATA\n4 TEXT Filho Nilo.\n1 _FSFTID FICT-000');
const dm=C.audit(C.parse(documents)),e=C.evidence(dm.model,'@I9@','@I10@');assert.equal(e.documents.totalSame,0);assert.equal(e.documents.totalDifferent,1);assert(e.minus.some(s=>s.includes('contextos distintos')));
assert(dm.cases.some(c=>c.kind==='Papel documental citado'&&c.mentions.some(x=>x.role==='padrinho')));
assert.equal(C.documentEvidence(dm.model,dm.model.people.get('@I10@'))[0].context,'BIRT');
assert(C.research(dm.model,'@I10@').some(x=>x.includes('Fonte própria [BIRT]')));
assert(C.roleMentions('A madrinha e o escrivão, duas testemunhas e o sacerdote.').length===4);
const ass=demo.replace('1 NAME Lua /Vale/','1 NAME Lua /Vale/\n1 ASSO @I2@\n2 RELA Madrinha');assert(C.audit(C.parse(ass)).cases.some(c=>c.kind==='Menção de pessoa'&&c.mentions[0].role==='Madrinha'));
assert.equal(C.serialize(C.parse(documents)),documents);
console.log('PASS: contextual identity, homonymous siblings, twins, reused names, ambiguous dates, explicit name types, variants, documentary context, and research clues.');
if(process.argv[2]){
 const raw=fs.readFileSync(process.argv[2],'utf8'), d=C.parse(raw), a=C.audit(d),counts={};for(const c of a.cases){if(c.evidence?.classification)counts[c.evidence.classification]=(counts[c.evidence.classification]||0)+1;if(c.kind==='Papel documental citado')counts['Menções documentais']=(counts['Menções documentais']||0)+1;}
 assert.equal(C.validate(d).length,0);assert.equal(C.serialize(d),raw.replace(/^\uFEFF/,'').replace(/\r\n|\r/g,'\n').replace(/\n$/,'')+'\n');assert(Object.values(counts).reduce((a,b)=>a+b,0)>0);
 console.log('PRIVATE classification totals: '+JSON.stringify(counts));console.log('PRIVATE: '+a.model.people.size+' people, '+a.cases.length+' findings; original unmodified; no private names reported.');
}

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../admin-model.js'),N=require('../../nexo-genealogico/batch.js'),C=require('../../crivo-genealogico/engine.js');
const head='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n',tail='0 TRLR\n';
const base=head+'0 @I1@ INDI\n1 NAME José /Fictício/\n1 _FSFTID KZJS-B46\n1 SEX M\n1 DEAT Y\n1 FAMS @F1@\n0 @I2@ INDI\n1 NAME Maria /Fictícia/\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n'+tail;
const comp=head+'0 @P1@ INDI\n1 NAME José /Fictício/\n1 _FSFTID KZJS-B46\n1 SEX M\n1 FAMC @F2@\n0 @P2@ INDI\n1 NAME João /Fictício/\n1 SEX M\n1 FAMS @F2@\n0 @F2@ FAM\n1 HUSB @P2@\n1 CHIL @P1@\n'+tail;
test('search accents, full name, year, external or local ID',()=>{
 const p={I1:{name:'José Fictício',birthYear:1880,familySearchId:'KZJS-B46'},I2:{name:'José Outro',birthYear:1900}};
 assert.equal(M.search(p,'jose 1880')[0][0],'I1');assert.equal(M.search(p,'kzjs-b46')[0][0],'I1');assert.equal(M.search(p,'I2')[0][0],'I2');assert.equal(M.search(p,'').length,0);
});
test('exact FamilySearch identity preserves master ID and connects new family',()=>{
 const z=M.simulate(N,C,base,comp);assert.equal(z.before,2);assert.equal(z.after,3);assert.equal(z.anchors.length,1);assert.equal(z.anchors[0].id,'@I1@');assert.equal(z.checkAnchor('@I1@').ok,true);
 assert.match(z.merged.text,/0 @I1@ INDI/);assert.equal(C.validate(C.parse(z.merged.text)).length,0);
});
test('unrelated person prevents incorporation',()=>{
 const z=M.simulate(N,C,base,comp.replace(tail,'0 @P3@ INDI\n1 NAME Pessoa /Solta/\n'+tail));
 assert.equal(z.checkAnchor('@I1@').ok,false);assert.equal(z.checkAnchor('@I1@').disconnected.length,1);
});
test('same name is not proof of identity',()=>{
 const z=M.simulate(N,C,base,comp.replace('KZJS-B46','XXXX-111'));
 assert.equal(z.anchors.length,0);assert.equal(z.checkAnchor('@I1@').ok,false);
});
test('new multiple origin families block automatic import',()=>{
 const add='0 @P3@ INDI\n1 NAME Segundo /Pai/\n1 FAMS @F3@\n0 @F3@ FAM\n1 HUSB @P3@\n1 CHIL @P1@\n';
 const z=M.simulate(N,C,base,comp.replace('1 FAMC @F2@','1 FAMC @F2@\n1 FAMC @F3@').replace(tail,add+tail));
 assert.equal(z.multiple.length,1);assert.equal(z.checkAnchor('@I1@').ok,false);
});
test('disconnected pre-existing master member cannot be used as central bridge',()=>{
 const b=base.replace(tail,'0 @I3@ INDI\n1 NAME Pessoa /Isolada/\n1 _FSFTID YYYY-111\n'+tail);
 const c=comp.replace('KZJS-B46','YYYY-111');
 const z=M.simulate(N,C,b,c);assert.equal(z.anchors[0].eligible,false);assert.equal(z.checkAnchor('@I3@').ok,false);
});
test('date formatting in Portuguese and GEDCOM can identify same documented marriage with exact couple',()=>{
 const a=base.replace('1 NAME Maria /Fictícia/','1 NAME Maria /Fictícia/\n1 _FSFTID ABCD-123').replace('1 WIFE @I2@','1 WIFE @I2@\n1 MARR\n2 DATE 31 OCT 1973');
 const b=head+'0 @P1@ INDI\n1 NAME José /Fictício/\n1 _FSFTID KZJS-B46\n1 FAMS @F2@\n0 @P2@ INDI\n1 NAME Maria /Fictícia/\n1 _FSFTID ABCD-123\n1 FAMS @F2@\n0 @F2@ FAM\n1 HUSB @P1@\n1 WIFE @P2@\n1 _FSFTID EFGH-123\n1 MARR\n2 DATE 31 de outubro de 1973\n'+tail;
 const r=M.simulate(N,C,a,b);assert.equal(r.familiesAfter,1);assert.equal(r.checkAnchor('@I1@').ok,true);assert.match(r.merged.text,/31 OCT 1973/);
 const different=M.simulate(N,C,a,b.replace('31 de outubro','30 de outubro'));assert.equal(different.familiesAfter,2);
});
test('download do mestre usa data e hora de Brasília ordenáveis sem dois-pontos',()=>{
 assert.equal(M.masterFilename(new Date('2026-12-15T16:04:29Z')),'engodamia-barbalhense-2026-12-15_13-04-29.ged');
 assert.equal(M.masterFilename(new Date('2026-12-15T02:00:01Z')),'engodamia-barbalhense-2026-12-14_23-00-01.ged');
 assert.equal(M.masterFilename(new Date('2026-12-15T03:00:00Z')),'engodamia-barbalhense-2026-12-15_00-00-00.ged');
});

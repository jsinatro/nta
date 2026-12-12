'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const c=vm.createContext({crypto:require('node:crypto').webcrypto,console,assert});
for(const f of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
c.demo=fs.readFileSync(path.join(root,'data','exemplo.ged'),'utf8');
c.fixture=`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @A@ INDI
1 NAME Pessoa /A/
1 BIRT
2 DATE 1901
2 PLAC Lugar, Ceará
2 SOUR @S1@
3 PAGE Livro 1
1 FAMC @F1@
1 NOTE Original preservado
0 @B@ INDI
1 NAME Pessoa /B/
1 FAMC @F2@
0 @C@ INDI
1 NAME Pessoa /C/
1 FAMC @F3@
0 @D@ INDI
1 NAME Pessoa /D/
1 FAMC @F3@
0 @E@ INDI
1 NAME Pessoa /E/
0 @F@ INDI
1 NAME Pessoa /F/
0 @X@ INDI
1 NAME Pessoa /X/
1 FAMC @F4@
2 PEDI adopted
0 @G@ INDI
1 NAME Pessoa /G/
1 FAMC @F5@
0 @F1@ FAM
1 HUSB @C@
1 WIFE @D@
1 CHIL @A@
1 MARR
2 DATE 1900
2 PLAC Lugar, Ceará
2 SOUR @S1@
3 PAGE Livro 2
0 @F2@ FAM
1 HUSB @C@
1 WIFE @E@
1 CHIL @B@
0 @F3@ FAM
1 HUSB @E@
1 WIFE @F@
1 CHIL @C@
1 CHIL @D@
0 @F4@ FAM
1 HUSB @C@
1 WIFE @D@
1 CHIL @X@
0 @F5@ FAM
1 HUSB @A@
1 WIFE @B@
1 CHIL @G@
0 @S1@ SOUR
1 TITL Registro fictício
0 @M1@ OBJE
1 FILE media/test.jpg
2 TITL Retrato fictício
0 TRLR`;
vm.runInContext(`
const M=AtlasStudioModel;
let doc=AtlasEdit.parse(fixture),p=parseAtlasGedcom(fixture).individuals,d=M.index(doc,p);
assert.equal(d.persons.length,8);assert.equal(d.families.length,5);assert.equal(d.events.filter(e=>e.tag==='MARR').length,1);assert.equal(d.citations.length,2);assert.equal(d.places[0].events.length,2);assert.equal(d.media[0].title,'Retrato fictício');assert.equal(d.graph.get('X').length,0);
let a=M.ancestry(d.graph,'A',8);assert.equal(a.occurrences,6);assert.equal(a.unique,4);assert.equal(a.repeated.length,2);
let r=M.relationship(d.graph,'A','B',8);assert(r.common.some(x=>x.id==='C'&&x.independent===1));assert.equal(M.relationshipLabel(2,2),'Primos de 1º grau');
assert.equal(M.ancestry(new Map([['1',['2']],['2',['1']]]),'1',8).cycles.length,1);
M.saveTask(doc,'A',null,{title:'Documento',type:'Documento',status:'Aberta',detail:'Linha 1\\nLinha 2 @ '+ 'á'.repeat(300),where:'Arquivo',link:'https://example.invalid/test'});M.saveBio(doc,'A','Biografia fictícia\\nCom @ e ' + 'é'.repeat(350));M.linkMedia(doc,'A','M1');M.linkMedia(doc,'A','M1');M.linkMedia(doc,'B','M1');M.setPortrait(doc,'A','M1');M.addName(doc,'A','Nome /Alternativo/','apelido');M.addAssociation(doc,'A','B','Testemunha');M.saveMarriage(doc,'F1',d.families[0].events[0].index,{date:'1902',place:'Outro lugar'});
let text=AtlasEdit.serialize(doc);assert(text.includes('2 SOUR @S1@\\n3 PAGE Livro 2'));assert(text.includes('1 NOTE Original preservado'));assert.equal((text.match(/1 OBJE @M1@/g)||[]).length,2);
p=parseAtlasGedcom(text).individuals;d=M.index(AtlasEdit.parse(text),p);
assert.equal(d.tasks.length,1);assert(d.tasks[0].detail.includes('Linha 2 @ '));assert.equal(d.tasks[0].detail,'Linha 1\\nLinha 2 @ '+ 'á'.repeat(300));
assert(d.bios[0].body.includes('Com @ e '));assert.equal(d.identities.get('A').portrait,'M1');assert.equal(d.media[0].people.length,2);assert.equal(d.associations[0].role,'Testemunha');assert(p.A.names.includes('Nome Alternativo'));
assert.equal(d.citations.length,2);assert.equal(d.events.find(x=>x.tag==='MARR').date,'1902');
const key=d.tasks[0].id;let revised=AtlasEdit.parse(text);M.saveTask(revised,'A',key,{...d.tasks[0],status:'Resolvida'});let t=AtlasEdit.serialize(revised);d=M.index(AtlasEdit.parse(t),parseAtlasGedcom(t).individuals);assert.equal(d.tasks[0].status,'Resolvida');assert.equal(d.tasks[0].id,key);
assert(M.csv([['=1+1','texto "exemplo"']]).includes("'=1+1"));
const numbered=fixture.replace('1 NAME Pessoa /A/','1 NAME Pessoa /A/\\n1 REFN 1.B.3\\n1 NOTE FamilySearch ID: ABCD-123');
const nf=AtlasEdit.fields(numbered,'A');assert.equal(nf.bookId,'1.B.3');assert.equal(nf.familySearchId,'ABCD-123');let nd=AtlasEdit.parse(numbered);assert(!AtlasEdit.missingAtlasIds(nd).includes('A'));nf.familySearchId='WXYZ-456';AtlasEdit.updatePerson(nd,'A',nf);const ntext=AtlasEdit.serialize(nd);assert(ntext.includes('1 NOTE FamilySearch ID: WXYZ-456'));assert(!ntext.includes('1 _FSFTID WXYZ-456'));assert(ntext.includes('1 NOTE Original preservado'));
let dem=M.index(AtlasEdit.parse(demo),parseAtlasGedcom(demo).individuals);assert.equal(dem.persons.length,63);assert.equal(dem.families.length,31);assert(dem.events.length>0);assert(dem.graph.size===63);
console.log('Atlas Studio: índices, vínculos, edição preservadora, endogamia, ciclo, exportação e demo aprovados');
`,c);

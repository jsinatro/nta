'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),N=require('../engine');
const ged=(s,v='5.5.1')=>N.parse('0 HEAD\n1 SOUR NEXO_TEST_FIXTICIO\n1 GEDC\n2 VERS '+v+'\n'+(v==='5.5.1'?'2 FORM LINEAGE-LINKED\n1 CHAR UTF-8\n':'')+s.trim()+'\n0 TRLR\n');
const basic=()=>[ged(`0 @I0049@ INDI
1 NAME Lina /Fictícia/
1 _FSFTID DEMO-123
1 SEX F
1 BIRT
2 DATE 1800
1 _LOCAL informação preservada
0 @S1@ SOUR
1 TITL Livro A
1 _URL https://example.invalid/doc`),ged(`0 @I1@ INDI
1 NAME Lina /Fictícia/
1 _FSFTID DEMO-123
1 SEX F
1 BIRT
2 DATE 1801
2 SOUR @S1@
3 PAGE 2
3 DATA
4 TEXT Transcrição inventada
1 FAMC @F1@
1 NOTE Biografia
1 _TEST_EXT dado
0 @I0049@ INDI
1 NAME Pedro /Fictício/
1 FAMS @F1@
0 @I3@ INDI
1 NAME Eva /Fictícia/
1 FAMS @F1@
0 @F1@ FAM
1 HUSB @I0049@
1 WIFE @I3@
1 CHIL @I1@
0 @S1@ SOUR
1 TITL Livro B
1 _URL https://example.invalid/doc
0 @O1@ OBJE
1 FILE foto.jpg`)];
const decision={action:'merge',target:'@I0049@',reason:'Teste fictício, identidade confirmada'};
test('FS sugere, mas não funde sem autorização; nomes semelhantes nunca são fundidos',()=>{const [m,c]=basic(),p=N.suggestions(m,c,N.scope(c,null,'all').people);assert.equal(p.find(x=>x.id==='@I1@').classification,'contraditória');const r=N.simulate(m,c);assert.equal(r.after.people,4);assert.equal(r.errors.length,0);});
test('ID mestre intacto; IDs colidentes remapeados; fontes, citações, notas e extensões preservadas',()=>{const [m,c]=basic(),before=N.serialize(m),r=N.simulate(m,c,{decisions:{'@I1@':decision}});assert.equal(r.after.people,3);assert.equal(r.errors.length,0);assert.equal(N.serialize(m),before);assert.equal(r.mapRows.find(x=>x.original==='@I1@').consolidated,'@I0049@');assert.notEqual(r.mapRows.find(x=>x.original==='@I0049@').consolidated,'@I0049@');const p=N.model(r.doc).people.get('@I0049@');assert.equal(N.val(N.kids(p,'BIRT')[0],'DATE'),'1800');assert.equal(N.val(p,'_TEST_EXT'),'dado');assert.equal(N.val(p,'_LOCAL'),'informação preservada');assert.equal(N.val(p,'NOTE'),'Nexo: divergência BIRT — consultar extensão _NEXO_ALT e relatório da sessão.');assert.match(r.text,/Transcrição inventada/);assert.equal(r.after.sources,2,'URL coincidente não torna duas fontes idênticas');assert.ok(r.divergences.length);assert.equal(N.validate(N.parse(r.text)).length,0);assert.match(r.text,/1 FILE foto.jpg/);});
test('fonte integralmente idêntica consolidada; citações distintas permanecem',()=>{const m=ged('0 @I1@ INDI\n1 NAME A /X/\n1 SOUR @S1@\n2 PAGE 1\n0 @S1@ SOUR\n1 TITL Livro'),c=ged('0 @I2@ INDI\n1 NAME A /X/\n1 SOUR @S9@\n2 PAGE 2\n0 @S9@ SOUR\n1 TITL Livro');const r=N.simulate(m,c,{decisions:{'@I2@':{...decision,target:'@I1@'}}});assert.equal(r.after.sources,1);assert.equal(N.kids(N.model(r.doc).people.get('@I1@'),'SOUR').length,2);assert.equal(r.errors.length,0);});
test('detecta homônimos, irmãos homônimos e reutilização de nomes com datas conflitantes',()=>{const m=ged('0 @I1@ INDI\n1 NAME João /Falso/\n1 BIRT\n2 DATE 1800\n1 DEAT\n2 DATE 1802\n0 @I2@ INDI\n1 NAME João /Falso/\n1 BIRT\n2 DATE 1804'),c=ged('0 @I9@ INDI\n1 NAME João /Falso/\n1 BIRT\n2 DATE 1804');const [p]=N.suggestions(m,c,new Set(['@I9@']));assert.equal(p.candidates.length,2);assert.equal(p.candidates[0].target,'@I2@');assert.equal(p.candidates[1].classification,'contraditória');assert.equal(N.simulate(m,c).after.people,3);});
test('não aceita múltiplos complementares para mesma pessoa mestre',()=>{const [m,c]=basic();assert.throws(()=>N.simulate(m,c,{decisions:{'@I1@':decision,'@I3@':decision}}),/Duas pessoas/);});
test('uniões repetidas aguardam autorização e uniões sucessivas podem permanecer separadas',()=>{const s='0 @I1@ INDI\n1 NAME A /X/\n1 FAMS @F1@\n0 @I2@ INDI\n1 NAME B /Y/\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n1 MARR\n2 DATE 1800',m=ged(s),c=ged(s),decisions=Object.fromEntries(['@I1@','@I2@'].map(x=>[x,{action:'merge',target:x,reason:'Teste'}]));assert.throws(()=>N.simulate(m,c,{decisions}),/Família ainda/);const f={action:'merge',target:'@F1@',reason:'Mesmo relacionamento'};assert.equal(N.simulate(m,c,{decisions,familyDecisions:{'@F1@':f}}).after.families,1);assert.equal(N.simulate(m,c,{decisions,familyDecisions:{'@F1@':{action:'separate',reason:'Relacionamento posterior'}}}).after.families,2);});
test('ciclo bloqueia exportação; repetição de ancestrais não é ciclo',()=>{const m=ged('0 @I1@ INDI\n1 NAME A /X/\n1 FAMS @F1@\n0 @I2@ INDI\n1 NAME B /Y/\n1 FAMC @F1@\n0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@'),c=ged('0 @I3@ INDI\n1 NAME B /Y/\n1 FAMS @F2@\n0 @I4@ INDI\n1 NAME A /X/\n1 FAMC @F2@\n0 @F2@ FAM\n1 HUSB @I3@\n1 CHIL @I4@'),decisions={'@I3@':{...decision,target:'@I2@'},'@I4@':{...decision,target:'@I1@'}};assert.ok(N.simulate(m,c,{decisions}).errors.some(x=>x.type==='Ciclo de ascendência'));const pedigree=ged('0 @I1@ INDI\n1 NAME Ancestral /X/\n1 FAMS @F1@\n0 @I2@ INDI\n1 NAME A /X/\n1 FAMC @F1@\n1 FAMS @F2@\n0 @I3@ INDI\n1 NAME B /X/\n1 FAMC @F1@\n1 FAMS @F2@\n0 @I4@ INDI\n1 NAME Descendente /X/\n1 FAMC @F2@\n0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@\n1 CHIL @I3@\n0 @F2@ FAM\n1 HUSB @I2@\n1 WIFE @I3@\n1 CHIL @I4@');assert.equal(N.validate(pedigree).length,0);});
test('agrupamento artificial novo marcado como não biológico',()=>{const m=ged('0 @I1@ INDI\n1 NAME Maria /X/'),c=ged('0 @I2@ INDI\n1 NAME Maria /X/\n1 FAMC @F1@\n0 @I3@ INDI\n1 NAME Saraivas do Crato\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I3@\n1 CHIL @I2@');const r=N.simulate(m,c,{decisions:{'@I2@':{...decision,target:'@I1@'}}});assert.match(r.text,/_CRIVO_PEDI PESQUISA/);assert.deepEqual(N.model(r.doc).bio.get('@I1@'),[]);assert.equal(r.errors.length,0);});
test('recorte por ascendência exclui irmão; mapa registra IDs excluídos',()=>{const [m,c]=basic(),sc=N.scope(c,'@I0049@','anc',2);assert.equal(sc.people.size,1);const r=N.simulate(m,c,{selected:sc,mode:'anc'});assert.equal(r.after.people,2);assert.equal(r.mapRows.find(x=>x.original==='@I1@').consolidated,'');assert.equal(r.errors.length,0);});
test('GEDCOM 7 mantém esquema complementar e dados; bloqueia versões mistas',()=>{const m=ged('0 @I1@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1800','7.0'),c=ged('0 @I2@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1801\n1 _XYZ conteúdo','7.0');c.roots[0].children.push({tag:'SCHMA',value:'',children:[{tag:'TAG',value:'_XYZ https://example.invalid/xyz',children:[],id:null}],id:null});const r=N.simulate(m,c,{decisions:{'@I2@':{...decision,target:'@I1@'}}});assert.match(r.text,/2 TAG _XYZ https:\/\/example.invalid\/xyz/);assert.match(r.text,/2 TAG _NEXO_ALT/);assert.equal(N.validate(N.parse(r.text)).length,0);assert.throws(()=>N.simulate(m,basic()[1]),/Versões GEDCOM diferentes/);});
test('simulação reproduzível e reversível; opção complementar preserva valor mestre em alternativa',()=>{const [m,c]=basic(),opts={decisions:{'@I1@':decision}},r=N.simulate(m,c,opts),id=r.divergences[0].id,r2=N.simulate(m,c,{...opts,conflictDecisions:{[id]:{action:'complement',reason:'Teste'}}});assert.equal(N.val(N.kids(N.model(r2.doc).people.get('@I0049@'),'BIRT')[0],'DATE'),'1801');assert.match(r2.text,/_NEXO_ALT BIRT\n2 DATE 1800/);assert.equal(N.simulate(m,c,opts).text,r.text);assert.equal(N.csv([['@I0049@','@INX1@']]),'"@I0049@";"@INX1@"\r\n');});
test('Atlas importa resultado preservando ID mestre, biografia, fontes e vínculos',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),[m,c]=basic(),r=N.simulate(m,c,{decisions:{'@I1@':decision}});
 const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'../../atlas-das-linhagens/gedcom.js'),'utf8'),ctx);ctx.ged=r.text;
 const view=vm.runInContext('parseAtlasGedcom(ged)',ctx),p=view.individuals.I0049;assert.ok(p);assert.ok(p.fatherId);assert.ok(p.motherId);assert.ok(p.notes.some(x=>x.text.includes('Biografia')));assert.equal(view.meta.totalIndividuals,r.after.people);
});
test('risco de gemelaridade e reutilização de nome de irmão aparece na evidência',()=>{
 const m=ged('0 @I1@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1800\n1 DEAT\n2 DATE 1801\n1 FAMC @F1@\n0 @I2@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1802\n1 FAMC @F1@\n0 @I3@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1802\n1 FAMC @F1@\n0 @F1@ FAM\n1 CHIL @I1@\n1 CHIL @I2@\n1 CHIL @I3@'),c=ged('0 @I9@ INDI\n1 NAME A /X/\n1 BIRT\n2 DATE 1802');const [p]=N.suggestions(m,c,new Set(['@I9@']));assert.ok(p.candidates.some(x=>x.warnings.some(w=>w.includes('gemelaridade'))));assert.ok(p.candidates.some(x=>x.warnings.some(w=>w.includes('reutilização'))));
});
test('estatísticas não confundem programa de origem no HEAD com citação documental',()=>{const d=ged('0 @I1@ INDI\n1 NAME A /X/\n1 _FSFTID DEMO-123\n1 SOUR @S1@\n2 PAGE 1\n0 @S1@ SOUR\n1 TITL Livro');assert.equal(N.stats(d).citations,1);assert.equal(N.stats(d).fsIds,1);});

'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const ctx=vm.createContext({TextEncoder,TextDecoder,console});
for(const f of ['gedcom.js','editor-model.js','records-model.js','audit-model.js','review-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
const fixture=`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Raiz /Teste/
1 BIRT
2 DATE ABT 1970
2 PLAC Ceará
2 SOUR Documento
1 FAMS @F1@
0 @I2@ INDI
1 NAME Pessoa /Viva/
1 DEAT N
1 FAMC @F1@
0 @I3@ INDI
1 NAME Pessoa /Falecida/
1 DEAT Y
1 BURI
2 DATE 12 JAN 2000
2 PLAC Cemitério
0 @I4@ INDI
1 NAME Hipótese /Teste/
1 FAMC @F2@
2 _CRIVO_PEDI pesquisa
0 @I5@ INDI
1 NAME Pai /Incerto/
1 FAMS @F2@
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @I2@
1 SOUR Documento Familiar
0 @F2@ FAM
1 HUSB @I5@
1 CHIL @I4@
0 TRLR
`;
ctx.raw=fixture;
const r=vm.runInContext("(()=>{const doc=AtlasEdit.parse(raw),people=parseAtlasGedcom(raw).individuals,audit=AtlasAudit.inspect(raw,people);return AtlasReviewModel.inspect(people,doc,AtlasRecords.events(doc),audit,'I1')})()",ctx);
const flags=id=>Array.from(r.rows.find(x=>x.id===id).issues,i=>i.kind);
test('quality counts people and distinguishes unknown dates from death evidence',()=>{assert.equal(r.total,5);assert(!flags('I1').includes('birthDate'));assert(!flags('I2').includes('deathDate'));assert(flags('I3').includes('deathDate'));assert(flags('I3').includes('deathPlace'));assert(!flags('I1').includes('sources'));assert(flags('I2').includes('sources'))});
test('hypothetical relationships do not falsely connect a separate branch',()=>{assert.equal(r.connected,2);assert.equal(r.counts.disconnected,3);assert(!flags('I2').includes('disconnected'));assert(flags('I4').includes('disconnected'));assert(flags('I5').includes('disconnected'))});

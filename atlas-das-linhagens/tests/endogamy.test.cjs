'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const c=vm.createContext({assert,console,crypto:require('node:crypto').webcrypto});
for(const f of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','endogamy-model.js'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',f),'utf8'),c,{filename:f});
vm.runInContext(`
const E=AtlasEndogamyModel;
const eq=(x,y)=>assert(Math.abs(x-y)<1e-12, x+' != '+y);
const nodes=new Map();
function person(id,parents=[],type=parents.length?'birth':'frontier',reason=''){nodes.set(id,{id,parents,type,reason})}
for(const id of ['a','b','x','y','z'])person(id);
person('s1',['a','b']);person('s2',['a','b']);person('half',['a','x']);
person('c1',['s1','x']);person('c2',['s2','y']);
person('child',['c1','c2']);person('inbred',['s1','s2']);
person('next',['inbred','s1']);person('single',['a']);
person('assumed',['a','b'],'assumed');person('desc',['assumed','z']);
person('bad',[],'blocked','Origem contestada');person('descBad',['bad','a']);
person('cycle1',['cycle2','a']);person('cycle2',['cycle1','b']);person('cycleDesc',['cycle1','a']);
const model={nodes,families:new Map()};
let m=E.calculate(model,null,false);
eq(m.pair('a','b').value,0);eq(m.pair('a','s1').value,.25);eq(m.pair('s1','s2').value,.25);
eq(m.pair('s1','half').value,.125);eq(m.pair('c1','c2').value,.0625);eq(m.individual('child').value,.0625);
eq(m.individual('inbred').value,.25);eq(m.pair('inbred','s1').value,.375);eq(m.individual('next').value,.375);
eq(m.pair('single','a').value,.25);assert.equal(m.individual('single').value,null);assert.equal(m.individual('a').value,null);
for(const id of ['assumed','desc','bad','descBad','cycle1','cycle2','cycleDesc'])assert.equal(m.pair(id,'a').value,null);
m=E.calculate(model,['desc','a'],true);eq(m.pair('desc','a').value,.125);assert(m.pair('desc','a').assumed);assert(m.pair('desc','a').unknown);
assert.equal(m.pair('b','x').value,null);
assert.throws(()=>E.calculate({nodes:new Map(Array.from({length:2501},(_,i)=>[String(i),{id:String(i),parents:[],type:'frontier'}]))}),/Limite/);
`,c);
c.fixture=`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @A@ INDI
1 NAME A
0 @B@ INDI
1 NAME B
0 @C@ INDI
1 NAME C
1 FAMC @F1@
2 PEDI birth
0 @D@ INDI
1 NAME D
1 FAMC @F1@
0 @E@ INDI
1 NAME E
1 FAMC @F1@
2 PEDI adopted
0 @G@ INDI
1 NAME G
1 FAMC @F1@
2 PEDI birth
2 STAT disproven
0 @H@ INDI
1 NAME H
1 FAMC @F2@
2 PEDI birth
0 @I@ INDI
1 NAME I
1 FAMC @F1@
1 FAMC @F2@
0 @J@ INDI
1 NAME J
1 FAMC @F3@
2 PEDI birth
0 @F1@ FAM
1 HUSB @A@
1 WIFE @B@
1 CHIL @C@
1 CHIL @D@
1 CHIL @E@
1 CHIL @G@
1 CHIL @I@
1 MARR
0 @F2@ FAM
1 HUSB @A@
1 CHIL @H@
1 CHIL @I@
0 @F3@ FAM
1 HUSB @J@
1 CHIL @J@
0 TRLR
`;
vm.runInContext(`
const doc=AtlasEdit.parse(fixture),data2=E.input(doc),r=E.calculate(data2,null,false);
assert.equal(data2.nodes.get('C').type,'birth');assert.equal(data2.nodes.get('D').type,'assumed');assert.equal(data2.nodes.get('E').type,'nonbiological');
assert(r.blocked.has('G'));assert(r.blocked.has('I'));assert(r.blocked.has('J'));assert.equal(r.individual('H').value,null);
assert.equal(r.pair('C','E').value,0);assert.equal(r.pair('C','D').value,null);
assert.equal(E.calculate(data2,null,true).pair('C','D').value,.25);
assert.equal(E.frontier(data2,'C').families[0].id,'F1');
const d=AtlasStudioModel.index(doc,parseAtlasGedcom(fixture).individuals),net=E.network(d,'C',2);
assert.equal(new Set(net.nodes.map(n=>n.key)).size,net.nodes.length);
assert(net.edges.some(x=>x.role==='child'&&x.to==='p:C'));
assert(net.edges.some(x=>x.role==='parent'&&x.to==='p:A'));
assert(E.network(d,'C',3,3).truncated);
assert.equal(AtlasEdit.serialize(doc),fixture);
`,c);
console.log('Endogamia: φ, F, primos, meios-irmãos, pais ausentes, endogamia anterior, bloqueios, rede e preservação aprovados.');

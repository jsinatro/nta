'use strict';
const assert=require('node:assert/strict'),M=require('../model.js');
const file=`0 HEAD
1 CHAR UTF-8
0 @A@ INDI
1 NAME José /Silva/
1 SEX M
1 BIRT
2 DATE 12 JAN 1900
1 DEAT
2 DATE 10 JAN 1970
0 @B@ INDI
1 NAME Jose /Silva/
1 SEX M
1 BIRT
2 DATE 12 JAN 1930
1 DEAT
2 DATE 11 JAN 1940
0 @C@ INDI
1 NAME Maria /Silva/
1 SEX F
1 BIRT
2 DATE ABT 12 JAN 1932
1 DEAT Y
0 @D@ INDI
1 NAME José /Silva/
1 BIRT
2 DATE 12 JAN 1935
0 @E@ INDI
1 NAME Ana /Silva/
1 BIRT
2 DATE 10 JAN 1950
0 @F@ FAM
1 HUSB @A@
1 CHIL @B@
1 CHIL @C@
1 CHIL @D@
1 CHIL @E@
0 @OUT@ INDI
1 NAME José /Outro/
1 BIRT
2 DATE 12 JAN 1800
0 TRLR`;
const data=M.parse(file),r=M.explore(data,'B',2,{parents:true,spouses:true,siblings:true});
r.found.set('OUT',{id:'OUT',distance:null,generation:-3});
const ids=[...r.found.keys()],flags=M.patterns(data,r.found,ids);
assert.deepEqual(flags.get('B').names[0].others,['A']);assert(flags.get('A').names[0].others.includes('D'));assert.equal(flags.get('OUT').names.length,0);assert.equal(flags.get('OUT').dates.length,0);
assert(flags.get('B').deaths.includes('Óbito aos 9 ano(s) completos'));assert(flags.get('B').deaths.includes('Óbito registrado, sem filhos no arquivo'));assert.equal(flags.get('A').deaths.length,0);assert(flags.get('C').deaths.length===1);assert.equal(flags.get('C').dates.length,0);assert(flags.get('A').dates.some(x=>x.others.some(y=>y.id==='E'&&y.kind==='Nascimento')));
assert.equal(M.ageAtDeath('29 FEB 2000','28 FEB 2018'),17);assert.equal(M.ageAtDeath('29 FEB 1900','28 FEB 1918'),null);assert.equal(M.exactDate('ABT 12 JAN 1900'),null);assert.equal(M.exactDate('JAN 1900'),null);assert.equal(M.exactDate('@#DJULIAN@ 12 JAN 1900'),null);assert.equal(M.ageAtDeath('12 JAN 1900','11 JAN 1900'),null);
const demo=M.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../data/exemplo.ged'),'utf8'));assert.equal(demo.persons.size,64);assert.equal(demo.families.size,31);
assert.deepEqual(M.ageRange('1975','1978'),{min:2,max:3});assert.equal(M.ageRange('ABT 1975','1978'),null);
const df=M.explore(demo,'D1',2,{parents:true,spouses:true,siblings:true}),dm=M.patterns(demo,df.found,[...df.found.keys()]);
assert(dm.get('D1').names.length);assert(dm.get('D1').dates.length);assert(dm.get('D64').deaths.length);
assert.equal(data.persons.get('B').dead,true);assert.equal(data.persons.get('C').dead,true);assert.equal(data.persons.get('D').dead,false);
console.log('PASS: coincidências documentais, gerações, idade completa, datas exatas, exclusão de desconectados, óbito e demo local.');

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const PDF=require('../reports-pdf.js'),brand=require('../reports-brand.js');
const person={id:'1',name:'Álvaro Fictício',birth:[{date:'1900',place:'Barbalha'}],death:[{date:'1980',place:''}],burial:[],dead:true};
const data={type:'gift',root:person,persons:[person],include:true,depth:3,ancestry:[{level:0,columns:[[{p:person,slot:0}],[],[]]}],descendants:[],families:[],alerts:[],warnings:[],reviewed:false,hidden:0};
test('PDF portrait with official image, fonts, page tree and 18 form widgets',()=>{
 const pdf=Buffer.from(PDF.create(data,brand,{generated:'15/12/2026'})).toString('latin1');
 assert.ok(pdf.startsWith('%PDF-1.7'));
 assert.match(pdf,/\/MediaBox \[0 0 595.28 841.89\]/);
 assert.match(pdf,/\/Subtype \/Image/);assert.match(pdf,/\/FontFile2/);
 assert.match(pdf,/\/AcroForm/);assert.equal([...pdf.matchAll(/\/Subtype \/Widget/g)].length,18);
 assert.match(pdf,/\/NeedAppearances false/);
 const start=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(start,start+4),'xref');
 assert.match(pdf,/ENDOGAMIA BARBALHENSE/);assert.match(pdf,/endogamiabarbalhense.com.br/);
});
test('optional forms can be excluded and Unicode is not silently corrupted',()=>{
 const pdf=Buffer.from(PDF.create({...data,form:false},brand)).toString('latin1');
 assert.doesNotMatch(pdf,/\/Subtype \/Widget/);
 assert.throws(()=>PDF.create({...data,root:{...person,name:'名前'}},brand),/caracteres/);
});
test('only people selected by the report model appear in PDF (no hidden individual IDs)',()=>{
 const pdf=Buffer.from(PDF.create(data,brand)).toString('latin1');
 assert.match(pdf,/R001/);assert.doesNotMatch(pdf,/@I1@/);
});

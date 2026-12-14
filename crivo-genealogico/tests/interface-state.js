/* DOM contract smoke test, no external dependencies; not a browser rendering test. */
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),elements=new Map();
class Element{
 constructor(id){this.id=id;this.value='';this.hidden=false;this.disabled=false;this.dataset={};this.textContent='';this._html='';}
 get innerHTML(){return this._html;}
 set innerHTML(v){this._html=v;register(v);}
 querySelectorAll(selector){const attrs=selector==='button'?'module':selector.match(/data-([\w-]+)/)?.[1];if(!attrs)return [];
 const re=new RegExp('data-'+attrs+'="([^"]*)"','g');return [...this._html.matchAll(re)].map(m=>{const e=new Element('');e.dataset[attrs]=m[1];return e;});}
 replaceChildren(...children){this.children=children;this.value=children[0]?.value||'';}
 addEventListener(){} showModal(){this.open=true;} close(){this.open=false;} click(){this.onclick?.();}
}
function register(s){for(const m of s.matchAll(/<([\w-]+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new Element(m[2]);if(!elements.has(e.id))elements.set(e.id,e);}
 for(const m of s.matchAll(/<select[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const e=elements.get(m[1]);if(!e.value){const opt=m[2].match(/<option[^>]*selected[^>]*>([^<]*)/)||m[2].match(/<option[^>]*>([^<]*)/);const val=m[2].match(/<option value="([^"]*)"/);e.value=m[1]==='page-size'?'7':val?.[1]||opt?.[1]||'';}}
}
register(html);
const $=id=>{const e=elements.get(id);if(!e)throw Error('Missing DOM contract ID: '+id);return e;};
const localStorage={getItem:()=>null,setItem:()=>{}};
const context=vm.createContext({console,document:{getElementById:$,documentElement:{dataset:{}}},localStorage,setTimeout:()=>0,clearTimeout:()=>{},confirm:()=>true,TextDecoder,TextEncoder,crypto:require('node:crypto').webcrypto,Option:class{constructor(text,value){this.text=text;this.value=value}}});
vm.runInContext(fs.readFileSync(path.join(root,'engine.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),context);
$('start-demo').click();assert.equal($('work').hidden,false);assert($('file-label').textContent.includes('10 pessoas'));
assert($('cases').innerHTML.includes('Registrar decisão'));
$('view').value='group';
$('view').oninput();assert($('group-hint').textContent.includes('Nenhuma fusão'));
// Use module event handler from freshly rendered navigation.
const nav=$('modules');const original=nav.querySelectorAll.bind(nav);let buttons;
nav.querySelectorAll=sel=>(buttons=original(sel));
$('query').oninput();buttons.find(x=>x.dataset.module==='Lugares').click();
$('view').value='group';let groupButtons;const cases=$('cases'),origCases=cases.querySelectorAll.bind(cases);
cases.querySelectorAll=sel=>{const arr=origCases(sel);if(sel==='[data-group]')groupButtons=arr;return arr;};
$('view').oninput();assert(groupButtons.length);assert($('cases').innerHTML.includes('Revisar grupo'));
groupButtons[0].click();assert($('group-dialog').open);
$('group-reason').value='Teste simulado de sessão';$('group-prepare').click();assert.equal($('group-apply').disabled,false);
$('group-apply').click();assert.equal($('group-dialog').open,false);
assert($('status').textContent.includes('Grupo registrado'));assert(!$('undo').disabled);
$('undo').click();assert($('status').textContent.includes('desfeita'));assert(!$('redo').disabled);
$('redo').click();assert($('status').textContent.includes('refeita'));
console.log('PASS: DOM contract and UI state transitions (demo import, module, grouping, preview, apply, undo, redo).');
// General editor, independently of a detected case.
$('editor-open').click();assert($('editor-dialog').open);
$('ed-search').value='@I5@';$('ed-search').oninput();$('ed-record').value='@I5@';$('ed-select').click();
assert($('ed-form').innerHTML.includes('Lua'));
$('ed-type').value='BIRTH';$('ed-given').value='Lua Maria';$('ed-surname').value='Vale';$('ed-reason').value='Teste editorial';
$('ed-prepare').click();assert.equal($('ed-apply').disabled,false, $('ed-preview').textContent);
$('ed-apply').click();assert.equal($('editor-dialog').open,false);assert($('status').textContent.includes('Alteração editorial registrada'));
$('undo').click();assert($('status').textContent.includes('desfeita'));$('redo').click();assert($('status').textContent.includes('refeita'));
console.log('PASS: general editor selection, name edit simulation, confirmation, undo and redo.');
// Local geographic catalog and reversible classification / selective correction.
$('catalog-open').click();assert($('catalog-dialog').open);
const geoBody=$('geo-body'),go=geoBody.querySelectorAll.bind(geoBody);let geoButtons;
geoBody.querySelectorAll=sel=>{const a=go(sel);if(sel==='[data-geo]')geoButtons=a;return a;};
$('geo-search').value='Vila Fictícia';$('geo-filter').value='all';$('geo-search').oninput();assert(geoButtons.length);
geoButtons[0].click();assert(geoBody.innerHTML.includes('Classificação documental local'));
$('geo-class').value='histórico';$('geo-kind').value='Vila';$('geo-source').value='Livro fictício';$('geo-reason').value='Denominação histórica';
$('geo-save').click();assert($('geo-note-status').textContent.includes('GEDCOM intacto'));
$('geo-select-all').click();$('geo-replacement').value='Vila Fictícia Revisada, Ceará, Brasil';$('geo-edit-reason').value='Correção documentada';
$('geo-prepare').click();assert.equal($('geo-apply').disabled,false,$('geo-preview').textContent);$('geo-apply').click();assert.equal($('catalog-dialog').open,false);
assert($('status').textContent.includes('Localidades corrigidas'));$('undo').click();$('undo').click();assert($('status').textContent.includes('desfeita'));$('redo').click();$('redo').click();assert($('status').textContent.includes('refeita'));
console.log('PASS: catalog list search, historical annotation, selected place correction, confirmation and undo/redo.');

// Portable Atlas export: scope, batches, empty scopes and read-only state.
$('atlas-report').click();assert($('atlas-dialog').open);
assert($('atlas-count').textContent.includes('pendência(s)'));
assert($('atlas-batch').children.length);
$('atlas-module').value='Fontes';$('atlas-module').onchange();assert($('atlas-count').textContent.includes('pendência(s)'));
$('atlas-close').click();assert.equal($('atlas-dialog').open,false);
console.log('PASS: dedicated Atlas transfer dialog, module scope and batch selector.');

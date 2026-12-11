import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import worker from './worker.mjs';
const id='11111111-1111-4111-8111-111111111111', other='22222222-2222-4222-8222-222222222222', token='a'.repeat(64), hash=createHash('sha256').update(token).digest('hex');
const env={DB:{prepare(sql){return {bind(...args){return {async first(){if(sql.includes('FROM sessions s JOIN users'))return args[0]===hash?{id,name:'Teste',email:'teste@example.com',role:'customer',must_change:0,token_hash:hash}:null;if(sql.includes('FROM grants'))return args[0]===id&&args[1]==='atlas'?{ok:1}:null;if(sql.includes('FROM backups WHERE id=')){assert.equal(args[1],id);return null}throw Error('Unexpected query: '+sql)},async all(){if(sql.includes('FROM grants'))return {results:[{tool:'atlas'}]};throw Error('Unexpected query: '+sql)}}}}}},ASSETS:{async fetch(){return new Response('asset')}},VAULT:{async get(){throw Error('Must not reach storage')}}};
function get(path,authenticated=false){return worker.fetch(new Request('https://nta.example'+path,{headers:authenticated?{Cookie:'__Host-nta_session='+token}:{}}),env)}
test('anonymous cannot load tool',async()=>{const r=await get('/atlas-das-linhagens/');assert.equal(r.status,303)});
test('licensed tool asset is allowed',async()=>{assert.equal((await get('/atlas-das-linhagens/gedcom.js',true)).status,200)});
test('unlicensed tool is denied',async()=>{assert.equal((await get('/prisma-genealogico/',true)).status,403)});
test('private backup requires authenticated user and ownership',async()=>{assert.equal((await get('/api/backups/'+other)).status,401);assert.equal((await get('/api/backups/'+other,true)).status,404)});
test('customer denied administrative endpoints',async()=>{assert.equal((await get('/api/admin/users',true)).status,403)});
test('commercial worker does not serve its own source or service worker',async()=>{assert.equal((await get('/comercial/worker.mjs',true)).status,404);assert.equal((await get('/atlas-das-linhagens/sw.js',true)).status,404)});
test('encoded traversal denied',async()=>{assert.equal((await get('/atlas-das-linhagens/%2fprisma-genealogico%2findex.html',true)).status,404)});
test('cross-origin write denied',async()=>{const r=await worker.fetch(new Request('https://nta.example/api/logout',{method:'POST',headers:{Origin:'https://other.example'}}),env);assert.equal(r.status,403)});

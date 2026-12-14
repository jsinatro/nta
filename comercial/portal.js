'use strict';
const $=id=>document.getElementById(id);
const products={atlas:['Atlas','Sua árvore particular.','/atlas-das-linhagens/'],crivo:['Crivo','Audite e revise seu GEDCOM.','/crivo-genealogico/'],nexo:['Nexo','Incorpore novas linhagens com revisão e segurança.','/nexo-genealogico/'],ponte:['Ponte Genealógica','Integração FamilySearch pendente de aprovação.','/ponte-genealogica/']};
function node(t,text,cls){const n=document.createElement(t);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function message(s='',error=false){$('message').textContent=s;$('message').dataset.error=String(error)}
async function api(path,method='GET',data,headers={}){
 const opts={method,credentials:'same-origin',cache:'no-store',headers};
 if(data!==undefined){
  if(data instanceof File){opts.body=data;opts.headers={...headers,'Content-Type':'application/octet-stream'}}
  else{opts.body=JSON.stringify(data);opts.headers={...headers,'Content-Type':'application/json'}}
 }
 const r=await fetch('/api/'+path,opts);const j=await r.json();if(!r.ok)throw Error(j.error||'Operação não concluída.');return j;
}
function submit(id,fn){$(id).addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;message();try{await fn(f)}catch(err){message(err.message,true)}finally{b.disabled=false}})}
function action(label,fn){const b=node('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;message();try{await fn()}catch(e){message(e.message,true)}finally{b.disabled=false}};return b}
function screen(id){for(const x of ['login','password','dashboard'])$(x).hidden=x!==id}
function values(f){return Object.fromEntries(new FormData(f))}
function checks(box,selected=[]){box.replaceChildren();for(const [key,[title]] of Object.entries(products)){const l=node('label'),i=node('input');i.type='checkbox';i.value=key;i.checked=selected.includes(key);l.append(i,document.createTextNode(title));box.append(l)}}
const chosen=box=>[...box.querySelectorAll('input:checked')].map(x=>x.value);
function temporary(pass){$('temporary').hidden=false;$('temporary-value').textContent=pass}
$('hide-temporary').onclick=()=>{$('temporary-value').textContent='';$('temporary').hidden=true};
function theme(v){document.documentElement.dataset.theme=v;$('theme').textContent=v==='dark'?'Modo claro':'Modo escuro';try{localStorage.setItem('nta-theme-v1',v)}catch{}}
try{theme(localStorage.getItem('nta-theme-v1')==='dark'?'dark':'light')}catch{theme('light')}
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
submit('login-form',async f=>{await api('login','POST',values(f));f.reset();await load()});
submit('password-form',async f=>{await api('password','POST',values(f));f.reset();await load();message('Senha alterada. Entre novamente.')});
$('change-password').onclick=()=>screen('password');
$('logout').onclick=async()=>{try{await api('logout','POST',{});location.replace('/')}catch(e){message(e.message,true)}};
function renderCards(tools){const c=$('cards');c.replaceChildren();for(const [key,[title,description,href]] of Object.entries(products)){const t=node('article',undefined,'tool');t.append(node('h2',title),node('p',description));if(tools.includes(key)){const a=node('a','Abrir ferramenta','primary');a.href=href;t.append(a,node('small','Licença sem vencimento'))}else t.append(node('span','Não contratada','locked'));c.append(t)}}
async function loadBackups(){
 const data=await api('backups'),box=$('backups');box.replaceChildren();
 if(!data.backups.length)box.append(node('p','Nenhum backup enviado.'));
 for(const x of data.backups){
  const row=node('div',undefined,'row');row.append(node('strong',x.label),node('small',Math.ceil(x.size/1024)+' KB · '+new Date(x.created_at*1000).toLocaleString('pt-BR')));
  const a=node('a','Baixar');a.href='/api/backups/'+x.id;row.append(a);
  row.append(action('Excluir',async()=>{if(!confirm('Excluir definitivamente este backup da nuvem?'))return;await api('backups/'+x.id,'DELETE');await loadBackups()}));box.append(row);
 }
}
submit('upload-form',async f=>{const file=f.elements.backup.files[0];if(!file||file.size>20*1024*1024)throw Error('Arquivo limitado a 20 MB.');const name=file.name.replace(/[^\x20-\x7e]/g,'_').slice(0,120);await api('backups','POST',file,{'X-Backup-Name':name});f.reset();await loadBackups();message('Backup guardado.')});
async function loadUsers(){
 const data=await api('admin/users'),box=$('users');box.replaceChildren();
 for(const u of data.users){
  const row=node('div',undefined,'row'),c=node('div',undefined,'checks');checks(c,u.tools.split(',').filter(Boolean));
  row.append(node('strong',u.name),node('small',u.email+' · '+(u.active?'Ativo':'Suspenso')+(u.must_change?' · Senha temporária':'')),c);const legacy=u.tools.split(',').filter(k=>k&&!Object.hasOwn(products,k));if(legacy.length)row.append(node('small','Registros de licenças legadas preservados: '+legacy.join(', ')));
  row.append(action('Salvar licenças',async()=>{if(!confirm('Atualizar as licenças deste cliente?'))return;await api('admin/users/'+u.id+'/licenses','POST',{tools:chosen(c)});await loadUsers();message('Licenças atualizadas.')}));
  row.append(action(u.active?'Suspender':'Reativar',async()=>{if(!confirm('Alterar acesso deste cliente?'))return;await api('admin/users/'+u.id+'/status','POST',{active:!u.active});await loadUsers()}));
  row.append(action('Redefinir senha',async()=>{if(!confirm('Revogar sessões e gerar nova senha temporária?'))return;const x=await api('admin/users/'+u.id+'/reset','POST',{});temporary(x.temporaryPassword);await loadUsers()}));
  box.append(row);
 }
}
checks($('new-grants'));
submit('new-user',async f=>{const v=values(f),list=chosen($('new-grants'));if(!list.length)throw Error('Selecione pelo menos uma licença.');const x=await api('admin/users','POST',{name:v.name,email:v.email,orderRef:v.orderRef,tools:list});f.reset();checks($('new-grants'));temporary(x.temporaryPassword);await loadUsers();message('Cliente cadastrado.')});
async function load(){
 const me=await api('me');$('logout').hidden=!me.authenticated;
 if(!me.authenticated){screen('login');return}
 if(me.mustChange){screen('password');return}
 screen('dashboard');$('welcome').textContent='Bem-vindo, '+me.name;$('vault').hidden=!me.tools.includes('atlas');$('admin').hidden=me.role!=='admin';
 renderCards(me.tools);if(me.tools.includes('atlas'))await loadBackups();if(me.role==='admin')await loadUsers();
}
load().catch(e=>{message(e.message,true);screen('login')});

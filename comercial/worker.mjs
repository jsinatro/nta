import { randomBytes, createHash, pbkdf2Sync, timingSafeEqual } from 'node:crypto';
const tools={atlas:'atlas-das-linhagens',crivo:'crivo-genealogico',nexo:'nexo-genealogico',ponte:'ponte-genealogica'};
const TTL=60*60*24*7, MAX_BACKUP=20*1024*1024, MAX_BACKUPS=5, now=()=>Math.floor(Date.now()/1000);
const cookieName='__Host-nta_session';
const token=()=>randomBytes(32).toString('hex');
const digest=s=>createHash('sha256').update(s).digest('hex');
const hashPassword=(password,salt=randomBytes(16).toString('hex'))=>'pbkdf2$600000$'+salt+'$'+pbkdf2Sync(password,Buffer.from(salt,'hex'),600000,32,'sha256').toString('hex');
function verify(password,stored){const [kind,rounds,salt,hash]=stored.split('$');if(kind!=='pbkdf2'||rounds!=='600000'||!/^[0-9a-f]{32}$/.test(salt)||!/^[0-9a-f]{64}$/.test(hash))return false;return timingSafeEqual(Buffer.from(hashPassword(password,salt).split('$')[3],'hex'),Buffer.from(hash,'hex'))}
const dummy='pbkdf2$600000$00000000000000000000000000000000$'+'0'.repeat(64);
const err=(status,message)=>Object.assign(new Error(message),{status});
function email(s){const v=String(s||'').trim().toLowerCase();if(v.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw err(400,'E-mail inválido.');return v}
function password(s){if(typeof s!=='string'||s.length<12||s.length>128)throw err(400,'Use de 12 a 128 caracteres na senha.');return s}
function label(s,max=120){if(typeof s!=='string'||!s.trim()||s.length>max||/[\x00-\x1f]/.test(s))throw err(400,'Texto inválido.');return s.trim()}
function grants(s){if(s==='all')return Object.keys(tools);if(!Array.isArray(s)||s.some(x=>!Object.hasOwn(tools,x)))throw err(400,'Ferramentas inválidas.');return [...new Set(s)]}
function cookie(v,max=TTL){return cookieName+'='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+max}
function secure(r,extra={}){const h=new Headers(r.headers);for(const [k,v] of Object.entries({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()',...extra}))h.set(k,v);return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})}
const json=(data,status=200,headers={})=>secure(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8',...headers}}));
const redirect=path=>secure(new Response(null,{status:303,headers:{Location:path}}));
function sessionToken(req){return (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||''}
const query=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
async function session(req,env){const t=sessionToken(req);if(!/^[a-f0-9]{64}$/.test(t))return null;return query(env,'SELECT u.id,u.email,u.name,u.role,u.must_change,s.token_hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1',digest(t),now()).first()}
async function allowed(env,user,tool){return user.role==='admin'||!!await query(env,'SELECT 1 FROM grants WHERE user_id=? AND tool=?',user.id,tool).first()}
async function access(env,user){if(user.role==='admin')return Object.keys(tools);return (await query(env,'SELECT tool FROM grants WHERE user_id=?',user.id).all()).results.map(x=>x.tool).filter(k=>Object.hasOwn(tools,k))}
function requireUser(u,change=false){if(!u)throw err(401,'Entre na sua conta.');if(u.must_change&&!change)throw err(403,'Altere a senha temporária primeiro.');return u}
function admin(u){requireUser(u);if(u.role!=='admin')throw err(403,'Acesso administrativo necessário.')}
function sameOrigin(req){if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('Sec-Fetch-Site')==='cross-site')throw err(403,'Origem não autorizada.')}
async function body(req){if(!/^application\/json\b/i.test(req.headers.get('Content-Type')||''))throw err(415,'Use JSON.');const len=Number(req.headers.get('Content-Length')||0);if(len>8192)throw err(413,'Requisição muito grande.');const reader=req.body?.getReader();if(!reader)throw err(400,'Corpo ausente.');let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();throw err(413,'Requisição muito grande.')}parts.push(value)}const bytes=new Uint8Array(size);let pos=0;for(const p of parts){bytes.set(p,pos);pos+=p.length}let x;try{x=JSON.parse(new TextDecoder().decode(bytes))}catch{throw err(400,'JSON inválido.')}if(!x||typeof x!=='object'||Array.isArray(x))throw err(400,'Objeto JSON esperado.');return x}
async function rate(env,key,max){const window=Math.floor(now()/900);const row=await query(env,'INSERT INTO login_limits(key,window,attempts) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,window=excluded.window RETURNING attempts',digest(key),window).first();if(row.attempts>max)throw err(429,'Muitas tentativas. Tente novamente em 15 minutos.')}
async function createSession(env,id){const t=token();await query(env,'INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)',digest(t),id,now()+TTL,now()).run();return t}
async function audit(env,actor,action,target){await query(env,'INSERT INTO audit(actor,action,target,at) VALUES(?,?,?,?)',actor,action,target,now()).run()}
function safeTool(path){const segment=path.split('/')[1];return Object.keys(tools).find(k=>tools[k]===segment)}
const validId=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/.test(s);

const syncLimit=20*1024*1024;
const slotKey=(u,slot)=>'atlas-sync/v1/'+u.id+'/'+slot;
const slotInfo=(slot,o)=>({slot,exists:!!o,etag:o?.httpEtag||null,name:o?.customMetadata?.name||'',size:o?.size||0,updated:o?.uploaded?.toISOString()||null});
async function boundedUpload(req,limit){
 const length=Number(req.headers.get('Content-Length'));
 if(!Number.isSafeInteger(length)||length<1||length>limit||!req.body)throw err(413,'Pacote de sincronização limitado a 20 MB.');
 const reader=req.body.getReader(),out=new Uint8Array(length);let pos=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(pos+value.byteLength>length)throw err(413,'Tamanho do pacote excedido.');out.set(value,pos);pos+=value.byteLength}if(pos!==length)throw err(400,'Tamanho incompatível.');return out}finally{try{await reader.cancel()}catch{}}
}
async function syncApi(req,env,path,u){
 requireUser(u);if(!await allowed(env,u,'atlas'))throw err(403,'Licença Atlas necessária.');
 // A stale tab belonging to another logged-in account must never upload to the current account.
 if(req.headers.get('X-NTA-Account')!==u.id)throw err(403,'A sessão mudou. Reabra o Atlas pela sua conta.');
 const method=req.method;
 if(path==='/api/atlas/trees'&&method==='GET'){
  const slots=await Promise.all([1,2,3,4,5].map(async slot=>slotInfo(slot,await env.VAULT.head(slotKey(u,slot)))));
  return json({slots,limit:syncLimit});
 }
 const match=/^\/api\/atlas\/trees\/([1-5])$/.exec(path);if(!match)throw err(404,'Árvore não encontrada.');
 const slot=Number(match[1]),key=slotKey(u,slot);
 if(method==='GET'){
  const condition=req.headers.get('If-None-Match'),options=condition?{onlyIf:new Headers({'If-None-Match':condition})}:undefined;
  const o=await env.VAULT.get(key,options);if(!o)throw err(404,'Nenhuma árvore nesta posição.');
  const headers={'ETag':o.httpEtag,'Content-Type':'application/octet-stream'};
  if(!('body' in o))return secure(new Response(null,{status:304,headers}));
  return secure(new Response(o.body,{headers:{...headers,'Content-Length':String(o.size)}}));
 }
 if(method==='PUT'){
  const match=req.headers.get('If-Match'),none=req.headers.get('If-None-Match');
  if(!((none==='*'&&!match)||(!none&&match&&/^"[a-fA-F0-9]{32}(?:-\d+)?"$/.test(match))))throw err(428,'Informe a versão anterior ou solicite criação sem sobrescrita.');
  if(req.headers.get('Content-Type')!=='application/octet-stream')throw err(415,'Formato de pacote inválido.');
  await rate(env,'atlas-sync:'+u.id,120);
  let name;try{name=label(decodeURIComponent(req.headers.get('X-Atlas-Name')||''),200)}catch{throw err(400,'Nome de coleção inválido.')}
  const bytes=await boundedUpload(req,syncLimit);
  const onlyIf=new Headers(none?{'If-None-Match':'*'}:{'If-Match':match});
  const o=await env.VAULT.put(key,bytes,{onlyIf,httpMetadata:{contentType:'application/octet-stream'},customMetadata:{name}});
  if(!o)throw err(409,'Outra versão foi salva na nuvem. Nenhuma cópia foi sobrescrita.');
  return json(slotInfo(slot,o),200,{'ETag':o.httpEtag});
 }
 throw err(405,'Método não permitido.');
}

async function api(req,env,path,u){const method=req.method;if(!['GET','HEAD'].includes(method))sameOrigin(req);
 if(path==='/api/atlas/trees'||path.startsWith('/api/atlas/trees/'))return syncApi(req,env,path,u);
 if(path==='/api/login'&&method==='POST'){
  const b=await body(req),e=email(b.email);if(typeof b.password!=='string'||b.password.length>128)throw err(400,'Credenciais inválidas.');
  await rate(env,'ip:'+String(req.headers.get('CF-Connecting-IP')||'local'),35);await rate(env,'account:'+e,8);
  const row=await query(env,'SELECT * FROM users WHERE email=?',e).first();const ok=verify(b.password,row?.password_hash||dummy);
  if(!ok||!row?.active)throw err(401,'E-mail ou senha incorretos.');
  const t=await createSession(env,row.id);return json({ok:true,mustChange:!!row.must_change},200,{'Set-Cookie':cookie(t)});
 }
 if(path==='/api/logout'&&method==='POST'){if(u)await query(env,'DELETE FROM sessions WHERE token_hash=?',u.token_hash).run();return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(path==='/api/me'&&method==='GET'){if(!u)return json({authenticated:false});return json({authenticated:true,name:u.name,email:u.email,role:u.role,mustChange:!!u.must_change,tools:u.must_change?[]:await access(env,u)})}
 if(path==='/api/password'&&method==='POST'){requireUser(u,true);const b=await body(req);await rate(env,'password:'+u.id,8);const row=await query(env,'SELECT password_hash FROM users WHERE id=?',u.id).first();if(typeof b.current!=='string'||b.current.length>128||!verify(b.current,row.password_hash))throw err(400,'Senha atual incorreta.');const ph=hashPassword(password(b.password));await env.DB.batch([query(env,'UPDATE users SET password_hash=?,must_change=0 WHERE id=?',ph,u.id),query(env,'DELETE FROM sessions WHERE user_id=?',u.id)]);return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(path.startsWith('/api/admin/')){
  admin(u);
  if(path==='/api/admin/users'&&method==='GET'){const rows=(await query(env,"SELECT u.id,u.email,u.name,u.active,u.must_change,u.created_at,coalesce(group_concat(g.tool),'') AS tools FROM users u LEFT JOIN grants g ON g.user_id=u.id WHERE u.role='customer' GROUP BY u.id ORDER BY u.created_at DESC LIMIT 1000").all()).results;return json({users:rows})}
  if(path==='/api/admin/users'&&method==='POST'){const b=await body(req),e=email(b.email),name=label(b.name),list=grants(b.tools),id=crypto.randomUUID(),temp=randomBytes(18).toString('base64url'),ref=String(b.orderRef||'').slice(0,120);
   if(await query(env,'SELECT id FROM users WHERE email=?',e).first())throw err(409,'Já existe uma conta com este e-mail.');
   await env.DB.batch([query(env,"INSERT INTO users(id,email,name,password_hash,role,active,must_change,created_at) VALUES(?,?,?,?,'customer',1,1,?)",id,e,name,hashPassword(temp),now()),...list.map(k=>query(env,'INSERT INTO grants(user_id,tool,granted_at,order_ref) VALUES(?,?,?,?)',id,k,now(),ref)),query(env,'INSERT INTO audit(actor,action,target,at) VALUES(?,?,?,?)',u.id,'create_customer',id,now())]);return json({id,email:e,temporaryPassword:temp},201)}
  const match=/^\/api\/admin\/users\/([^/]+)\/(licenses|status|reset)$/.exec(path);
  if(match&&method==='POST'){const [,id,action]=match;if(!validId(id)||!await query(env,"SELECT id FROM users WHERE id=? AND role='customer'",id).first())throw err(404,'Cliente não encontrado.');const b=await body(req);
   if(action==='licenses'){const list=grants(b.tools),ref=String(b.orderRef||'').slice(0,120);await env.DB.batch([query(env,"DELETE FROM grants WHERE user_id=? AND tool IN ('atlas','crivo','nexo','ponte')",id),...list.map(k=>query(env,'INSERT INTO grants(user_id,tool,granted_at,order_ref) VALUES(?,?,?,?)',id,k,now(),ref)),query(env,'INSERT INTO audit(actor,action,target,at) VALUES(?,?,?,?)',u.id,'licenses',id,now())]);return json({ok:true})}
   if(action==='status'){if(typeof b.active!=='boolean')throw err(400,'Estado inválido.');await env.DB.batch([query(env,'UPDATE users SET active=? WHERE id=?',b.active?1:0,id),query(env,'DELETE FROM sessions WHERE user_id=?',id),query(env,'INSERT INTO audit(actor,action,target,at) VALUES(?,?,?,?)',u.id,b.active?'reactivate':'suspend',id,now())]);return json({ok:true})}
   const temp=randomBytes(18).toString('base64url');await env.DB.batch([query(env,'UPDATE users SET password_hash=?,must_change=1 WHERE id=?',hashPassword(temp),id),query(env,'DELETE FROM sessions WHERE user_id=?',id),query(env,'INSERT INTO audit(actor,action,target,at) VALUES(?,?,?,?)',u.id,'reset_password',id,now())]);return json({temporaryPassword:temp});
  }
 }
 if(path==='/api/backups'||path.startsWith('/api/backups/')){
  requireUser(u);if(!await allowed(env,u,'atlas'))throw err(403,'Licença Atlas necessária.');
  if(path==='/api/backups'&&method==='GET'){const rows=(await query(env,'SELECT id,label,size,created_at FROM backups WHERE user_id=? ORDER BY created_at DESC',u.id).all()).results;return json({backups:rows})}
  if(path==='/api/backups'&&method==='POST'){
   await rate(env,'upload:'+u.id,15);
   const name=label(req.headers.get('X-Backup-Name')||'backup.nta.json'),length=Number(req.headers.get('Content-Length'));if(!Number.isSafeInteger(length)||length<1||length>MAX_BACKUP||!req.body)throw err(413,'Backup limitado a 20 MB nesta versão.');
   if(req.headers.get('Content-Type')!=='application/octet-stream')throw err(415,'Formato inválido.');
   const id=crypto.randomUUID(),key=u.id+'/'+id;
   const claim=await query(env,'INSERT INTO backups(id,user_id,label,size,created_at) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM backups WHERE user_id=?)<?',id,u.id,name,length,now(),u.id,MAX_BACKUPS).run();
   if(!claim.meta.changes)throw err(409,'Limite de 5 backups. Baixe e exclua um backup anterior.');
   try{const fixed=new FixedLengthStream(length);await Promise.all([req.body.pipeTo(fixed.writable),env.VAULT.put(key,fixed.readable,{httpMetadata:{contentType:'application/octet-stream'}})])}catch(e){await env.VAULT.delete(key).catch(()=>{});await query(env,'DELETE FROM backups WHERE id=? AND user_id=?',id,u.id).run();throw err(400,'Não foi possível armazenar o backup.')}
   return json({id},201);
  }
  const id=path.slice('/api/backups/'.length);
  if(validId(id)){const row=await query(env,'SELECT id,label,size FROM backups WHERE id=? AND user_id=?',id,u.id).first();if(!row)throw err(404,'Backup não encontrado.');const key=u.id+'/'+id;
   if(method==='GET'){const object=await env.VAULT.get(key);if(!object)throw err(404,'Arquivo indisponível.');return secure(new Response(object.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.label),'Content-Length':String(object.size)}}))}
   if(method==='DELETE'){await env.VAULT.delete(key);await query(env,'DELETE FROM backups WHERE id=? AND user_id=?',id,u.id).run();return json({ok:true})}
  }
 }
 throw err(404,'Recurso não encontrado.');
}
async function route(req,env){
 const url=new URL(req.url),path=url.pathname;const u=await session(req,env);
 if(path.startsWith('/api/'))return api(req,env,path,u);
 if(!['GET','HEAD'].includes(req.method))return json({error:'Método não permitido.'},405);
 if(path==='/'||path==='/portal'||path==='/portal/'||['/portal.js','/portal.css','/logo.svg'].includes(path)){const target=path==='/'||path==='/portal'||path==='/portal/'?'/portal.html':path;return secure(await env.ASSETS.fetch(new Request(new URL(target,url),req)))}
 if(/[%\\]/.test(path)||path.includes('//'))throw err(404,'Caminho inválido.');
 if(u&&!u.must_change&&['/nta-header.css','/nta-header.js','/nta-theme.js','/nta-support.css','/nta-return.css','/account-init.js','/atlas-das-linhagens/data/exemplo.ged'].includes(path))return secure(await env.ASSETS.fetch(req));
 // Exact shared code dependencies; these do not grant access to another application.
 if(path==='/crivo-genealogico/engine.js'||path==='/nta-nexo-transfer.js'){
  if(!u||u.must_change)return redirect('/');
  const dependencies=path==='/crivo-genealogico/engine.js'?['atlas','crivo','nexo']:['atlas','nexo'];
  for(const k of dependencies)if(await allowed(env,u,k))return secure(await env.ASSETS.fetch(req));
  return json({error:'Ferramenta não contratada.'},403);
 }
 const tool=safeTool(path);
 if(!tool)return json({error:'Não encontrado.'},404);
 if(!u||u.must_change)return redirect('/');
 if(!await allowed(env,u,tool))return json({error:'Ferramenta não contratada.'},403);
 // Nunca habilitar service workers na edição comercial: cache não deve contornar a sessão.
 if(/\/sw\.js$/i.test(path))return json({error:'Cache offline desativado na edição comercial.'},404);
 if(!new RegExp('^/'+tools[tool]+'(?:/?|/[A-Za-z0-9_-]+\\.(?:html|js|css|svg))$').test(path))throw err(404,'Recurso não encontrado.');
 if(path==='/' + tools[tool])return redirect(path+'/'+url.search);
 const target=path==='/' + tools[tool]+'/'?'/'+tools[tool]+'/index.html':path;
 const asset=await env.ASSETS.fetch(new Request(new URL(target,url),req));if(!asset.ok)return secure(asset);
 if((asset.headers.get('Content-Type')||'').includes('text/html')){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(u.id))throw err(500,'Conta inválida.');
  const rewriter=new HTMLRewriter().on('head',{element(e){e.prepend('<meta name="nta-account" content="'+u.id+'"><script src="/account-init.js"><\/script>',{html:true})}});return secure(rewriter.transform(asset));
 }
 return secure(asset);
}
export default {async fetch(req,env){try{return await route(req,env)}catch(e){return json({error:e.status?e.message:'Erro interno. Tente novamente.'},e.status||500)}},async scheduled(event,env){await env.DB.batch([query(env,'DELETE FROM sessions WHERE expires_at<?',now()),query(env,'DELETE FROM login_limits WHERE window<?',Math.floor(now()/900)-2)])}};

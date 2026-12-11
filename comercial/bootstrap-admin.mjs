import {randomBytes,randomUUID,pbkdf2Sync} from 'node:crypto';
const email=String(process.argv[2]||'').trim().toLowerCase();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254){console.error('Uso: node bootstrap-admin.mjs email@exemplo.com');process.exit(1)}
const pass=randomBytes(24).toString('base64url'),salt=randomBytes(16),hash=pbkdf2Sync(pass,salt,600000,32,'sha256').toString('hex');
const q=s=>"'"+s.replaceAll("'","''")+"'";
const sql="INSERT INTO users(id,email,name,password_hash,role,active,must_change,created_at) VALUES("+[q(randomUUID()),q(email),q('Administrador NTA'),q('pbkdf2$600000$'+salt.toString('hex')+'$'+hash),q('admin'),1,1,Math.floor(Date.now()/1000)].join(',')+")";
console.error('Senha temporária (guarde em local seguro e troque no primeiro acesso): '+pass);
console.log(sql+';');

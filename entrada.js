// Login e ligação com o banco. A chave abaixo é a pública do Supabase: quem protege os dados é o RLS das tabelas cv_.
{
const URL_='https://sjgtriryzpjzmhjcikbk.supabase.co',KEY='sb_publishable_QW9ETmvd-pbHNq0jhrvb1w_MkjededP';
const $=i=>document.getElementById(i);
const sb=supabase.createClient(URL_,KEY,{auth:{storageKey:'connect-valores',detectSessionInUrl:false}});
let ativando=false,aberto=false,fumaca=null;

// mesma interface que app.js usa: collection().limit().onSnapshot() e doc().set/update/delete
const erro=e=>({code:e?.code==='42501'?'invalid_argument':'unavailable',message:e?.message});
let docs=[],ouvinte=null,assin='',vez=0;
const entrega=()=>ouvinte?.({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false}});
async function le(){
 const minha=++vez,{data,error}=await sb.from('cv_clientes').select('id,data,atualizado_em').order('id').limit(1000);
 if(error)throw erro(error);if(minha!==vez)return;
 const a=data.map(x=>x.id+x.atualizado_em).join();if(a===assin&&aberto)return;
 assin=a;aberto=true;docs=data.map(x=>({id:x.id,exists:true,data:()=>x.data}));entrega();
}
const depois=()=>le().catch(()=>{});
const doc=id=>({
 async set(d){const{error}=await sb.from('cv_clientes').insert({id,data:d});if(error)throw erro(error);await depois()},
 async update(d){const{data,error}=await sb.rpc('cv_mesclar',{p_id:id,p_dados:d});if(error)throw erro(error);if(!data)throw{code:'invalid_argument'};await depois()},
 async delete(){const{data,error}=await sb.from('cv_clientes').delete().eq('id',id).select('id');if(error)throw erro(error);if(!data.length)throw{code:'invalid_argument'};await depois()}
});
const db={collection:()=>({limit(){return this},doc,onSnapshot(ok){
 ouvinte=ok;const tenta=()=>le().catch(()=>{if(!aberto)setTimeout(tenta,5000)});tenta();
 setInterval(()=>{if(!document.hidden)depois()},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)depois()});
}})};
const downloads={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};

function tela(primeiro){
 ativando=primeiro;$('et').innerHTML=primeiro?'Primeiro <span>acesso</span>':'Bem-vindo';
 $('es').textContent=primeiro?'Use o código que você recebeu e crie a sua senha, com pelo menos 10 caracteres.':'Entre com a sua conta para acessar o Connect Valores.';
 $('lc').hidden=$('l2').hidden=!primeiro;$('ls').textContent=primeiro?'Crie uma senha':'Senha';$('se').autocomplete=primeiro?'new-password':'current-password';
 $('eb').textContent=primeiro?'Ativar e entrar':'Entrar';$('tr').textContent=primeiro?'Já tenho senha':'Primeiro acesso';$('ee').textContent='';$('se').value=$('s2').value='';mostra(false);$('se').placeholder=primeiro?'Pelo menos 10 caracteres':'Sua senha';
}
function mostra(v){for(const i of['se','s2'])$(i).type=v?'text':'password';$('ver').textContent=v?'Ocultar':'Mostrar';$('ver').setAttribute('aria-pressed',v)}
// abertura: só na tela de login, uma vez por sessão do navegador, e dá para pular
function abertura(){
 let ja=false;try{ja=sessionStorage.getItem('cv-abertura');sessionStorage.setItem('cv-abertura','1')}catch{}
 if(ja||matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 const alt=[44,66,58,92,84,118,132,166],li=[...document.querySelectorAll('#ab li')],tx=['Chamando os clientes…','Separando os boletos…','Conferindo as baixas…','Montando o painel…'];
 $('abb').innerHTML=alt.map((h,i)=>`<rect x="${6+i*42}" y="${189-h}" width="30" height="${h}" rx="5" fill="${i%2?'#3446b8':'#2636a0'}"/>`).join('');
 const col=[...$('abb').children];col.forEach(c=>{c.style.transformBox='fill-box';c.style.transformOrigin='50% 100%'});
 $('ab').hidden=false;
 return new Promise(ok=>{
  const t0=performance.now(),D=2600;let fim=false;
  const acaba=()=>{if(fim)return;fim=true;$('ab').classList.add('fim');setTimeout(()=>$('ab').hidden=true,460);ok()};
  $('ab').onclick=acaba;
  const f=t=>{if(fim)return;const p=Math.min(1,Math.max(0,(t-t0)/D)),s=1-Math.pow(1-p,2);
   col.forEach((c,i)=>{const k=Math.min(1,Math.max(0,s*1.7-i*.1));c.style.transform=`scaleY(${1-Math.pow(1-k,3)})`});
   $('abl').style.strokeDashoffset=1.1-1.1*Math.min(1,Math.max(0,(s-.25)/.65));$('aba').style.opacity=s>.88?1:0;
   document.querySelector('#trilho i').style.transform=`scaleX(${s})`;$('abn').textContent=Math.round(s*100)+'%';
   const n=Math.min(3,Math.floor(s*4));$('abt').textContent=tx[n];li.forEach((x,i)=>x.classList.toggle('on',i<=n));
   p<1?requestAnimationFrame(f):setTimeout(acaba,220)};
  requestAnimationFrame(f)});
}
async function login(aviso=''){
 $('msg').hidden=true;
 if($('ent').hidden){tela(false);await abertura();$('ent').hidden=false;$('fe').classList.add('sobe');$('marca').classList.add('sobe');
  fumaca??=criarFumaca($('fum'),$('logo'),{ponto:{x:.558,y:.02}});setTimeout(()=>fumaca.rajada(12),350)}
 $('ee').textContent=aviso;
}
async function abre(){
 const{data,error}=await sb.from('cv_acessos').select('user_id').limit(1);
 if(error)return login('Não foi possível conectar. Tente de novo em instantes.');
 if(!data.length){await sb.auth.signOut({scope:'local'});return login('Esta conta ainda não foi liberada. Use Primeiro acesso com o seu código.')}
 if(fumaca){fumaca.rajada(26);await new Promise(r=>setTimeout(r,650));fumaca.parar()}
 $('ent').hidden=true;$('topo').hidden=$('msg').hidden=$('novo').hidden=$('sair').hidden=false;document.querySelector('nav').hidden=false;
 window.claude={use:async n=>n==='db'?db:n==='downloads'?downloads:null};
 const s=document.createElement('script');s.src='app.js?v=9c8fec27';document.body.append(s);
}
$('tr').addEventListener('click',()=>tela(!ativando));
$('ver').addEventListener('click',()=>mostra($('se').type==='password'));
$('marca').addEventListener('click',()=>fumaca?.rajada());
$('fe').addEventListener('submit',async e=>{
 e.preventDefault();const email=$('em').value.trim().toLowerCase(),senha=$('se').value,diz=t=>$('ee').textContent=t;diz('');
 if(!email||!senha)return diz('Preencha o e-mail e a senha.');
 if(ativando){if(!$('co').value.trim())return diz('Informe o código de ativação.');if(senha.length<10)return diz('A senha precisa ter pelo menos 10 caracteres.');if(senha!==$('s2').value)return diz('As senhas não são iguais.')}
 $('eb').disabled=true;$('eb').textContent='Entrando…';
 try{
  if(ativando){
   const r=await fetch(URL_+'/functions/v1/cv-ativar',{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({email,codigo:$('co').value,senha})});
   if(!r.ok){const x=await r.json().catch(()=>({}));return diz(x.erro==='codigo'?'Código inválido, vencido ou já usado para esse e-mail.':x.erro==='senha'?'Escolha uma senha mais forte, com 10 a 72 caracteres.':'Não foi possível ativar agora. Tente de novo.')}
   $('co').value='';
  }
  const{error}=await sb.auth.signInWithPassword({email,password:senha});
  if(error)return diz(error.status===400?'E-mail ou senha incorretos.':'Não foi possível entrar agora. Tente de novo.');
  $('se').value=$('s2').value='';await abre();
 }catch{diz('Sem conexão. Tente de novo.')}finally{$('eb').disabled=false;$('eb').textContent=ativando?'Ativar e entrar':'Entrar'}
});
$('sair').addEventListener('click',async()=>{await sb.auth.signOut({scope:'local'});location.reload()});
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&aberto)location.reload()});
sb.auth.getSession().then(({data})=>data.session?abre():login(),()=>login());
}

// Login e ligação com o banco. A chave abaixo é a pública do Supabase: quem protege os dados é o RLS das tabelas cv_.
{
const URL_='https://sjgtriryzpjzmhjcikbk.supabase.co',KEY='sb_publishable_QW9ETmvd-pbHNq0jhrvb1w_MkjededP';
const $=i=>document.getElementById(i);
const sb=supabase.createClient(URL_,KEY,{auth:{storageKey:'connect-valores',detectSessionInUrl:false}});
let ativando=false,aberto=false;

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
 ativando=primeiro;$('et').innerHTML=primeiro?'Primeiro <b>acesso</b>':'Connect <b>Valores</b>';
 $('es').textContent=primeiro?'Use o código que você recebeu e crie a sua senha, com pelo menos 10 caracteres.':'Entre para acompanhar os recebimentos da Academy.';
 $('lc').hidden=$('l2').hidden=!primeiro;$('ls').textContent=primeiro?'Crie uma senha':'Senha';$('se').autocomplete=primeiro?'new-password':'current-password';
 $('eb').textContent=primeiro?'Ativar e entrar':'Entrar';$('tr').textContent=primeiro?'Já tenho senha':'Primeiro acesso';$('ee').textContent='';$('se').value=$('s2').value='';mostra(false);$('se').placeholder=primeiro?'Nova senha':'Sua senha';
}
function mostra(v){for(const i of['se','s2'])$(i).type=v?'text':'password';$('ver').textContent=v?'Ocultar':'Mostrar';$('ver').setAttribute('aria-pressed',v)}
// abertura curta: a logo se forma no centro, vai para o lugar e o formulário aparece. Uma vez por sessão.
async function abertura(){
 const suave='cubic-bezier(.16,1,.3,1)',logo=$('logo'),r=logo.getBoundingClientRect(),z=Math.min(1.25,innerWidth*.82/r.width);
 const dx=innerWidth/2-(r.left+r.width/2),dy=innerHeight/2-(r.top+r.height/2),fim=[];
 logo.querySelectorAll('.l1 path').forEach((p,i)=>fim.push(p.animate([{transform:'translateY(118px)'},{transform:'none'}],{duration:850,delay:120+i*50,easing:suave,fill:'backwards'})));
 logo.querySelectorAll('.l2 path').forEach((p,i)=>fim.push(p.animate([{opacity:0},{opacity:1}],{duration:450,delay:700+i*45,easing:'ease-out',fill:'backwards'})));
 const centro=`translate(${dx}px,${dy}px) scale(${z})`;
 fim.push(logo.animate([{transform:centro},{transform:'none'}],{duration:750,delay:1350,easing:'cubic-bezier(.65,0,.2,1)',fill:'backwards'}));
 const surge=[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}];
 fim.push(document.querySelector('#marca p').animate(surge,{duration:500,delay:1850,easing:suave,fill:'backwards'}),$('fe').animate(surge,{duration:600,delay:1750,easing:suave,fill:'backwards'}));
  // clique ou tecla pula direto para o fim
 const pula=()=>fim.forEach(a=>a.finish());addEventListener('pointerdown',pula);addEventListener('keydown',pula);
 await Promise.allSettled(fim.map(a=>a.finished));removeEventListener('pointerdown',pula);removeEventListener('keydown',pula);
}
async function login(aviso=''){
 $('msg').hidden=true;
 if($('ent').hidden){
  let ja=false;try{ja=sessionStorage.getItem('cv-abertura3');sessionStorage.setItem('cv-abertura3','1')}catch{}
  tela(false);$('ent').hidden=false;
  if(!ja&&!matchMedia('(prefers-reduced-motion: reduce)').matches)await abertura();
 }
 $('ee').textContent=aviso;
}
async function abre(){
 const{data,error}=await sb.from('cv_acessos').select('user_id').limit(1);
 if(error)return login('Não foi possível conectar. Tente de novo em instantes.');
 if(!data.length){await sb.auth.signOut({scope:'local'});return login('Esta conta ainda não foi liberada. Use Primeiro acesso com o seu código.')}
 if(!$('ent').hidden){$('ent').classList.add('sai');await new Promise(r=>setTimeout(r,280))}
 $('ent').hidden=true;$('topo').hidden=$('msg').hidden=$('novo').hidden=$('sair').hidden=false;document.querySelector('nav').hidden=false;
 window.claude={use:async n=>n==='db'?db:n==='downloads'?downloads:null};
 const s=document.createElement('script');s.src='app.js?v=9c8fec27';document.body.append(s);
}
$('tr').addEventListener('click',()=>tela(!ativando));
$('ver').addEventListener('click',()=>mostra($('se').type==='password'));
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

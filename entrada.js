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
// abertura: o alvo se forma, a flecha acerta, o azul toma a tela e a logo se completa em volta do alvo.
// Toca sempre que a página carrega; clique ou tecla pula. direto = já está logado: termina na logo e abre o painel.
const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
async function abertura(direto){
 const logo=$('logo'),um=q=>logo.querySelector(q),r=logo.getBoundingClientRect(),u=r.width/520,fim=[];
 const sai='cubic-bezier(.16,1,.3,1)',vai='cubic-bezier(.7,0,.2,1)';
 const an=(el,q,delay,duration,easing=sai)=>{const a=el.animate(q,{duration,delay,easing,fill:'backwards'});fim.push(a);return a};
 // câmera: k = escala, (x,y) = ponto da logo que fica no centro da tela, em unidades do desenho
 const cx=(innerWidth/2-r.left)/u,cy=(innerHeight/2-r.top)/u,cam=(k,x,y)=>`translate(${cx-x*k}px,${cy-y*k}px) scale(${k})`;
 const k1=Math.min(innerWidth*.62,innerHeight*.5)/(88*u),k2=Math.min(innerWidth*.84,820)/(520*u);
 $('am').hidden=$('az').hidden=false;
 an(um('.a1'),[{transform:'rotate(-200deg) scale(.7)',opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],0,850);
 an(um('.a2'),[{transform:'rotate(220deg) scale(.4)',opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],110,800);
 an(um('.fl'),[{transform:'translate(190px,-190px)'},{transform:'none'}],560,340,'cubic-bezier(.6,0,.9,.5)');
 const B=900; // instante do impacto
 an(um('.alvo'),[{transform:'none'},{transform:'scale(1.07)',offset:.3},{transform:'none'}],B,420,'ease-out');
 an(logo,[{fill:'#0a1254'},{fill:'#f6c752'}],B,1,'linear');
 an($('az'),[{transform:'scale(0)'},{transform:'scale(0)',offset:.001},{transform:`scale(${68*u*k1/(Math.max(innerWidth,innerHeight)*.75)})`,offset:.002,easing:'cubic-bezier(.45,0,.15,1)'},{transform:'scale(1)'}],B,720,'linear').effect.updateTiming({easing:'linear'});
 if(direto)fim.push($('cam').animate([{transform:cam(k1,130.4,65.8)},{transform:cam(k2,260,78)}],{duration:780,delay:B+180,easing:vai,fill:'both'}));
 else fim.push($('cam').animate([{transform:cam(k1,130.4,65.8),easing:vai},{transform:cam(k2,260,78),offset:.38,easing:'linear'},{transform:cam(k2,260,78),offset:.68,easing:vai},{transform:'none'}],{duration:2050,delay:B+180,fill:'backwards'}));
 logo.querySelectorAll('.le').forEach(p=>{const d=p.dataset.x-130.4;an(p,[{transform:`translateX(${-d*.45}px)`,opacity:0},{transform:'none',opacity:1}],B+480+Math.abs(d)*.55,700)});
 an(um('.seta'),[{transform:'translateY(116px)'},{transform:'none'}],B+720,750);
 logo.querySelectorAll('.ac').forEach(p=>an(p,[{transform:`translateX(${(p.dataset.x-260)*.4}px)`,opacity:0},{transform:'none',opacity:1}],B+950,700));
 if(!direto){const surge=[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}];
 an(document.querySelector('#marca p'),surge,B+2000,600);an($('fe'),surge,B+1900,650)}
 // as camadas de cor saem assim que o azul cobre tudo
 const limpa=()=>$('am').hidden=true;fim.find(a=>a.effect.target===$('az')).finished.then(()=>{limpa();fim.push($('az').animate([{opacity:1},{opacity:0}],{duration:500,fill:'forwards'}))},limpa);
 const pula=()=>fim.forEach(a=>a.finish());addEventListener('pointerdown',pula);addEventListener('keydown',pula);
 await Promise.allSettled(fim.map(a=>a.finished));$('am').hidden=$('az').hidden=true;removeEventListener('pointerdown',pula);removeEventListener('keydown',pula);
}
async function login(aviso='',anima=true){
 $('msg').hidden=true;
 if($('ent').hidden){
  tela(false);$('ent').hidden=false;
  if(anima&&!calmo)await abertura();
 }
 $('ee').textContent=aviso;
}
async function abre(intro){
 const ent=$('ent'),{data,error}=await sb.from('cv_acessos').select('user_id').limit(1);
 if(error||!data.length){
  if(!error)await sb.auth.signOut({scope:'local'});
  if(intro){await intro;ent.hidden=true;ent.classList.remove('direto');$('logo').getAnimations({subtree:true}).forEach(a=>a.cancel())}
  return login(error?'Não foi possível conectar. Tente de novo em instantes.':'Esta conta ainda não foi liberada. Use Primeiro acesso com o seu código.',false);
 }
 const some=async()=>{if(!ent.hidden){ent.classList.add('sai');await new Promise(r=>setTimeout(r,280));ent.hidden=true}};
 if(!intro)await some();
 $('topo').hidden=$('msg').hidden=$('novo').hidden=$('sair').hidden=false;document.querySelector('nav').hidden=false;
 window.claude={use:async n=>n==='db'?db:n==='downloads'?downloads:null};
 const s=document.createElement('script');s.src='app.js?v=c45ae1bd';document.body.append(s);
 // os boletos carregam por trás enquanto a abertura toca
 if(intro){await intro;await some()}
}
function direto(){if(calmo)return abre();$('ent').classList.add('direto');$('ent').hidden=false;return abre(abertura(true))}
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
sb.auth.getSession().then(({data})=>data.session?direto():login(),()=>login());
}

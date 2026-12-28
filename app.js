// Connect Valores: telas e regras. Os dados chegam por entrada.js (Supabase).
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),r2=v=>Math.round(v*100)/100;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),hoje=()=>iso(new Date());
const D=s=>s?String(s).split('-').reverse().join('/'):'',dt=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c)};
const dias=(a,b)=>Math.round((dt(b)-dt(a))/864e5);
const M=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],mm=k=>M[k.slice(5)-1]+' de '+k.slice(0,4);
const FORMAS=['Boleto','Pix','Cartão','Transferência','Dinheiro'];
const num=s=>{s=String(s??'').replace(/[^\d.,-]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return s===''?NaN:r2(+s)};
const nv=v=>v==null||v===''?'':(+v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const plural=(n,a,b)=>n+' '+(n===1?a:b);
// boleto que vence sábado ou domingo pode ser pago na segunda
const limite=v=>{const d=dt(v),w=d.getDay();if(w===6)d.setDate(d.getDate()+2);if(w===0)d.setDate(d.getDate()+1);return iso(d)};
const addM=(s,n)=>{const d=dt(s),x=new Date(d.getFullYear(),d.getMonth()+n+1,0);return iso(new Date(x.getFullYear(),x.getMonth(),Math.min(d.getDate(),x.getDate())))};

let db=null,dl=null,docs=[],B=[],C=[],P=[],sel=new Set(),show=60,dlg=null,tt;
const S={tab:'painel',ano:'',mes:'',fs:'aberto'};

function calc(){
 const h=hoje();B=[];C=[];P=[];
 for(const d of docs){
  const c={...d.data(),id:d.id};c.bs=[];
  for(const[k,p]of Object.entries(c.parcelas||{})){
   if(!p||!p.venc)continue;
   const pg=Object.entries(p.pg||{}).filter(([,x])=>x).map(([id,x])=>({...x,id}));
   const rec=r2(pg.reduce((s,x)=>s+(+x.v||0),0)),quit=pg.some(x=>x.q),valor=+p.valor||0;
   const canc=!!p.canc||(c.status==='cancelado'&&!rec);
   const saldo=canc||c.status==='cancelado'||quit?0:Math.max(0,r2(valor-rec)),venc=saldo>0&&limite(p.venc)<h;
   const st=canc?'cancelado':saldo===0?'pago':venc?'vencido':rec?'parcial':'aberto';
   const b={...p,k,c,key:c.id+'|'+k,valor,rec,saldo,venceu:venc,st,pgs:pg,mes:p.venc.slice(0,7),prev:canc?0:valor};
   c.bs.push(b);B.push(b);for(const x of pg)P.push({...x,b});
  }
  c.bs.sort((a,b)=>a.venc<b.venc?-1:a.venc>b.venc?1:0);c.bs.forEach((b,i)=>b.i=i+1);
  for(const f of['prev','rec','saldo'])c[f]=r2(c.bs.reduce((s,b)=>s+b[f],0));
  c.venc=r2(c.bs.reduce((s,b)=>s+(b.venceu?b.saldo:0),0));C.push(c);
 }
 C.sort((a,b)=>norm(a.nome)<norm(b.nome)?-1:1);
 const o=new Map(C.map((c,i)=>[c.id,i]));
 B.sort((a,b)=>a.venc<b.venc?-1:a.venc>b.venc?1:o.get(a.c.id)-o.get(b.c.id));
 P.sort((a,b)=>a.d>b.d?-1:a.d<b.d?1:a.id>b.id?-1:1);
 for(const k of sel){const b=B.find(b=>b.key===k);if(!b||!b.saldo)sel.delete(k)}
}
const tot=(l,f)=>r2(l.reduce((s,b)=>s+b[f],0)),NOME={aberto:'Em aberto',vencido:'Vencido',parcial:'Parcial',pago:'Pago',cancelado:'Cancelado'},tag=st=>`<span class="t ${st}">${NOME[st]}</span>`;
const quando=b=>{const n=dias(hoje(),b.venc);return b.venceu?plural(-n,'dia','dias')+' em atraso':n===0?'vence hoje':n<0?'vencimento no fim de semana':'vence em '+plural(n,'dia','dias')};
function opts(el,list,v){const h=list.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('');if(el._h!==h){el.innerHTML=h;el._h=h}el.value=v??'';if(el.selectedIndex<0)el.selectedIndex=0}

function painel(){
 const h=hoje(),ab=B.filter(b=>b.saldo),ve=ab.filter(b=>b.venceu),px=ab.filter(b=>!b.venceu),s7=px.filter(b=>dias(h,b.venc)<=7),s=tot(ab,'saldo'),sv=tot(ve,'saldo'),rc=tot(B,'rec');
 $('tit').textContent=!B.length?'Cadastre o primeiro cliente para começar':ve.length?R(sv)+' em atraso para cobrar':s?'Nenhum boleto em atraso':'Tudo recebido';
 $('sub').textContent=!B.length?'As parcelas são geradas na hora do cadastro.':'Posição em '+D(h)+'. '+(px.length?'Próximo vencimento em '+D(px[0].venc)+', com '+plural(px.filter(b=>b.venc===px[0].venc).length,'boleto','boletos')+'.':'');
 $('kpi').innerHTML=[['Carteira total',tot(B,'prev'),plural(B.filter(b=>b.st!=='cancelado').length,'boleto','boletos'),'todos'],['Já recebido',rc,plural(B.filter(b=>b.st==='pago').length,'boleto pago','boletos pagos'),'pago'],['Em aberto',s,s7.length?R(tot(s7,'saldo'))+' em 7 dias':'nada nos próximos 7 dias','aberto'],['Vencido',sv,plural(ve.length,'boleto','boletos'),'vencido']].map(x=>`<button data-a="ir" data-s="${x[3]}"><small>${x[0]}</small><b class="n">${R(x[1])}</b><small>${x[2]}</small></button>`).join('');
 const anos=[...new Set(B.map(b=>b.venc.slice(0,4)))].sort();if(!anos.length)anos.push(h.slice(0,4));
 if(!anos.includes(S.ano))S.ano=anos.find(a=>B.some(b=>b.saldo&&b.venc.startsWith(a)))||anos.at(-1);
 opts($('ano'),anos.map(a=>[a,a]),S.ano);
 const ms=M.map((n,i)=>{const k=S.ano+'-'+String(i+1).padStart(2,'0'),l=B.filter(b=>b.mes===k);return{k,n,l,p:tot(l,'prev'),r:tot(l,'rec'),v:tot(l.filter(b=>b.venceu),'saldo'),a:tot(l.filter(b=>!b.venceu),'saldo')}});
 const mx=Math.max(1,...ms.map(m=>m.r+m.v+m.a));if(!ms.some(m=>m.k===S.mes))S.mes=(ms.find(m=>m.a+m.v)||ms[0]).k;
 $('cols').innerHTML=ms.map(m=>{const t=m.r+m.v+m.a,z=(v,c)=>v?`<i style="height:${v/mx*82}%;background:${c}"></i>`:'';return`<button data-a="mes" data-k="${m.k}" aria-pressed="${m.k===S.mes}" aria-label="${m.n}: ${R(t)}"><div class="bar"><em>${t?(t/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':''}</em>${z(m.v,'#ff8078')}${z(m.a,'#8fb0ff')}${z(m.r,'#5fd89a')}</div>${m.n.slice(0,3)}</button>`}).join('');
 const m=ms.find(m=>m.k===S.mes);
 $('mes').innerHTML=`<b>${m.n}</b><span>Previsto <b class="n">${R(m.p)}</b></span><span>Recebido <b class="n">${R(m.r)}</b></span><span>Em aberto <b class="n">${R(m.a)}</b></span><span>Vencido <b class="n">${R(m.v)}</b></span>${m.l.length?`<button class="b s p" data-a="irmes" data-k="${m.k}">Ver ${plural(m.l.length,'boleto','boletos')}</button>`:''}`;
 const li=(b,c)=>`<div class="li"><div><strong>${esc(b.c.nome)}</strong><span class="m">${D(b.venc)}, ${quando(b)}</span></div><b class="n" style="font-weight:600">${R(b.saldo)}</b>${c?`<button class="b s" data-a="copiar" data-k="${esc(b.key)}">Copiar cobrança</button>`:''}<button class="b s p" data-a="baixa" data-k="${esc(b.key)}">Baixar</button></div>`;
 $('cob').innerHTML=ve.length?ve.slice(0,8).map(b=>li(b,1)).join('')+(ve.length>8?`<p style="margin-top:12px"><button class="b" data-a="ir" data-s="vencido">Ver os ${ve.length} vencidos</button></p>`:''):'<div class="emp">Ninguém em atraso. Quando um boleto vencer sem baixa, ele aparece aqui com a mensagem de cobrança pronta.</div>';
 $('prox').innerHTML=px.length?px.slice(0,8).map(b=>li(b)).join('')+(px.length>8?`<p style="margin-top:12px"><button class="b" data-a="ir" data-s="aberto">Ver todos em aberto</button></p>`:''):'<div class="emp">Nenhum vencimento pela frente.</div>';
}
const noF=(b,s)=>s==='todos'||(s==='aberto'?b.saldo>0:s==='parcial'?b.rec>0&&b.saldo>0:b.st===s);
function filtB(st){const q=norm($('qb').value.trim()),qd=q.replace(/\D/g,''),m=$('fm').value;return B.filter(b=>(!m||b.mes===m)&&(!st||noF(b,st))&&(!q||norm([b.c.nome,b.doc,b.nosso,b.pagador,b.c.cnpj].join(' ')).includes(q)||(qd.length>3&&String(b.c.cnpj||'').replace(/\D/g,'').includes(qd))))}
function boletos(){
 opts($('fm'),[['','Todos os meses'],...[...new Set(B.map(b=>b.mes))].map(k=>[k,mm(k)])],$('fm').value);
 $('fs').innerHTML=[['aberto','A receber'],['vencido','Vencidos'],['parcial','Parciais'],['pago','Pagos'],['cancelado','Cancelados'],['todos','Todos']].map(([k,n])=>`<button data-a="fs" data-s="${k}" aria-pressed="${S.fs===k}">${n} (${filtB(k).length})</button>`).join('');
 const l=filtB(S.fs),o=$('fo').value;if(o==='c')l.sort((a,b)=>norm(a.c.nome)<norm(b.c.nome)?-1:norm(a.c.nome)>norm(b.c.nome)?1:a.venc<b.venc?-1:1);if(o==='s')l.sort((a,b)=>b.saldo-a.saldo);
 $('sb').innerHTML=`<span><b>${plural(l.length,'boleto','boletos')}</b></span><span>Valor <b class="n">${R(tot(l,'valor'))}</b></span><span>Recebido <b class="n">${R(tot(l,'rec'))}</b></span><span>Em aberto <b class="n">${R(tot(l,'saldo'))}</b></span>`;
 $('tb').innerHTML=l.length?`<table class="tb"><thead><tr><th></th><th>Cliente</th><th>Vencimento</th><th class="r">Valor</th><th class="r">Em aberto</th><th>Situação</th><th></th></tr></thead><tbody>${l.slice(0,show).map(b=>`<tr class="${sel.has(b.key)?'sel':''}"><td class="c0">${b.saldo?`<input type="checkbox" data-sel="${esc(b.key)}" ${sel.has(b.key)?'checked':''} aria-label="Selecionar boleto de ${esc(b.c.nome)}">`:''}</td><td class="c1"><strong>${esc(b.c.nome)}</strong><span class="m">Parcela ${b.i} de ${b.c.bs.length}${b.doc?', nº '+esc(b.doc):''}</span></td><td><span class="n">${D(b.venc)}</span>${b.saldo?`<br><span class="m">${quando(b)}</span>`:''}</td><td class="r n">${R(b.valor)}</td><td class="r n hs">${R(b.saldo)}</td><td>${tag(b.st)}</td><td class="ac">${b.saldo?`<button class="b s p" data-a="baixa" data-k="${esc(b.key)}">Baixar</button> `:''}<button class="b s" data-a="det" data-k="${esc(b.key)}">Detalhes</button></td></tr>`).join('')}</tbody></table>${l.length>show?`<p style="margin-top:14px"><button class="b" data-a="mais">Mostrar mais ${Math.min(60,l.length-show)} de ${l.length-show}</button></p>`:''}`:'<div class="emp">Nenhum boleto com esse filtro.</div>';
 lote();
}
function lote(){const l=B.filter(b=>sel.has(b.key));$('lote').hidden=!l.length;$('lote').innerHTML=l.length?`<span><b>${plural(l.length,'selecionado','selecionados')}</b>, ${R(tot(l,'saldo'))}</span><button class="b s" data-a="limpa">Limpar</button><button class="b s p" data-a="bxlote">Baixar selecionados</button>`:''}
function filtP(){const q=norm($('qp').value.trim()),m=$('pm').value,f=$('pf').value;return P.filter(p=>(!m||p.d.startsWith(m))&&(!f||p.f===f)&&(!q||norm(p.b.c.nome).includes(q)))}
function pagamentos(){
 const ms=[...new Set(P.map(p=>p.d.slice(0,7)))].sort().reverse();
 opts($('pm'),[['','Todos os meses'],...ms.map(k=>[k,mm(k)])],$('pm').value);opts($('pf'),[['','Todas as formas'],...FORMAS.map(f=>[f,f])],$('pf').value);
 if(!P.length){$('tp').innerHTML='<div class="emp"><h3>Nenhum pagamento registrado ainda</h3><p>Dê baixa em um boleto e o resumo por mês e por forma de pagamento aparece aqui.</p><p style="margin-top:12px"><button class="b p" data-a="ir" data-s="aberto">Ir para os boletos</button></p></div>';return}
 const l=filtP(),t=r2(l.reduce((s,p)=>s+p.v,0)),gr=f=>{const o={};l.forEach(p=>{const k=f(p);o[k]=o[k]||{v:0,n:0};o[k].v+=p.v;o[k].n++});return o},
 bars=(o,ks,nm)=>{const mx=Math.max(...ks.map(k=>o[k].v),1);return ks.map(k=>`<div style="margin-top:14px"><div class="two2"><span>${esc(nm(k))} <span class="m">(${o[k].n})</span></span><b class="n" style="font-weight:600">${R(o[k].v)}</b></div><div class="pr"><i style="width:${o[k].v/mx*100}%"></i></div></div>`).join('')};
 const gm=gr(p=>p.d.slice(0,7)),gf=gr(p=>p.f||'Não informada');
 $('tp').innerHTML=`<div class="sum"><span>Total recebido <b class="n" style="font-size:24px">${R(t)}</b></span><span><b>${plural(l.length,'pagamento','pagamentos')}</b></span></div>`+(l.length?`<div class="two" style="padding-block:14px 28px"><div><h3>Por mês em que o dinheiro entrou</h3>${bars(gm,Object.keys(gm).sort().reverse(),mm)}</div><div><h3>Por forma de pagamento</h3>${bars(gf,Object.keys(gf).sort((a,b)=>gf[b].v-gf[a].v),k=>k)}</div></div>
 <table class="tb"><thead><tr><th></th><th>Cliente</th><th>Pago em</th><th class="r">Valor pago</th><th>Forma</th><th></th></tr></thead><tbody>${l.slice(0,show).map(p=>`<tr><td class="c0"></td><td class="c1"><strong>${esc(p.b.c.nome)}</strong><span class="m">Parcela ${p.b.i}, vencimento ${D(p.b.venc)}${p.q?', quitado com desconto':''}</span></td><td class="n">${D(p.d)}</td><td class="r n">${R(p.v)}</td><td>${esc(p.f)}</td><td class="ac"><button class="b s" data-a="det" data-k="${esc(p.b.key)}">Detalhes</button></td></tr>`).join('')}</tbody></table>${l.length>show?'<p style="margin-top:14px"><button class="b" data-a="mais">Mostrar mais</button></p>':''}`:'<div class="emp">Nenhum pagamento com esse filtro.</div>');
}
const F={'':()=>1,venc:c=>c.venc,ab:c=>c.saldo,quit:c=>c.bs.length&&!c.saldo&&c.status!=='cancelado',sem:c=>!c.bs.length,conf:c=>c.conf,canc:c=>c.status==='cancelado'};
const filtC=()=>{const q=norm($('qc').value.trim()),qd=q.replace(/\D/g,'');return C.filter(c=>F[$('cs').value](c)&&(!q||norm(c.nome+' '+c.cnpj).includes(q)||(qd.length>3&&String(c.cnpj||'').replace(/\D/g,'').includes(qd))))};
const stC=c=>c.status==='cancelado'?['cancelado','Cancelado']:!c.bs.length?['parcial','Sem boletos']:c.venc?['vencido','Em atraso']:!c.saldo?['pago','Quitado']:['aberto','Em dia'];
const prog=c=>`<div class="pr"><i style="width:${c.prev?Math.min(100,c.rec/c.prev*100):0}%"></i><i style="width:${c.prev?c.venc/c.prev*100:0}%"></i></div>`;
function clientes(){
 const l=filtC();$('gc').innerHTML=l.length?l.map(c=>{const s=stC(c);return`<button class="cc" data-a="cli" data-id="${esc(c.id)}"><div class="two2"><h3>${esc(c.nome)}</h3><span class="t ${s[0]}">${s[1]}</span></div><span class="m">${esc(c.cnpj||'CNPJ não informado')}${c.curso?', '+esc(c.curso):''}</span>${c.bs.length?prog(c)+`<div class="two2"><span class="m">${c.bs.filter(b=>b.st==='pago').length} de ${c.bs.filter(b=>b.st!=='cancelado').length} pagos</span><span class="n">${R(c.saldo)} em aberto</span></div>`:''}${c.conf?'<span class="m" style="color:var(--wa)">Cadastro a conferir</span>':''}</button>`}).join(''):'<div class="emp" style="grid-column:1/-1">Nenhum cliente encontrado.</div>';
}
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.dataset.tab===S.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 document.querySelectorAll('[data-v]').forEach(s=>s.hidden=s.dataset.v!==S.tab);
 ({painel,boletos,pagamentos,clientes})[S.tab]();
}
function toast(t,undo){clearTimeout(tt);const e=$('toast');e.textContent=t;if(undo){const b=document.createElement('button');b.textContent='Desfazer';b.onclick=()=>{e.hidden=true;undo()};e.append(b)}e.hidden=false;const box=dl_().open?dl_():document.body;box.append(e);tt=setTimeout(()=>e.hidden=true,undo?8000:5000)}
const dl_=()=>$('dl');
// gravação: uma de cada vez por cliente
const fila={};
function grava(id,data,novo){if(!db)return Promise.reject({code:'unavailable'});const f=()=>{const r=db.collection('clientes').doc(id);return novo?r.set(data):r.update(data)};const p=(fila[id]||Promise.resolve()).catch(()=>{}).then(f);fila[id]=p;return p}
const falha=e=>e?.code==='invalid_argument'?'Não foi possível salvar. Seu acesso pode ser só de leitura.':'Não foi possível salvar. Verifique a conexão e tente de novo.';
const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// janelas
const cab=(t,s)=>`<div class="dh"><div><h2>${esc(t)}</h2>${s?`<p class="m">${s}</p>`:''}</div><button type="button" class="x" data-a="fecha" aria-label="Fechar">×</button></div>`;
const formas=v=>`<select name="f">${FORMAS.map(f=>`<option ${f===v?'selected':''}>${f}</option>`).join('')}</select>`;
const gera=()=>`<label>Número de parcelas<input name="n" inputmode="numeric" value="12"></label><label>Primeiro vencimento<input name="v1" type="date"></label><label>Valor de cada parcela<input name="val" inputmode="decimal" placeholder="0,00"></label><label>Valor da 1ª, se for diferente<input name="val1" inputmode="decimal" placeholder="opcional"></label><p class="f m" id="pv" role="status">Preencha parcelas, data e valor para ver o total.</p>`;
const campos=c=>`<label class="f">Nome do cliente<input name="nome" value="${esc(c.nome)}" maxlength="140"></label><label>CNPJ ou CPF<input name="cnpj" value="${esc(c.cnpj)}" maxlength="20"></label><label>Curso ou turma<input name="curso" value="${esc(c.curso)}" maxlength="80"></label><label>WhatsApp ou e-mail<input name="contato" value="${esc(c.contato)}" maxlength="100"></label><label>Observação<input name="obs" value="${esc(c.obs)}" maxlength="300"></label>`;
const J={
 novo:()=>cab('Novo cliente','As parcelas são criadas assim que você salvar.')+`<div class="g">${campos({})}${gera()}</div><p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b" data-a="fecha">Cancelar</button><button class="b p">Salvar cliente</button></div>`,
 parc:({id})=>{const c=C.find(c=>c.id===id);return cab('Adicionar parcelas',esc(c.nome))+`<div class="g">${gera()}</div><p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b" data-a="cli" data-id="${esc(id)}">Voltar</button><button class="b p">Criar parcelas</button></div>`},
 baixa:({k})=>{const b=B.find(b=>b.key===k);return cab('Dar baixa',esc(b.c.nome)+', vencimento '+D(b.venc)+', em aberto '+R(b.saldo))+`<div class="g"><label>Data do pagamento<input name="d" type="date" max="${hoje()}" value="${hoje()}"></label><label>Valor pago<input name="v" inputmode="decimal" value="${nv(b.saldo)}"></label><label>Forma de pagamento${formas('Boleto')}</label><label>Observação<input name="o" maxlength="200"></label><label class="ck f"><input type="checkbox" name="q">Quitar mesmo com valor menor (desconto)</label></div><p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b" data-a="fecha">Cancelar</button><button class="b p">Confirmar pagamento</button></div>`},
 lote:()=>{const l=B.filter(b=>sel.has(b.key));return cab('Baixar '+plural(l.length,'boleto','boletos'),'Cada um será baixado pelo saldo cheio. Total '+R(tot(l,'saldo')))+`<div class="g"><label>Data do pagamento<input name="d" type="date" max="${hoje()}" value="${hoje()}"></label><label>Forma de pagamento${formas('Boleto')}</label></div><p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b" data-a="fecha">Cancelar</button><button class="b p">Confirmar pagamentos</button></div>`},
 det:({k})=>{const b=B.find(b=>b.key===k);return cab(b.c.nome,`Parcela ${b.i} de ${b.c.bs.length} ${tag(b.st)}`)+`<div class="sum"><span>Valor <b>${R(b.valor)}</b></span><span>Recebido <b>${R(b.rec)}</b></span><span>Em aberto <b>${R(b.saldo)}</b></span></div>${b.pgs.length?`<div><h3>Pagamentos</h3>${b.pgs.map(p=>`<div class="li"><div><strong>${R(p.v)}, ${esc(p.f)}</strong><span class="m">${D(p.d)}${p.q?', quitado com desconto':''}${p.o?', '+esc(p.o):''}</span></div><button type="button" class="b s d" data-a="estorna" data-k="${esc(k)}" data-p="${esc(p.id)}">Estornar</button></div>`).join('')}</div>`:''}
 <div class="g"><label>Vencimento<input name="venc" type="date" value="${esc(b.venc)}"></label><label>Valor do boleto<input name="valor" inputmode="decimal" value="${nv(b.valor)}"></label><label>Nº do documento<input name="doc" value="${esc(b.doc)}" maxlength="40"></label><label>Nosso número<input name="nosso" value="${esc(b.nosso)}" maxlength="40"></label><label class="f">Observação<input name="obs" value="${esc(b.obs)}" maxlength="300"></label><label class="ck f"><input type="checkbox" name="canc" ${b.canc?'checked':''}>Boleto cancelado</label></div>${b.pagador||b.pdf?`<p class="m" style="overflow-wrap:anywhere">${b.pagador?'Pagador no boleto: '+esc(b.pagador)+'. ':''}${b.pdf?'Arquivo: '+esc(b.pdf)+(b.pag?', página '+esc(b.pag):''):''}</p>`:''}<p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b l" data-a="cli" data-id="${esc(b.c.id)}">Ver cliente</button>${b.saldo?`<button type="button" class="b" data-a="copiar" data-k="${esc(k)}">Copiar cobrança</button><button type="button" class="b" data-a="baixa" data-k="${esc(k)}">Dar baixa</button>`:''}<button class="b p">Salvar alterações</button></div>`},
 cli:({id})=>{const c=C.find(c=>c.id===id),s=stC(c);return cab(c.nome,`<span class="t ${s[0]}">${s[1]}</span>`)+`${c.conf?`<div class="av"><b>Cadastro a conferir.</b> ${esc(c.conf)} <button type="button" class="b s" data-a="confok" data-id="${esc(id)}" style="margin-top:8px">Marcar como conferido</button></div>`:''}<div class="sum"><span>Contratado <b>${R(c.prev)}</b></span><span>Recebido <b>${R(c.rec)}</b></span><span>Em aberto <b>${R(c.saldo)}</b></span><span>Vencido <b>${R(c.venc)}</b></span></div>${prog(c)}
 <div class="pl">${c.bs.map(b=>`<div class="li"><div><strong class="n">${D(b.venc)}</strong><span class="m">${R(b.valor)}</span></div>${tag(b.st)}<button type="button" class="b s ${b.saldo?'p':''}" data-a="${b.saldo?'baixa':'det'}" data-k="${esc(b.key)}">${b.saldo?'Baixar':'Detalhes'}</button></div>`).join('')||'<p class="m" style="padding-top:12px">Este cliente ainda não tem boletos.</p>'}</div><div><button type="button" class="b" data-a="parc" data-id="${esc(id)}">Adicionar parcelas</button></div>
 <h3>Dados do cliente</h3><div class="g">${campos(c)}<label class="ck f"><input type="checkbox" name="cx" ${c.status==='cancelado'?'checked':''}>Contrato cancelado (tira o que falta do saldo)</label></div><p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b d l" data-a="exc" data-id="${esc(id)}">Excluir cliente</button><button class="b p">Salvar dados</button></div>`},
 exc:({id})=>{const c=C.find(c=>c.id===id);return cab('Excluir '+c.nome+'?','Isso apaga o cadastro, '+plural(c.bs.length,'boleto','boletos')+' e o histórico de pagamentos. Não dá para desfazer. Se o cliente só desistiu, use "Contrato cancelado".')+`<p class="er" id="er" role="alert"></p><div class="dg"><button type="button" class="b" data-a="cli" data-id="${esc(id)}">Voltar</button><button class="b d">Excluir de vez</button></div>`}
};
const vals=()=>{const o={};dl_().querySelectorAll('[name]').forEach(e=>o[e.name]=e.type==='checkbox'?e.checked:e.value.trim());return o};
function abre(t,a={},v){let h;try{h=J[t](a)}catch{return fecha()}dlg={t,a};const d=dl_();document.body.append($('toast'));d.innerHTML='<form novalidate>'+h+'</form>';if(v)for(const e of d.querySelectorAll('[name]'))if(e.name in v)e.type==='checkbox'?e.checked=v[e.name]:e.value=v[e.name];if(!d.open)d.showModal();d.scrollTop=0;previa()}
function fecha(){dlg=null;document.body.append($('toast'));if(dl_().open)dl_().close()}
function plano(o){const n=+o.n,val=num(o.val),v1=o.val1?num(o.val1):val;if(!Number.isInteger(n)||n<1||n>60)return'Informe de 1 a 60 parcelas.';if(!o.v1)return'Informe o primeiro vencimento.';if(!(val>0)||!(v1>0))return'Informe o valor da parcela.';const id=novoId(),ps={};for(let i=0;i<n;i++)ps[id+'-'+String(i+1).padStart(2,'0')]={venc:addM(o.v1,i),valor:i?val:v1};return ps}
function previa(){const e=$('pv');if(!e)return;const p=plano(vals());if(typeof p==='string'){e.textContent='Preencha parcelas, data e valor para ver o total.';return}const l=Object.values(p);e.textContent=plural(l.length,'parcela','parcelas')+', de '+D(l[0].venc)+' a '+D(l.at(-1).venc)+'. Total '+R(l.reduce((s,x)=>s+x.valor,0))+'.'}
const erro=t=>{$('er').textContent=t;return null};
const dataOk=d=>d&&d<=hoje()&&d>'2000';
async function envia(){
 const{t,a}=dlg,o=vals();let ops=[],ok='',undo;
 const dadosC=()=>({nome:o.nome,cnpj:o.cnpj,curso:o.curso,contato:o.contato,obs:o.obs});
 if(t==='novo'||t==='cli'){if(!o.nome)return erro('Informe o nome do cliente.');const q=o.cnpj.replace(/\D/g,'');if(q&&q.length!==14&&q.length!==11)return erro('CNPJ precisa ter 14 números, ou CPF 11.');const x=q&&C.find(c=>c.id!==a.id&&String(c.cnpj||'').replace(/\D/g,'')===q);if(x)return erro('Esse documento já está em '+x.nome+'. Abra esse cliente para adicionar parcelas.')}
 if(t==='novo'){let ps={};if(o.val||o.v1){ps=plano(o);if(typeof ps==='string')return erro(ps)}ops=[[novoId(),{...dadosC(),status:'ativo',criado:hoje(),parcelas:ps},1]];ok='Cliente cadastrado'}
 if(t==='cli'){ops=[[a.id,{...dadosC(),status:o.cx?'cancelado':'ativo'}]];ok='Dados salvos'}
 if(t==='parc'){const ps=plano(o);if(typeof ps==='string')return erro(ps);ops=[[a.id,{parcelas:ps}]];ok='Parcelas criadas'}
 if(t==='baixa'){const b=B.find(b=>b.key===a.k),v=num(o.v);if(!b)return fecha();if(!dataOk(o.d))return erro('A data do pagamento não pode ser futura.');if(!(v>0))return erro('Informe o valor pago.');const p=novoId(),pg={d:o.d,v,f:o.f};if(o.o)pg.o=o.o;if(o.q&&v<b.saldo)pg.q=true;ops=[[b.c.id,{parcelas:{[b.k]:{pg:{[p]:pg}}}}]];ok='Baixa de '+R(v)+' registrada';undo=()=>grava(b.c.id,{parcelas:{[b.k]:{pg:{[p]:null}}}}).then(()=>toast('Baixa desfeita'),e=>toast(falha(e)))}
 if(t==='lote'){if(!dataOk(o.d))return erro('A data do pagamento não pode ser futura.');const g={},z={};for(const b of B.filter(b=>sel.has(b.key))){const p=novoId();(g[b.c.id]??={})[b.k]={pg:{[p]:{d:o.d,v:b.saldo,f:o.f}}};(z[b.c.id]??={})[b.k]={pg:{[p]:null}}}ops=Object.entries(g).map(([i,p])=>[i,{parcelas:p}]);ok='Boletos baixados';undo=async()=>{try{for(const[i,p]of Object.entries(z))await grava(i,{parcelas:p});toast('Baixas desfeitas')}catch(e){toast(falha(e))}}}
 if(t==='det'){const b=B.find(b=>b.key===a.k),v=num(o.valor);if(!b)return fecha();if(!o.venc)return erro('Informe o vencimento.');if(!(v>0))return erro('Informe o valor.');ops=[[b.c.id,{parcelas:{[b.k]:{venc:o.venc,valor:v,doc:o.doc,nosso:o.nosso,obs:o.obs,canc:o.canc}}}]];ok='Boleto atualizado'}
 const bt=dl_().querySelector('.dg button:not([type])');bt.disabled=true;
 try{if(t==='exc'){if(!db)throw{};await db.collection('clientes').doc(a.id).delete();ok='Cliente excluído'}for(const x of ops)await grava(...x);if(t==='lote')sel.clear();fecha();render();toast(ok,undo)}
 catch(e){bt.disabled=false;erro(falha(e))}
}
const cobranca=b=>`Olá! Aqui é da Connect Academy. ${b.venceu?'Consta em aberto':'Passando para lembrar'} o boleto${b.doc?' nº '+b.doc:''} de ${b.c.nome}, com vencimento em ${D(b.venc)}, no valor de ${R(b.saldo)}. ${b.venceu?'Se o pagamento já foi feito, por favor desconsidere e nos envie o comprovante. ':''}Qualquer dúvida, estamos à disposição.`;
async function csv(nome,cab,l){const q=v=>{let s=typeof v==='number'?v.toFixed(2).replace('.',','):String(v??'');if(typeof v!=='number'&&/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};if(!dl)return toast('O download não está disponível nesta visualização.');try{await dl.save({filename:nome+'-'+hoje()+'.csv',data:'\ufeff'+[cab,...l].map(r=>r.map(q).join(';')).join('\r\n')})}catch{toast('O arquivo não foi salvo.')}}
const A={
 fecha,novo:()=>abre('novo'),mes:d=>{S.mes=d.k;render()},fs:d=>{S.fs=d.s;show=60;render()},mais:()=>{show+=60;render()},
 ir:d=>{S.tab='boletos';S.fs=d.s;$('fm').value='';$('qb').value='';show=60;render();scrollTo(0,0)},
 irmes:d=>{S.tab='boletos';S.fs='todos';$('qb').value='';boletos();$('fm').value=d.k;render();scrollTo(0,0)},
 baixa:d=>abre('baixa',{k:d.k}),det:d=>abre('det',{k:d.k}),cli:d=>abre('cli',{id:d.id}),parc:d=>abre('parc',{id:d.id}),exc:d=>abre('exc',{id:d.id}),bxlote:()=>abre('lote'),limpa:()=>{sel.clear();render()},
 estorna:async d=>{const b=B.find(b=>b.key===d.k),p=b.pgs.find(p=>p.id===d.p),{id,b:_,...pg}=p;try{await grava(b.c.id,{parcelas:{[b.k]:{pg:{[id]:null}}}});fecha();toast('Pagamento estornado',()=>grava(b.c.id,{parcelas:{[b.k]:{pg:{[id]:pg}}}}).catch(e=>toast(falha(e))))}catch(e){toast(falha(e))}},
 confok:async d=>{try{await grava(d.id,{conf:''});fecha();toast('Cadastro conferido')}catch(e){toast(falha(e))}},
 copiar:d=>{const b=B.find(b=>b.key===d.k);navigator.clipboard.writeText(cobranca(b)).then(()=>toast('Mensagem de cobrança copiada'),()=>toast('Não foi possível copiar.'))},
 csvB:()=>csv('boletos',['Cliente','CNPJ','Parcela','Vencimento','Valor','Recebido','Em aberto','Situação','Nº documento','Nosso número'],filtB(S.fs).map(b=>[b.c.nome,b.c.cnpj,b.i+' de '+b.c.bs.length,D(b.venc),b.valor,b.rec,b.saldo,NOME[b.st],b.doc,b.nosso])),
 csvP:()=>csv('pagamentos',['Cliente','CNPJ','Pago em','Valor','Forma','Vencimento','Observação'],filtP().map(p=>[p.b.c.nome,p.b.c.cnpj,D(p.d),p.v,p.f,D(p.b.venc),p.o])),
 csvC:()=>csv('clientes',['Cliente','CNPJ','Curso','Contato','Contratado','Recebido','Em aberto','Vencido','Situação','Observação'],filtC().map(c=>[c.nome,c.cnpj,c.curso,c.contato,c.prev,c.rec,c.saldo,c.venc,stC(c)[1],c.obs]))
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(t){S.tab=t.dataset.tab;show=60;if(!$('app').hidden)render();return}const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset);else if(e.target===dl_()&&!['novo','parc'].includes(dlg?.t))fecha()});
document.addEventListener('change',e=>{const k=e.target.dataset.sel;if(k){e.target.checked?sel.add(k):sel.delete(k);e.target.closest('tr').classList.toggle('sel',e.target.checked);lote()}});
for(const i of['qb','qp','qc'])$(i).addEventListener('input',()=>{show=60;render()});
for(const i of['fm','fo','pm','pf','cs'])$(i).addEventListener('change',()=>{show=60;render()});
$('ano').addEventListener('change',e=>{S.ano=e.target.value;S.mes='';render()});
dl_().addEventListener('submit',e=>{e.preventDefault();envia()});dl_().addEventListener('input',previa);dl_().addEventListener('close',()=>{dlg=null;document.body.append($('toast'))});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&docs.length){calc();render()}});

const hot=window.claude?.hot;let volta=null;
hot?.snapshot?.(()=>({S,q:['qb','qp','qc','cs','fo'].map(i=>[i,$(i).value]),d:dlg&&{...dlg,v:vals()}}));
async function start(h){
 if(h?.S){Object.assign(S,h.S);h.q?.forEach(([i,v])=>$(i).value=v);volta=h.d}
 const aviso=t=>{$('msg').classList.remove('car');$('msg').hidden=!t;if(t)$('msg').firstElementChild.textContent=t};
 const tm=setTimeout(()=>aviso('Ainda não consegui carregar os dados. Verifique a conexão; continuo tentando.'),12000);
 const u=window.claude?.use;if(!u){clearTimeout(tm);return aviso('Entre para ver os boletos.')}
 u('downloads').then(d=>dl=d,()=>{});
 db=await u('db').catch(()=>null);
 if(!db){clearTimeout(tm);return aviso('Entre para ver os boletos.')}
 db.collection('clientes').limit(1000).onSnapshot(s=>{
  if(s.metadata.fromCache&&!s.size&&!docs.length)return;
  if(!s.metadata.fromCache){clearTimeout(tm);aviso('')}
  docs=s.docs;calc();$('app').hidden=false;render();if(volta){const v=volta;volta=null;abre(v.t,v.a,v.v)}
 },()=>{clearTimeout(tm);aviso('A conexão com os dados foi encerrada. Recarregue a página para continuar.')});
}
hot?.ready?hot.ready(start):start(hot?.data??{});
}

// Fumaça em partículas, portada do Smoke Agendas: baforadas que sobem, ondulam e somem, e anéis.
// Devolve { rajada, parar }. Com "reduzir movimento" ligado no aparelho, não anima.
function criarFumaca(cv,fonte,{ponto={x:.5,y:0},taxa=5,aneis=.45,vento=6,escala=1.15}={}){
 const nada={rajada(){},parar(){}};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return nada;
 const ctx=cv.getContext('2d'),al=(a,b)=>a+Math.random()*(b-a),e=escala;
 const sprite=document.createElement('canvas');sprite.width=sprite.height=128;
 {const g=sprite.getContext('2d');for(let i=0;i<7;i++){const x=64+al(-18,18),y=64+al(-18,18),r=al(30,50),d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,'rgba(255,255,255,.38)');d.addColorStop(.55,'rgba(255,255,255,.16)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,128,128)}}
 let L=0,A=0,ps=[],raf=0,antes=performance.now(),b=0,n=0,o={x:0,y:0};
 const origem=()=>{const f=fonte.getBoundingClientRect(),c=cv.getBoundingClientRect();o={x:f.left-c.left+f.width*ponto.x,y:f.top-c.top+f.height*ponto.y}};
 const medir=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);L=r.width;A=r.height;cv.width=Math.round(L*d);cv.height=Math.round(A*d);ctx.setTransform(d,0,0,d,0,0)};
 const soltar=(anel,forte)=>{if(ps.length>=160)ps.shift();ps.push(anel
  ?{anel,x:o.x,y:o.y,vx:vento*.4+al(-6,6),vy:-al(38,52)*e,r:4*e,dr:al(14,20)*e,a:.75,vida:0,max:al(2.4,3.2),fase:al(0,6.28)}
  :{anel,x:o.x+al(-3,3)*e,y:o.y,vx:vento*.5+al(-12,12)*(forte?4:1),vy:-al(26,48)*e*(forte?1.8:1),r:al(5,10)*e*(forte?1.4:1),dr:al(12,24)*e*(forte?1.5:1),a:al(.6,.9),vida:0,max:al(2,3.6),fase:al(0,6.28)})};
 const quadro=agora=>{
  raf=requestAnimationFrame(quadro);const dt=Math.min(.05,Math.max(0,(agora-antes)/1000)),t=agora/1000;antes=agora;origem();
  b+=taxa*dt;n+=aneis*dt;while(b>=1){soltar(false);b--}while(n>=1){soltar(true);n--}
  ctx.clearRect(0,0,L,A);
  ps=ps.filter(p=>{
   p.vida+=dt;if(p.vida>=p.max)return false;
   p.vy*=1-.28*dt;p.vx+=(vento-p.vx)*.25*dt;p.x+=(p.vx+Math.sin(t*1.4+p.fase)*14*e)*dt;p.y+=p.vy*dt;p.r+=p.dr*dt;
   const alfa=p.a*Math.min(1,p.vida*5)*Math.pow(1-p.vida/p.max,1.5);
   if(p.anel){ctx.beginPath();ctx.ellipse(p.x,p.y,p.r,p.r*.42,Math.sin(t+p.fase)*.15,0,Math.PI*2);ctx.strokeStyle=`rgba(255,255,255,${alfa*.25})`;ctx.lineWidth=Math.max(3,p.r*.5);ctx.stroke();ctx.strokeStyle=`rgba(255,255,255,${alfa*.7})`;ctx.lineWidth=Math.max(1.5,p.r*.2);ctx.stroke()}
   else{ctx.globalAlpha=alfa;ctx.drawImage(sprite,p.x-p.r,p.y-p.r,p.r*2,p.r*2);ctx.globalAlpha=1}
   return true});
 };
 medir();const obs=new ResizeObserver(medir);obs.observe(cv);raf=requestAnimationFrame(quadro);
 return{rajada(q=16){origem();for(let i=0;i<q;i++)soltar(false,true);soltar(true);setTimeout(()=>soltar(true),260)},parar(){cancelAnimationFrame(raf);obs.disconnect()}};
}

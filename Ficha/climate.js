/* ===== Protocolo 2.0 · O CLIMA =====
   tema/_ecCache, particulas (FX/fxTick), sussurros, motor de gatilhos (TRIG),
   audio compartilhado (AUD/audBuild) e os seis Riscos.
   depende de data.js e de core.js (S, save, $, bandOf, RSC, curOf, maxVida...). */
/* ---------- tema / efeitos ---------- */
/* cor do Risco em cache: as partículas leem isto por frame, e getComputedStyle força reflow */
let _ecCache="#b8932f";
function applyTheme(){const b=bandOf(S.ruido||0);
 document.body.dataset.el=S.risco||"";document.body.dataset.band=b;
 document.body.style.setProperty("--band",b);
 document.body.classList.toggle("calm",!!S.ui.calm);
 document.body.classList.toggle("sess",!!S.ui.sess);
 const mv=maxVida(),vc=curOf("vida");
 document.body.classList.toggle("lowvida",mv>0&&vc<=Math.ceil(mv/3));
 document.body.classList.toggle("lowluc",curOf("luc")<=2);
 const g=$("h1g");if(g)g.textContent=S.risco?(" "+RSC(S.risco).g):"";
 /* a ficha remontou (outra aba, outro estado): um sussurro que estava num vão do papel some na
    hora se o vão deixou de existir. ele nunca fica por cima do que acabou de chegar */
 const w=$("whisper");if(w&&w.classList.contains("on")&&w.classList.contains("papel")){const q=w.getBoundingClientRect();
  if(!vaoLivre(q.left,q.top,q.width,q.height)){w.style.transition="none";w.classList.remove("on");void w.offsetWidth;w.style.transition="";}}
 /* a cor do Risco vem da tabela do data.js (as mesmas cores do CSS): ler o --ec com
    getComputedStyle aqui forçava o recálculo do estilo da aba nova no meio do quadro */
 _ecCache=(S.risco&&EC[S.risco])||"#b8932f";
 syncFX();}

/* partículas */
let FX={run:false,q:false,ps:[],last:0};
/* a partida: o clima só monta depois que a ficha já pintou na tela. abrir a ficha e montar os
   canvas de tela cheia no mesmo quadro passava de 50 ms */
let CLIMA_PRONTO=false;
rAF(()=>rAF(()=>setTimeout(()=>{CLIMA_PRONTO=true;if(typeof S!=="undefined")syncFX();},60)));
function syncFX(){if(!CLIMA_PRONTO)return;const b=bandOf(S.ruido||0);const want=!!S.risco&&b>0&&!S.ui.calm&&!document.hidden;
 if(want&&!FX.run){FX.run=true;fxKick();}if(!want){FX.run=false;const cv=$("fx-canvas");if(cv){const x=cv.getContext&&cv.getContext("2d");if(x)x.clearRect(0,0,cv.width,cv.height);}}
 scopoSync();vazSync();ecoSync();ascSync();pacSync();gerSync();
 fxTrigSync();} /* por último: ele compara o retrato de antes com o estado já assentado */
/* FX.q garante um único rAF pendente: desligar e religar no mesmo frame não duplica o loop */
function fxKick(){if(FX.q)return;FX.q=true;rAF(fxTick);}
function fxTick(t){FX.q=false;if(!FX.run)return;const cv=$("fx-canvas");if(!cv)return;const ctx=cv.getContext&&cv.getContext("2d");if(!ctx){FX.run=false;return;}
 if(cv.width!==innerWidth||cv.height!==innerHeight){cv.width=innerWidth;cv.height=innerHeight;}
 const b=bandOf(S.ruido||0),el=S.risco,alvo=el==="vaz"?Math.min(b*2,8):b*3;
 if(FX.ps.length<alvo&&Math.random()<.12)FX.ps.push(fxNew(el,cv));
 ctx.clearRect(0,0,cv.width,cv.height);
 FX.ps=FX.ps.filter(p=>{p.life+=1;p.x+=p.vx;p.y+=p.vy;const a=Math.sin(Math.PI*Math.min(1,p.life/p.max));
  if(p.life>=p.max)return false;ctx.globalAlpha=a*p.op;fxDraw(ctx,el,p);ctx.globalAlpha=1;return true;});
 if(FX.ps.length>alvo)FX.ps.length=alvo;
 ClimateEffect.tickAll(t);pacTick(t);
 fxKick();}
function fxNew(el,cv){const W=cv.width,H=cv.height,r=Math.random;
 const base={x:r()*W,y:r()*H,vx:(r()-.5)*.2,vy:(r()-.5)*.2,life:0,max:240+r()*240,op:.16,s:4+r()*7};
 if(el==="ger"){base.y=H+10;base.vy=-.14-r()*.2;base.vx=(r()-.5)*.12;base.op=.2;}
 if(el==="asc"){base.vy=-.05;base.op=.15;}
 if(el==="pac"){base.vx=.2+r()*.2;base.vy=0;base.op=.12;}
 if(el==="eco"){base.vx=0;base.vy=0;base.max=160;base.op=.14;}
 if(el==="vaz"){base.vx=0;base.vy=0;base.op=.5;base.max=300;}
 return base;}
function fxDraw(c,el,p){c.strokeStyle=c.fillStyle=_ecCache;
 if(el==="obs"){c.beginPath();c.ellipse(p.x,p.y,p.s*1.6,p.s*.8,0,0,7);c.stroke();c.beginPath();c.arc(p.x,p.y,p.s*.32,0,7);c.fill();}
 else if(el==="eco"){const k=(p.life/p.max);c.beginPath();c.arc(p.x,p.y,p.s*3*k+2,0,7);c.stroke();}
 else if(el==="vaz"){c.fillStyle="#04050a";c.beginPath();c.arc(p.x,p.y,p.s*1.4,0,7);c.fill();}
 else if(el==="asc"){c.save();c.translate(p.x,p.y);c.rotate(p.life*.01);c.strokeRect(-p.s/2,-p.s/2,p.s,p.s);c.restore();}
 else if(el==="pac"){c.beginPath();c.moveTo(p.x,p.y);for(let i=1;i<5;i++)c.lineTo(p.x+i*7,p.y+Math.sin(p.life*.1+i)*2.4);c.stroke();}
 else if(el==="ger"){c.beginPath();c.arc(p.x,p.y,p.s*.5,0,7);c.fill();c.globalAlpha*=.4;c.beginPath();c.arc(p.x,p.y,p.s,0,7);c.stroke();}}
document.addEventListener("visibilitychange",()=>syncFX());

/* sussurros */
let _wt=null,_wsig="",_wh=null,_wEt=null;
/* quem tem susB (obs, vaz, eco) sussurra conforme a banda; os outros mantêm o sus simples */
function susOf(e,b){const B=e.susB;if(!B)return e.sus;return b<=2?B.lo:(b<=4?B.mid:B.hi);}
function showWhisper(tx,pos){const w=$("whisper");if(!w||!pos)return;
 w.textContent=tx;w.style.left=Math.round(pos.x)+"px";w.style.top=Math.round(pos.y)+"px";
 w.style.maxWidth=Math.round(pos.w)+"px";w.classList.toggle("papel",!!pos.papel);
 w.classList.remove("on");void w.offsetWidth;w.classList.add("on");
 clearTimeout(_wh);_wh=setTimeout(()=>w.classList.remove("on"),4200);}
function whisperLoop(){const b=bandOf(S.ruido||0),e=RSC(S.risco);
 const mudo=S.risco==="pac"&&performance.now()<PCT.mudoAte;
 const sig=(S.risco||"")+"|"+b+"|"+(S.ui.mute?1:0)+"|"+(S.ui.calm?1:0)+"|"+(mudo?1:0);
 if(sig===_wsig&&_wt)return; /* render() roda a cada clique: sem mudança relevante, o ciclo em curso segue */
 _wsig=sig;clearTimeout(_wt);_wt=null;clearTimeout(_wEt);_wEt=null;
 if(!e||b<1||S.ui.mute||S.ui.calm||mudo)return;
 const base=[0,55,40,28,20,14][b]*1000;
 /* o Ascensão é metronômico: intervalos quase idênticos, precisão de máquina */
 let delay=base*(e.id==="asc"?(.97+Math.random()*.06):(0.7+Math.random()*.6));
 if(e.id==="obs"&&b>=4)delay*=.6; /* no topo do Observação eles se acumulam */
 if(e.id==="vaz")delay*=1.45; /* o Vazio é vagaroso: mais espaçado, nunca frenético */
 _wt=setTimeout(()=>{_wt=null;const lst=susOf(e,b);let tx=lst[Math.floor(Math.random()*lst.length)];
  const temNome=tx.indexOf("{nome}")>=0;
  tx=pacTx(tx); /* o nome entra na hora de falar: reflete o campo agora, não o de antes */
  /* o Pacto fala claro; e frase com nome nunca é garatujada — sortear a palavra errada
     apagaria justamente o nome, que é o motivo de a frase existir */
  if(b>=4&&e.id!=="pac"&&!temNome&&Math.random()<.5){const ws=tx.split(" ");const i=Math.floor(Math.random()*ws.length);ws[i]=alien(ws[i]);tx=ws.join(" ");}
  const pos=climLivre(240,58);   /* na mesa ou num vão do papel: nunca sobre número, campo ou regra */
  showWhisper(tx,pos);
  whisperLoop(); /* reagenda o ciclo primeiro: ele limpa ecos pendentes */
  /* eco: o déjà vu do próprio sussurro — a mesma frase, no mesmo lugar, segundos depois */
  if(e.id==="eco"&&Math.random()<(b>=4?.5:.35))
   _wEt=setTimeout(()=>{_wEt=null;if(S.risco==="eco"&&!S.ui.mute&&!S.ui.calm)showWhisper(tx,pos);},4600+Math.random()*4200);
  },delay);}

/* ============ MOTOR DE GATILHOS — a ficha PERCEBE o que você faz ============
   os sussurros do whisperLoop são clima: caem no relógio, independem de você. estes são
   REAÇÃO: nascem de uma ação sua, e é daí que vem o susto — a ficha estava prestando atenção.

   o motor é genérico. cada Risco declara TRIG[id] (frases por gatilho) e, se quiser,
   TRIGFX[id] (efeito visual por gatilho). quem não declarar nada simplesmente não reage —
   e nem chega a instalar listener. hoje só o Germe preenche; obs/vaz/eco/asc/pac entram
   depois sem tocar em uma linha daqui.

   SEGURANÇA: o motor só LÊ ação e MOSTRA texto. não escreve em campo, não chama save/setF,
   não muta S. o trecho apagado que ele cita é lido para exibição e nunca reinserido. */
const TRIG={},TRIGFX={};
/* min = banda a partir da qual o gatilho existe; cd = carência do próprio gatilho */
const TRIGDEF={
 noiseup :{min:1,cd:9000},
 erase   :{min:2,cd:14000},
 resource:{min:2,cd:16000},
 tabopen :{min:2,cd:20000},
 idle    :{min:2,cd:40000},
 click   :{min:3,cd:45000}};
/* sem Risco, sem banda, calmo, movimento reduzido ou aba oculta: o motor nem existe.
   (mute NÃO entra: isto é texto na tela, não som — silenciar sussurros não cega a ficha) */
const TRIGON=()=>!!(S.risco&&(TRIG[S.risco]||TRIGFX[S.risco])&&bandOf(S.ruido||0)>=1&&!S.ui.calm&&!RM()&&!document.hidden);
let TG={bound:false,last:-1e9,cd:{},idleT:null,seed:null,act:0};

function fxTrigger(tipo,dados){
 if(!TRIGON())return false;
 const d=TRIGDEF[tipo];if(!d)return false;
 const b=bandOf(S.ruido||0);if(b<d.min)return false;
 /* o efeito visual corre com a carência dele mesmo: a cicatriz aparece mesmo quando a
    frase está em silêncio, senão o gesto ficaria sem resposta nenhuma */
 const fx=TRIGFX[S.risco]&&TRIGFX[S.risco][tipo];if(fx)fx(dados||{},b);
 const lst=TRIG[S.risco]&&TRIG[S.risco][tipo];if(!lst||!lst.length)return false;
 const now=performance.now();
 if(now-TG.last<6000+Math.random()*3000)return false; /* carência geral: uma reação por ~6–9s */
 if(now-(TG.cd[tipo]||-1e9)<d.cd)return false;        /* e cada gatilho tem a sua, mais longa */
 TG.last=now;TG.cd[tipo]=now;
 let tx=pacTx(lst[Math.floor(Math.random()*lst.length)]); /* {nome} */
 if(tx.indexOf("{apagado}")>=0) /* só LÊ o trecho apagado para citá-lo; nunca o devolve ao campo */
  tx=tx.replace(/\{apagado\}/g,(((dados&&dados.txt)||"").trim().slice(0,20))||"aquilo");
 showWhisper(tx,climLivre(240,58));
 return true;}

/* --- atividade do usuário: rearma o ocioso e avisa o Risco (o Germe usa para RECUAR) --- */
function trigAct(){TG.act=performance.now();
 const fx=TRIGFX[S.risco]&&TRIGFX[S.risco].act;if(fx&&TRIGON())fx();
 trigIdleArm();}
function trigIdleArm(){clearTimeout(TG.idleT);TG.idleT=null;
 if(!TG.bound)return;
 /* rearma sozinho: ficar parado mais tempo continua alimentando o gatilho */
 TG.idleT=setTimeout(()=>{TG.idleT=null;if(!document.hidden)fxTrigger("idle",{});trigIdleArm();},25000);}
/* mousemove dispara aos milhares: só conta como atividade a cada 2s */
function trigMove(){if(performance.now()-TG.act<2000)return;trigAct();}
function trigKey(){trigAct();}
function trigDown(e){trigAct();
 const t=e.target&&e.target.closest&&e.target.closest("button");
 if(t)fxTrigger("click",{el:t});}
/* apagou um naco de texto? o motor guarda o valor anterior por campo, em memória volátil */
const _trigVal=new WeakMap();
function trigInput(e){const t=e.target;if(!TXIN(t))return;
 const prev=_trigVal.has(t)?_trigVal.get(t):(t.defaultValue||""),now=t.value||"";
 _trigVal.set(t,now);trigAct();
 if(now.length>=prev.length-6)return; /* corrigir uma letra não é apagar */
 const gone=_apagado(prev,now);
 if(gone.length<6)return;
 fxTrigger("erase",{txt:gone,el:t});}
function trigBind(on){if(on===TG.bound)return;TG.bound=on;
 const m=on?"addEventListener":"removeEventListener";
 document[m]("input",trigInput,{capture:true,passive:true});
 document[m]("pointerdown",trigDown,{capture:true,passive:true});
 document[m]("keydown",trigKey,{capture:true,passive:true});
 document[m]("mousemove",trigMove,{capture:true,passive:true});
 if(on)trigIdleArm();
 else{clearTimeout(TG.idleT);TG.idleT=null;TG.cd={};TG.last=-1e9;}}

/* tabopen, noiseup e resource não precisam de listener: syncFX roda depois de toda mudança
   de estado, então basta comparar o retrato anterior com o de agora. um gatilho por vez. */
function fxTrigSync(){const on=TRIGON();
 trigBind(on);
 const s={el:S.risco||"",b:bandOf(S.ruido||0),tab:(S.ui.tab||"")+(S.ui.sess?"|s":""),
  vida:curOf("vida"),fol:curOf("fol"),sin:curOf("sin"),luc:curOf("luc")};
 const p=TG.seed;TG.seed=s;
 if(!p||p.el!==s.el||!on)return; /* primeira leitura ou troca de Risco: só semeia */
 const rec=["vida","fol","sin","luc"].filter(k=>s[k]!==p[k]);
 /* carregar outra ficha, importar um JSON ou subir de nível mexe em várias coisas de uma vez.
    isso não é uma AÇÃO do jogador sobre a ficha: é outro estado. só semeia, sem reagir. */
 if(rec.length+(s.b!==p.b?1:0)+(s.tab!==p.tab?1:0)>1)return;
 if(s.b>p.b)return void fxTrigger("noiseup",{de:p.b,para:s.b});
 if(s.tab!==p.tab)return void fxTrigger("tabopen",{tab:s.tab});
 if(rec.length){const k=rec[0];
  fxTrigger("resource",{rec:k,dir:s[k]<p[k]?-1:1,de:p[k],para:s[k]});}}

/* ============ BASE COMPARTILHADA DO CLIMA — ClimateEffect ============
   todo Risco de nível alto repete a mesma cerimônia: canvas próprio, cor do tema em
   cache, respeito à zona onde você está, desligamento por calmar/movimento reduzido, um
   passo por frame pendurado no fxTick e um teardown que não deixa timer, pixel nem som.

   isso está escrito UMA vez, aqui. o Risco declara só o que é dele — a geometria, os
   sussurros, os sons, as reações do TRIG — e herda as seis regras de graça:

   1. o canvas é montado, redimensionado e destruído pela base (mount/resize/tear);
   2. a cor do tema sai do _ecCache, nunca de getComputedStyle por frame (climCor);
   3. a zona ativa é sagrada — raio em volta do cursor + retângulo do campo em foco, e
      geometria nenhuma pode cobri-la (climForbPt / climForbBox / climFocusZone);
   4. body.calm e prefers-reduced-motion desligam o Risco inteiro (active);
   5. o passo por frame entra pelo loop único do fxTick — ninguém abre rAF próprio (tickAll);
   6. sair do Risco limpa canvas, timers e decai o áudio (tear + audOff).

   as três funções livres da regra 3 recebem o PORTADOR do estado em vez de usarem `this`:
   assim o Pacto, que ainda está no formato antigo, já consome a mesma regra sem precisar
   virar ClimateEffect antes da hora. */

/* a MediaQueryList é criada uma vez: RM() é consultado a cada frame pelo olho e por todo gate */
const _mqRM=window.matchMedia?matchMedia("(prefers-reduced-motion:reduce)"):null;
const RM=()=>!!(_mqRM&&_mqRM.matches);

/* regra 3 — a zona proibida. o cursor só conta enquanto está vivo (mexeu nos últimos 5s); o
   campo em foco conta sempre. ponto: para a ponta que cresce. caixa: para a forma inteira,
   que não pode encostar nem de canto */
function climForbPt(o,x,y){
 if(performance.now()-o.mt<5000){const dx=x-o.mx,dy=y-o.my;
  if(dx*dx+dy*dy<o.zr*o.zr)return true;}
 const r=o.fz;return !!(r&&x>r.l&&x<r.r&&y>r.t&&y<r.b);}
function climForbBox(o,q){
 if(performance.now()-o.mt<5000){
  const x=Math.max(q.l,Math.min(q.r,o.mx)),y=Math.max(q.t,Math.min(q.b,o.my));
  const dx=x-o.mx,dy=y-o.my;
  if(dx*dx+dy*dy<o.zr*o.zr)return true;}
 const f=o.fz;
 return !!(f&&q.l<f.r&&q.r>f.l&&q.t<f.b&&q.b>f.t);}
/* o retângulo do campo em edição, com folga. custa um getBoundingClientRect: quem chama faz
   isso ~3x por segundo, nunca por frame */
function climFocusZone(pad){const a=document.activeElement;let r=null;
 if(a&&a!==document.body&&a.getBoundingClientRect){const q=a.getBoundingClientRect();
  if(q.width>0&&q.height>0)r={l:q.left-pad,r:q.right+pad,t:q.top-pad,b:q.bottom+pad};}
 return r;}
/* regra 2 — a cor do tema escurecida por k, lida do _ecCache */
function climCor(k,a,fb){fb=fb||"#b8932f";
 const h=(_ecCache||fb).replace("#","");
 const v=h.length===3?h[0]+h[0]+h[1]+h[1]+h[2]+h[2]:h.slice(0,6);
 let n=parseInt(v,16);if(isNaN(n))n=parseInt(fb.replace("#",""),16);
 return `rgba(${Math.round(((n>>16)&255)*k)},${Math.round(((n>>8)&255)*k)},${Math.round((n&255)*k)},${a})`;}

/* ============ O PAPEL E A MESA (2.0) ============
   o papel é opaco e a mesa é a casa do clima. o que mora atrás dos blocos (o olho, os buracos,
   as engrenagens, as estrelas) procura a mesa, em volta do papel. o que passa por cima (a mão,
   a tinta, os registros, os vincos) é tinta escura no papel claro: onde o efeito acendia luz,
   no papel ele escurece com tinta. e nada disso cai sobre um número, um campo ou uma regra. */
let _pp=null,_ppT=-1e9;
function papel(){const n=performance.now();
 if(!_pp||n-_ppT>400){_ppT=n;const e=$("papel"),r=e?e.getBoundingClientRect():null;
  _pp=r&&r.width>0?{l:r.left,r:r.right,t:r.top,b:r.bottom}:{l:innerWidth,r:innerWidth,t:0,b:0};}
 return _pp;}
addEventListener("resize",()=>{_ppT=-1e9;},{passive:true});
/* as faixas da mesa à esquerda e à direita do papel; só contam as que têm largura */
function mesaFaixas(min){const p=papel(),W=innerWidth;
 return [{l:0,r:Math.max(0,p.l)},{l:Math.min(W,p.r),r:W}].filter(f=>f.r-f.l>=(min||24));}
/* um x qualquer da mesa; sem mesa (celular), um x qualquer da tela */
function xMesa(){const F=mesaFaixas();if(!F.length)return Math.random()*innerWidth;
 const f=F[Math.floor(Math.random()*F.length)];return f.l+Math.random()*(f.r-f.l);}
/* empurra o centro de uma forma de raio R para a mesa, do lado mais perto: ela aparece
   inteira na faixa, ou ao menos pela metade, encostada na beira do papel */
function naMesa(x,R){const p=papel(),W=innerWidth,fe=p.l,fd=W-p.r;
 if(Math.max(fe,fd)<24)return x;
 if(x<p.l-R*.05||x>p.r+R*.05)return x;
 const esq=fd<24||(fe>=24&&x-p.l<p.r-x);
 return esq?Math.min(p.l-R*.05,Math.max(fe*.5,p.l-R*.9)):Math.max(p.r+R*.05,Math.min(p.r+fd*.5,p.r+R*.9));}
/* a tinta de cada Risco: a cor dele escurecida até passar de 4,5:1 sobre o papel */
const ECT={obs:"#6b5208",eco:"#25594c",vaz:"#3a4a72",asc:"#8a2c1c",pac:"#8a1c31",ger:"#3b6420"};
function climTinta(a){const n=parseInt((ECT[S.risco]||"#161513").slice(1),16);
 return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;}
/* um lugar livre para um texto curto: a mesa, quando ela tem largura; senão um vão do papel
   sem número, sem campo, sem rótulo e sem texto de regra. sem lugar, devolve null e o texto
   simplesmente não aparece desta vez */
const VAO=".dossie,#mainview,#sessview,.grade,.panel,.borda";
function vaoLivre(x,y,w,h){
 for(let i=0;i<=4;i++)for(let j=0;j<=2;j++){
  const el=document.elementFromPoint(x+w*i/4,y+h*j/2);
  if(!el||!el.matches(VAO))return false;}
 return true;}
function climLivre(w,h){const H=innerHeight;
 const F=mesaFaixas(Math.min(w,170)+16);
 if(F.length){const f=F[Math.floor(Math.random()*F.length)],ww=Math.min(w,f.r-f.l-16);
  return {x:f.l+8+Math.random()*Math.max(0,f.r-f.l-16-ww),y:H*(.14+Math.random()*.7),w:ww,papel:false};}
 const W=innerWidth,ww=Math.min(w,W-24);
 for(let k=0;k<30;k++){const x=12+Math.random()*Math.max(1,W-ww-24),y=H*(.1+Math.random()*.78);
  if(vaoLivre(x,y,ww,h))return {x,y,w:ww,papel:true};}
 return null;}

/* o = {id, cv, cv2, zr, pad, fb, timers, state, mount, tear, band, step, draw, aud}
   cv2 é a segunda camada, POR CIMA do papel: só para tinta que contorna o texto sem cobri-lo — só `id`,
   `cv` e os ganchos step/draw são obrigatórios; o resto tem padrão */
class ClimateEffect{
 constructor(o){
  this.h=o;this.id=o.id;this.cvid=o.cv;this.cv2id=o.cv2||null;this.cx2=null;this.cv2=null;this.sujo2=false;
  this.zr=o.zr||110;this.pad=o.pad||24;this.fb=o.fb||"#b8932f";
  this.tk=o.timers||[];this.aud=o.aud||null;
  this.cv=null;this.cx=null;this.W=0;this.H=0;this.on=false;this.dirty=false;
  this.mx=-1e4;this.my=-1e4;this.mt=-1e9;this.fz=null;this.fzt=0;this.lt=0;
  Object.assign(this,o.state||{});  /* o estado que é só do Risco mora no mesmo objeto */
  /* o cursor: um listener por Risco, mudo enquanto ele estiver desligado */
  addEventListener("mousemove",e=>{if(!this.on)return;
   this.mx=e.clientX;this.my=e.clientY;this.mt=performance.now();},{passive:true});
  ClimateEffect.all.push(this);}

 /* regra 4 — sem Risco, sem banda, calmo, movimento reduzido ou aba oculta: não existe */
 active(min){return S.risco===this.id&&bandOf(S.ruido||0)>=(min||1)&&!S.ui.calm&&!RM()&&!document.hidden;}
 forb(x,y){return climForbPt(this,x,y);}
 forbBox(q){return climForbBox(this,q);}
 cor(k,a){return climCor(k,a,this.fb);}

 /* regra 1 — o canvas dedicado */
 resize(){const cv=this.cv;if(!cv)return;
  this.W=cv.width=innerWidth;this.H=cv.height=innerHeight;this.dirty=true;
  if(this.cv2){this.cv2.width=innerWidth;this.cv2.height=innerHeight;}}
 mount(){const cv=$(this.cvid);if(!cv||!cv.getContext)return false;
  this.cv=cv;this.cx=cv.getContext("2d");if(!this.cx)return false;
  if(this.cv2id){const c2=$(this.cv2id);this.cv2=c2&&c2.getContext?c2:null;this.cx2=this.cv2?this.cv2.getContext("2d"):null;}
  this.resize();return true;}
 /* regra 6 — nada sobra: timers, o estado do Risco, o canvas limpo e o som decaindo */
 tear(){for(const k of this.tk){clearTimeout(this[k]);this[k]=null;}
  if(this.h.tear)this.h.tear();
  this.dirty=false;this.fz=null;
  if(this.cx)this.cx.clearRect(0,0,this.W,this.H);
  if(this.cx2){this.cx2.clearRect(0,0,this.W,this.H);this.sujo2=false;}
  this.audOff();}

 /* regra 5 — um passo por frame, chamado pelo fxTick. nenhum rAF nasce aqui */
 tick(t){
  if(!this.on||!this.cx)return;
  if(this.cv.width!==innerWidth||this.cv.height!==innerHeight)this.resize();
  const dt=Math.min(60,t-(this.lt||t));this.lt=t;
  if(t-this.fzt>320){this.fzt=t;this.fz=climFocusZone(this.pad);}
  if(this.h.step)this.h.step(dt,t);
  if(this.dirty){this.dirty=false;if(this.h.draw)this.h.draw(this.cx,this.cx2);}}

 /* ligar/desligar: a troca de Risco passa por aqui e só por aqui */
 sync(){const on=this.active(1);
  if(on!==this.on){this.on=on;
   if(on){if(!this.mount()){this.on=false;return;}
    if(this.h.mount)this.h.mount();}
   else this.tear();
   return;}
  if(!on)return;
  if(this.h.band)this.h.band(bandOf(S.ruido||0));}

 /* o áudio: o grafo vive no audBuild; aqui fica só subir o ganho e deixá-lo cair */
 audOff(){const A=this.aud;if(!A)return;
  clearTimeout(AUD[A.timer]);AUD[A.timer]=null;AUD[A.flag]=false;
  if(!AUD.ctx||!AUD[A.gain])return;try{const t=AUD.ctx.currentTime;
   AUD[A.gain].gain.cancelScheduledValues(t);AUD[A.gain].gain.setTargetAtTime(0,t,A.fade);}catch(e){}}
 audSync(want,b){const A=this.aud;if(!A)return;
  if(!want||!AUD.gest)return this.audOff();
  if(!audBuild())return;
  if(AUD.ctx.state==="suspended")AUD.ctx.resume().catch(()=>{});
  try{const t=AUD.ctx.currentTime;AUD[A.gain].gain.cancelScheduledValues(t);
   AUD[A.gain].gain.setTargetAtTime(A.lvl(b),t,A.tc);}catch(e){}
  if(!AUD[A.flag]){AUD[A.flag]=true;AUD[A.timer]=setTimeout(A.tick,A.first());}}
}
ClimateEffect.all=[];
/* o loop único: o fxTick chama isto uma vez por frame e cada Risco ligado dá o seu passo */
ClimateEffect.tickAll=function(t){for(const e of ClimateEffect.all)e.tick(t);};

/* ============ HELPERS DE TEXTO COMPARTILHADOS ============
   o texto MORTO da ficha: rótulos, títulos e dicas que não têm campo dentro e que você não
   está usando agora. o Eco soluça em cima deles; a Observação registra que você os encarou.
   os critérios são os do antigo flashPick — o predicado ficou separado do sorteio porque a
   Observação precisa validar UM nó (o que está sob o cursor) em vez de sortear entre
   todos, e o que ela quer é justamente o que está sob o cursor. */
const TXSEL=".hx,.panel h2,.hint,label";
function txMorto(el){
 if(!el||!el.isConnected||!el.querySelector)return false;
 if(el.querySelector("input,textarea,select,button"))return false;
 const a=document.activeElement;
 if(a&&a!==document.body&&(el===a||el.contains(a)))return false;
 return !!el.textContent.trim();}
function txPick(){const out=[];
 document.querySelectorAll(TXSEL).forEach(el=>{
  if(!txMorto(el)||el.matches(":hover"))return;
  const r=el.getBoundingClientRect();
  if(r.width<70||r.height<10||r.height>60||r.top<4||r.bottom>innerHeight-4)return;
  out.push([el,r]);});
 return out.length?out[Math.floor(Math.random()*out.length)]:null;}
/* a cor de fundo herdada mais próxima: o Pacto cobre um número de verdade com uma div, e ela
   precisa do mesmo fundo para a troca não ter costura */
function bgOf(el){for(let n=el;n&&n!==document.documentElement;n=n.parentElement){
  const c=getComputedStyle(n).backgroundColor;
  if(c&&c!=="transparent"&&!/^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/.test(c))return c;}
 return getComputedStyle(document.body).backgroundColor||"#0f0d0b";}

/* --- a presença: Web Audio, só depois de um gesto do usuário e com o mute desligado ---
   o contexto é compartilhado; cada Risco tem suas próprias vozes, todas em ganho 0 */
/* ajn/jon/jtimer: o barramento ANGELICAL do Ascensão. ele é irmão do agn (o industrial) e não
   substituto — os dois existem ao mesmo tempo no grafo, e quem decide quanto de cada um se
   ouve é a Perfeição, num crossfade (ver ascAudSync) */
let AUD={ctx:null,gain:null,ogain:null,vgain:null,eg:null,agn:null,ajn:null,pgn:null,ggn:null,gest:false,on:false,von:false,eon:false,aon:false,jon:false,pon:false,gon:false,timer:null,vtimer:null,etimer:null,atimer:null,jtimer:null,ptimer:null,gtimer:null};
function audGesture(){if(AUD.gest)return;AUD.gest=true;scopoSync();vazSync();ecoSync();ascSync();pacSync();gerSync();}
["pointerdown","keydown","touchstart"].forEach(ev=>addEventListener(ev,audGesture,{once:true,passive:true}));
function audBuild(){if(AUD.ctx)return true;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 try{const c=new AC(),n=Math.floor(c.sampleRate*2),buf=c.createBuffer(1,n,c.sampleRate),ch=buf.getChannelData(0);
  let last=0;for(let i=0;i<n;i++){const wn=Math.random()*2-1;last=(last+.02*wn)/1.02;ch[i]=last*3.2;} /* ruído marrom */
  const src=c.createBufferSource();src.buffer=buf;src.loop=true;
  const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=240;
  const g=c.createGain();g.gain.value=0;
  src.connect(f);f.connect(g);g.connect(c.destination);src.start();
  const o=c.createOscillator();o.type="sine";o.frequency.value=52;
  const og=c.createGain();og.gain.value=0;o.connect(og);og.connect(c.destination);o.start();
  const vg=c.createGain();vg.gain.value=0;vg.connect(c.destination); /* drone do Vazio */
  for(const hz of [44,44.6]){const v=c.createOscillator();v.type="sine";v.frequency.value=hz;v.connect(vg);v.start();}
  /* ===== ASCENSÃO, EIXO RUÍDO — O INFERNO INDUSTRIAL =====
     o zumbido frio de rede elétrica que morava aqui saiu: ele era a máquina LIGADA, e o que o
     Risco pede agora é a máquina SOB CARGA. um E1 grave em serra + a quinta em quadrada
     passam por um waveshaper (tanh) e saem por um passa-baixa ressonante — é a distorção que
     dá o peso de guitarra industrial; oscilador limpo soa a sintetizador, não a equipamento.
     por cima, o grão metálico (serra estreitada em 1,85kHz), que é o aço da coisa */
  const ag=c.createGain();ag.gain.value=0;ag.connect(c.destination);
  const shp=c.createWaveShaper();
  {const nc=1024,cur=new Float32Array(nc);
   for(let i=0;i<nc;i++){const x=i*2/nc-1;cur[i]=Math.tanh(x*4.4);} /* saturação mole, sem clipe duro */
   shp.curve=cur;shp.oversample="2x";}
  const alp=c.createBiquadFilter();alp.type="lowpass";alp.frequency.value=200;alp.Q.value=4.5;
  shp.connect(alp);alp.connect(ag);
  const a1=c.createOscillator();a1.type="sawtooth";a1.frequency.value=41.2;   /* E1 */
  const a1g=c.createGain();a1g.gain.value=.62;a1.connect(a1g);a1g.connect(shp);a1.start();
  /* a quinta desafinada em 0,3Hz: o batimento é o que faz o drone parecer VIVO e sob esforço */
  const a2=c.createOscillator();a2.type="square";a2.frequency.value=61.9;
  const a2g=c.createGain();a2g.gain.value=.3;a2.connect(a2g);a2g.connect(shp);a2.start();
  const a2b=c.createOscillator();a2b.type="square";a2b.frequency.value=62.2;
  const a2bg=c.createGain();a2bg.gain.value=.22;a2b.connect(a2bg);a2bg.connect(shp);a2b.start();
  const a3=c.createOscillator();a3.type="sawtooth";a3.frequency.value=60;
  const af=c.createBiquadFilter();af.type="bandpass";af.frequency.value=1850;af.Q.value=7;
  /* o 31º harmônico da serra sai fraquíssimo do bandpass, mas 1,85kHz é onde o ouvido é
     sensível: mesmo em .34 ele só arranha o drone, nunca chia */
  const a3g=c.createGain();a3g.gain.value=.34;a3.connect(af);af.connect(a3g);a3g.connect(ag);a3.start();
  /* ===== ASCENSÃO, EIXO PERFEIÇÃO — O CORAL =====
     um acorde de senos que RESPIRAM em frequências incomensuráveis (.019 a .043Hz), então o
     coral nunca fecha um ciclo audível: é sustentado, luminoso e não vira padrão. tudo por um
     passa-baixa suave — o que se quer é altura e ar, não brilho de sintetizador.
     mora no grafo ao lado do inferno; quem cruza os dois é o ganho, não a construção */
  const jg=c.createGain();jg.gain.value=0;jg.connect(c.destination);
  const jf=c.createBiquadFilter();jf.type="lowpass";jf.frequency.value=2100;jf.Q.value=.7;jf.connect(jg);
  for(const [hz,lv,lf] of [[196,.5,.037],[261.63,.34,.029],[329.63,.28,.043],[392,.24,.023],[523.25,.13,.019]]){
   const o=c.createOscillator();o.type="sine";o.frequency.value=hz;
   const og2=c.createGain();og2.gain.value=lv*.5;
   const l=c.createOscillator();l.type="sine";l.frequency.value=lf;
   const lg2=c.createGain();lg2.gain.value=lv*.46;
   l.connect(lg2);lg2.connect(og2.gain);l.start();
   o.connect(og2);og2.connect(jf);o.start();}
  /* e o AR da catedral: um sopro alto e quase inaudível que tira o acorde do vácuo */
  const jn=c.createBufferSource();jn.buffer=buf;jn.loop=true;
  const jnf=c.createBiquadFilter();jnf.type="bandpass";jnf.frequency.value=3200;jnf.Q.value=.6;
  const jng=c.createGain();jng.gain.value=.5;
  jn.connect(jnf);jnf.connect(jng);jng.connect(jg);jn.start();
  /* pacto: presença viva do outro lado. um grave orgânico cujo GANHO sobe e desce num LFO de
     0,15Hz — não é drone contínuo, é a cadência de uma respiração pesada e vagarosa */
  const pgn=c.createGain();pgn.gain.value=0;pgn.connect(c.destination);
  const pbr=c.createGain();pbr.gain.value=.5;pbr.connect(pgn); /* .5 ± .46: quase fecha e reabre */
  const p1=c.createOscillator();p1.type="sine";p1.frequency.value=46;p1.connect(pbr);p1.start();
  const p2=c.createOscillator();p2.type="triangle";p2.frequency.value=69.4; /* o corpo, não a nota */
  const p2g=c.createGain();p2g.gain.value=.2;p2.connect(p2g);p2g.connect(pbr);p2.start();
  const plf=c.createOscillator();plf.type="sine";plf.frequency.value=.15; /* ~9 respiros por minuto */
  const plg=c.createGain();plg.gain.value=.46;plf.connect(plg);plg.connect(pbr.gain);plf.start();
  /* germe: TERRA MOLHADA + VENTO DISTANTE. nada de percussivo — duas camadas de ruído que
     respiram em ritmos de propósito incomensuráveis (.07 / .045 / .021 Hz), então o ambiente
     nunca repete um ciclo audível: é orgânico, úmido e vivo sem nunca virar padrão */
  const gg=c.createGain();gg.gain.value=0;gg.connect(c.destination);
  /* 1) a terra: ruído marrom num passa-baixa RESSONANTE cujo corte vagueia devagar —
     é o que separa "algo mole se remexendo lá embaixo" de um chiado parado */
  const gsrc=c.createBufferSource();gsrc.buffer=buf;gsrc.loop=true;
  const gf=c.createBiquadFilter();gf.type="lowpass";gf.frequency.value=138;gf.Q.value=7;
  gsrc.connect(gf);gf.connect(gg);gsrc.start();
  const glf=c.createOscillator();glf.type="sine";glf.frequency.value=.07;
  const glg=c.createGain();glg.gain.value=66;glf.connect(glg);glg.connect(gf.frequency);glf.start();
  /* 2) o vento: ruído branco num passa-banda que VARRE devagar (.021Hz = uma passagem a cada
     ~48s), com o volume indo e voltando num LFO diferente. rajada que chega, passa pelas
     folhas e vai embora. o ganho fica em .3 ± .28: entre rajadas quase silencia */
  const wbuf=c.createBuffer(1,n,c.sampleRate),wch=wbuf.getChannelData(0);
  for(let i=0;i<n;i++)wch[i]=(Math.random()*2-1)*.5;
  const wsrc=c.createBufferSource();wsrc.buffer=wbuf;wsrc.loop=true;
  const wf=c.createBiquadFilter();wf.type="bandpass";wf.frequency.value=540;wf.Q.value=.85;
  const wgn=c.createGain();wgn.gain.value=.3;
  wsrc.connect(wf);wf.connect(wgn);wgn.connect(gg);wsrc.start();
  const wlf=c.createOscillator();wlf.type="sine";wlf.frequency.value=.045;
  const wlg=c.createGain();wlg.gain.value=.28;wlf.connect(wlg);wlg.connect(wgn.gain);wlf.start();
  const wsw=c.createOscillator();wsw.type="sine";wsw.frequency.value=.021;
  const wswg=c.createGain();wswg.gain.value=320;wsw.connect(wswg);wswg.connect(wf.frequency);wsw.start();
  AUD.ctx=c;AUD.gain=g;AUD.ogain=og;AUD.vgain=vg;AUD.agn=ag;AUD.ajn=jg;AUD.pgn=pgn;AUD.ggn=gg;return true;}catch(e){return false;}}
function audOff(){clearTimeout(AUD.timer);AUD.timer=null;AUD.on=false;_obsAperto=0;
 if(!AUD.ctx)return;try{const t=AUD.ctx.currentTime;
  for(const g of [AUD.gain.gain,AUD.ogain.gain]){g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.4);}}catch(e){}}
/* O APERTO: durante um tempo depois do ócio, a respiração fica mais funda e mais curta — quem
   está do outro lado chegou mais perto. o relógio é do Observação (obsAperta) */
let _obsAperto=0;
function audBreath(){if(!AUD.on||!AUD.ctx)return;
 const b=bandOf(S.ruido||0),t=AUD.ctx.currentTime,ap=performance.now()<_obsAperto;
 const pico=(b>=5?.02:.012)*(ap?1.5:1);
 try{const g=AUD.gain.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);
  g.linearRampToValueAtTime(pico,t+(ap?1.9:3.2));g.linearRampToValueAtTime(0,t+(ap?5.4:8));}catch(e){}
 AUD.timer=setTimeout(audBreath,((ap?5:9)+Math.random()*(ap?6:11))*1000);}
function audSync(want,b){
 if(!want||!AUD.gest)return audOff();
 if(!audBuild())return;
 if(AUD.ctx.state==="suspended")AUD.ctx.resume().catch(()=>{});
 try{AUD.ogain.gain.setTargetAtTime(b>=5?.006:0,AUD.ctx.currentTime,2);}catch(e){}
 if(!AUD.on){AUD.on=true;audBreath();}}

/* ============ ESCOPOFOBIA — Risco Observação ============
   o Vazio SUBTRAI, o Germe INVADE. a Observação faz uma coisa só, e é a mais simples de todas:
   ela OLHA. o piloto antigo pedia desculpa por isso — um borrão CSS a 12% de opacidade, quase
   invisível de propósito. agora o olho é o PROTAGONISTA, geometria de verdade em canvas
   próprio, em cinco camadas:

   1. O OLHO         — esclera em amêndoa, íris com fibras e limbo, pupila que DILATA quando ele
      para para encarar e contrai quando você se mexe, vasos vermelhos a partir da banda 4. o
      corpo dele persegue o cursor com atraso e nunca alcança (fica na periferia do seu olhar);
      a íris, essa mira você direto — o corpo chega atrasado, o olhar não.
      e, se você ficar 4s parado, ele se centraliza e ENCARA.
   2. O REGISTRO     — quanto tempo você deixou o cursor parado em cima do mesmo texto morto.
      passando de ~900ms, os cantos daquele retângulo ganham uma mira de câmera que aparece
      depressa e apaga devagar: o rastro de "isto foi visto". vários coexistem, cada um no seu
      tempo. e enquanto o retângulo cair na sua zona ativa ele NÃO é desenhado nem envelhece —
      o registro só se revela depois que você sai de cima, que é quando ele assusta.
   3. SER VISTO DE VOLTA — só por gatilho (TRIG.obs), nunca por timer solto: a borda do que você
      acabou de clicar pisca de volta para você.
   4. O VIDRO        — um glint diagonal atravessa a tela uma vez. raro, sutil, maior nas bandas
      altas: lembra que existe uma superfície entre você e a ficha, e que ela tem um lado de lá.
   5. O PISCAR       — banda 5, carência de 90 a 180s: a tela inteira fecha e abre em ~120ms,
      como uma pálpebra. nunca com modal aberto, nunca durante edição de campo.

   e o CENTRO DO PALCO costura tudo: de vez em quando (e SEMPRE quando você fica ocioso) o olho
   migra da periferia para o meio da tela e cresce. se a zona sagrada estiver bem ali, ele não
   desiste — muda para o quadrante mais livre. voltar a se mexer o faz recuar depressa.

   o gate é a regra 4 da base; o canvas, o cursor, a zona proibida, o loop e o teardown também.
   nada aqui toca S, nem .value, nem innerHTML: canvas pointer-events:none e uma classe. */
const obsModal=()=>$("modal").classList.contains("on");
/* digitando AGORA: nem a pálpebra nem o centro do palco atropelam quem está escrevendo */
const obsDigita=()=>{const a=document.activeElement;return !!(a&&TXIN(a));};

const OEYE=[0,.085,.10,.12,.145,.17];    /* meia-largura do olho em fração de min(W,H), por banda */
const OALF=[0,.42,.55,.7,.86,1];         /* e o quanto ele se deixa ver por dentro */
const OREG=6;                            /* registros simultâneos */

const OBS=new ClimateEffect({id:"obs",cv:"fx-eye",cv2:"fx-tinta",zr:110,pad:24,
 state:{ex:0,ey:0,r:0,r0:0,pup:.4,hip:1,hipD:1,lid:1,bl:-1,seed:Math.random()*97,init:false,
  stg:0,stgx:0,stgy:0,stgf:0,stgL:-1e9,       /* o centro do palco */
  regs:[],hEl:null,hAcc:0,hT:0,               /* o registro */
  fls:[],gl:null,glL:-1e9,                    /* o flash e o vidro */
  lidP:0,lidD:120,lidN:-1,lidOn:false},       /* a pálpebra do topo */
 mount(){OBS.init=false;OBS.lidN=-1;},
 tear(){OBS.regs.length=0;OBS.fls.length=0;OBS.gl=null;
  OBS.hEl=null;OBS.hAcc=0;OBS.stg=0;OBS.stgf=0;OBS.bl=-1;OBS.lid=1;
  OBS.lidP=0;obsLidOff();},
 /* a banda caiu: o que só existia lá em cima some junto */
 band(b){if(b<5&&(OBS.lidOn||OBS.lidP>0)){OBS.lidP=0;obsLidOff();OBS.dirty=true;}
  if(b<2&&OBS.gl){OBS.gl=null;OBS.dirty=true;}},
 step:obsStep,draw:obsDraw});

/* ---------- o passo por frame ---------- */
function obsStep(dt,t){
 const b=bandOf(S.ruido||0);
 OBS.r0=Math.min(OBS.W,OBS.H)*OEYE[b];
 if(!OBS.init){OBS.init=true;OBS.ex=naMesa(OBS.W*.5,OBS.r0*.55);OBS.ey=OBS.H*.45;OBS.r=OBS.r0*.55;OBS.dirty=true;}
 /* enquanto a pálpebra corre ela é a ÚNICA coisa na tela: piscar é não ver nada */
 if(OBS.lidP>0){OBS.lidP+=dt;OBS.dirty=true;
  if(OBS.lidP>=OBS.lidD){OBS.lidP=0;obsLidOff();}
  return;}
 if(OBS.lidOn)obsLidOff();   /* a tela nunca fica presa fechada: sem fase, sem pálpebra */
 obsLidTenta(t,b);
 const parado=t-OBS.mt>4000;
 obsStgStep(dt,t,b,parado);
 obsOlhoStep(dt,t,parado);
 obsRegStep(dt,t,b);
 obsFlsStep(dt);
 obsGlintStep(dt,b);}

/* ---------- camada 1: O OLHO ---------- */
/* a distância mínima do CENTRO do olho ao cursor para a caixa inteira ficar fora da zona: zr
   mais a diagonal até o canto dela. usar só a meia-largura deixaria o canto entrar na zona
   quando o cursor viesse na diagonal — que é metade das aproximações */
const obsRaio=()=>OBS.zr+Math.hypot(OBS.r,OBS.r*.6);
/* o alvo do CORPO. ele persegue, mas nunca chega: o ponto que ele busca é o cursor empurrado
   para longe do miolo da tela, a uma distância que já garante a zona sagrada por construção.
   é isso que o mantém na periferia do seu olhar */
function obsAlvo(){const W=OBS.W,H=OBS.H;
 let dx=OBS.mx-W*.5,dy=OBS.my-H*.5;
 let l=Math.hypot(dx,dy);
 if(l<1){dx=0;dy=-1;l=1;}
 const d=obsRaio()*1.03;
 const x=Math.max(-OBS.r*.35,Math.min(W+OBS.r*.35,OBS.mx+dx/l*d));
 const y=Math.max(-OBS.r*.3,Math.min(H+OBS.r*.3,OBS.my+dy/l*d));
 return [naMesa(x,OBS.r),y];}   /* o corpo dele mora na mesa, em volta do papel */
/* a rede da regra 3, e ela NÃO amortece: você pode pular com o mouse para cima dele, e o campo
   em foco pode nascer embaixo dele — nos dois casos a caixa é projetada para fora no mesmo
   frame. empurrão suave aqui seria uma exceção, e a regra 3 não tem exceção. o ângulo é
   preservado nos dois empurrões, então ele desliza para fora em vez de saltar para longe */
function obsFuga(){
 const R=OBS.r,ry=R*.6;let m=false;
 for(let k=0;k<3;k++){let bateu=false;
  /* o cursor vivo é um círculo: o centro sai para o raio mínimo que já garante a caixa inteira */
  if(performance.now()-OBS.mt<5000&&OBS.mx>-1e3){const min=obsRaio();
   let dx=OBS.ex-OBS.mx,dy=OBS.ey-OBS.my,l=Math.hypot(dx,dy);
   if(l<min){if(l<1){dx=0;dy=-1;l=1;}
    OBS.ex=OBS.mx+dx/l*min;OBS.ey=OBS.my+dy/l*min;bateu=true;}}
  /* o campo em foco é retângulo: ele sai pelo lado mais perto, que é o menor deslocamento
     que resolve a sobreposição */
  const f=OBS.fz;
  if(f&&OBS.ex-R<f.r&&OBS.ex+R>f.l&&OBS.ey-ry<f.b&&OBS.ey+ry>f.t){
   const e=[f.l-(OBS.ex+R),f.r-(OBS.ex-R),f.t-(OBS.ey+ry),f.b-(OBS.ey-ry)];
   let i=0;for(let j=1;j<4;j++)if(Math.abs(e[j])<Math.abs(e[i]))i=j;
   if(i<2)OBS.ex+=e[i];else OBS.ey+=e[i];
   bateu=true;}
  if(!bateu)break;
  m=true;}
 return m;}
function obsOlhoStep(dt,t,parado){
 let gx,gy,k,tr;
 if(OBS.stg>0&&!OBS.stgf){gx=OBS.stgx;gy=OBS.stgy;k=.0011;tr=OBS.r0*1.85;} /* centro do palco */
 else if(OBS.stgf){const a=obsAlvo();gx=a[0];gy=a[1];k=.0034;tr=OBS.r0;}   /* você voltou: recua */
 else if(parado){gx=naMesa(OBS.W*.5,OBS.r0*1.14);gy=OBS.H*.45;k=.00036;tr=OBS.r0*1.14;}        /* encara de frente */
 else{const a=obsAlvo();gx=a[0];gy=a[1];k=.00168;tr=OBS.r0;}
 const kk=Math.min(1,k*dt);
 const nx=OBS.ex+(gx-OBS.ex)*kk,ny=OBS.ey+(gy-OBS.ey)*kk;
 const nr=OBS.r+(tr-OBS.r)*Math.min(1,(OBS.stgf?.0022:.0011)*dt);
 if(Math.abs(nx-OBS.ex)>.12||Math.abs(ny-OBS.ey)>.12||Math.abs(nr-OBS.r)>.06)OBS.dirty=true;
 OBS.ex=nx;OBS.ey=ny;OBS.r=nr;
 if(obsFuga())OBS.dirty=true;
 /* a pupila: aberta quando ele encara, fechada quando você se mexe. é o detalhe que mais
    denuncia atenção num olho de verdade, e custa um lerp */
 const pt=OBS.stg>0&&!OBS.stgf?1:(parado?.85:.3);
 const np=OBS.pup+(pt-OBS.pup)*Math.min(1,.0009*dt);
 /* o limiar é só da repintura: se ele também travasse a ATRIBUIÇÃO, a pupila parava a meio
    caminho para sempre — o passo fica menor que o limiar antes de a dilatação terminar */
 if(Math.abs(np-OBS.pup)>.002)OBS.dirty=true;
 OBS.pup=np;
 /* O HIPPUS: a pupila de um olho vivo nunca fica parada. dois senos de períodos
    incomensuráveis (~3,1s e ~7,3s) somados, ±3,5% do raio — o bastante para o olho não
    parecer congelado, pouco o bastante para não competir com a dilatação de verdade.
    é um FATOR à parte, multiplicado só na hora de desenhar: OBS.pup continua sendo só o que
    o ócio e o centro do palco pediram, e nenhuma das duas animações sente isto.
    o hipD guarda o valor da última repintura: comparar com o do frame anterior nunca
    acumularia diferença, e o tremor não sairia do lugar com o olho parado */
 const hz=t/1000;
 OBS.hip=1+.035*(Math.sin(hz*2.03)*.62+Math.sin(hz*.86)*.38);
 if(Math.abs(OBS.hip-OBS.hipD)*OBS.r*.15>.1){OBS.hipD=OBS.hip;OBS.dirty=true;}
 /* a piscada dele mesmo (gatilho resource): fecha e abre em ~210ms */
 if(OBS.bl>=0){OBS.bl+=dt;const p=OBS.bl/210;
  if(p>=1){OBS.bl=-1;OBS.lid=1;}else OBS.lid=Math.abs(Math.cos(p*Math.PI));
  OBS.dirty=true;}}

/* os vasos: nascem nos cantos da amêndoa e correm para dentro. o traçado sai do seed do olho,
   não do acaso do frame — senão eles piscariam a cada repintura */
function obsVasos(c,x,y,R,ry,A,b){const n=b>=5?6:3;
 c.lineWidth=Math.max(.5,R*.008);
 for(let i=0;i<n;i++){const s=OBS.seed+i*3.7,ld=i%2?1:-1;
  let px=x+ld*R*.95,py=y+(ld<0?ry*.10:-ry*.14)+Math.sin(s*1.9)*ry*.34;
  c.strokeStyle=`rgba(152,44,36,${Math.min(1,(.15+.12*(Math.sin(s*2.3)*.5+.5))*A).toFixed(3)})`;
  c.beginPath();c.moveTo(px,py);
  for(let k=1;k<=4;k++){px-=ld*R*.16;py+=Math.sin(s+k*1.7)*ry*.17;c.lineTo(px,py);}
  c.stroke();}}

/* --- A SILHUETA: uma amêndoa, não uma elipse. o que separa as duas é a assimetria, e ela é
   toda anatômica: o canto interno fica mais BAIXO que o externo; a pálpebra de cima sobe alto
   e cedo, com o pico do lado interno; a de baixo é bem mais rasa e afunda do lado externo. os
   cantos são pontas ROMBAS — quem as arredonda é a espessura do próprio traço, com junta e
   ponta redondas, e não uma quina desenhada.
   as três curvas só APENSAM ao caminho corrente (quem faz o moveTo é quem chama), porque a
   mesma silhueta é usada fechada no recorte e aberta nos dois contornos: assim o recheio e o
   contorno não têm como sair de sincronia.
   o envelope inteiro cabe em R x .6R em volta do centro — a mesma caixa que a zona proibida
   já usava antes desta pintura, então nada aqui mexe na regra 3 */
const obsCi=(c,x,y,R,ry)=>c.moveTo(x-R,y+ry*.10);   /* canto interno: mais baixo, mais romba */
const obsCo=(c,x,y,R,ry)=>c.moveTo(x+R,y-ry*.14);   /* canto externo: mais alto, mais puxado */
const obsSup=(c,x,y,R,ry)=>c.bezierCurveTo(x-R*.56,y-ry*1.20,x+R*.18,y-ry*1.13,x+R,y-ry*.14);
const obsInf=(c,x,y,R,ry)=>c.bezierCurveTo(x+R*.30,y+ry*.86,x-R*.46,y+ry*.74,x-R,y+ry*.10);

function obsOlhoDraw(c){
 const b=bandOf(S.ruido||0),R=OBS.r,ry=R*.58*OBS.lid;
 if(R<6||ry<1.2)return;
 const x=OBS.ex,y=OBS.ey,A=Math.min(1,OALF[b]*(OBS.stg>0&&!OBS.stgf?1.12:1));
 if(A<=.01)return;
 /* a ponta redonda do traço transborda meia espessura para fora do canto. a silhueta é
    construída sobre um R já descontado disso, então o desenho INTEIRO — cap incluído — para
    exatamente em ±R: a caixa que a zona proibida usa continua valendo ao pixel */
 const lw=Math.max(1,R*.017),Rx=R-lw*.5;
 c.save();c.lineJoin="round";c.lineCap="round";
 c.beginPath();obsCi(c,x,y,Rx,ry);obsSup(c,x,y,Rx,ry);obsInf(c,x,y,Rx,ry);c.closePath();
 /* a esclera. ela NÃO sai do cor() do tema: uma esclera dourada fica ictérica, e — o que
    importa mais — uma esclera escura não deixa o anel limbal existir. o anel é escuro; se o
    que está do lado dele também for escuro, não há fronteira nenhuma para ver, e a íris volta
    a flutuar. então aqui entra um cinza QUENTE e dessaturado, o branco do olho visto numa sala
    sem luz: claro o bastante para o limbo recortar contra ele, longe o bastante do branco para
    não gritar no meio de uma paleta que é toda penumbra */
 const sg=c.createRadialGradient(x,y+ry*.08,R*.06,x,y-ry*.16,R);
 sg.addColorStop(0,`rgba(170,160,140,${Math.min(1,.82*A).toFixed(3)})`);
 sg.addColorStop(.5,`rgba(126,117,99,${Math.min(1,.62*A).toFixed(3)})`);
 sg.addColorStop(.82,`rgba(76,69,56,${Math.min(1,.4*A).toFixed(3)})`);
 sg.addColorStop(1,`rgba(44,40,32,${Math.min(1,.22*A).toFixed(3)})`);
 c.fillStyle=sg;c.fill();
 c.save();c.clip();       /* daqui para baixo, nada escapa da abertura */
 if(b>=4)obsVasos(c,x,y,R,ry,A,b);

 /* --- A ÍRIS. ela se desloca DENTRO da esclera na direção do cursor: o corpo do olho chega
    atrasado, mas o olhar já está em você. parado há muito tempo, ela volta ao centro e encara.
    e ela mora ALTA na abertura — a pálpebra de cima quase encosta nela, a de baixo deixa
    esclera à mostra. é essa assimetria que faz um olho parecer aberto em vez de arregalado --- */
 let gx=OBS.mx,gy=OBS.my;
 if(performance.now()-OBS.mt>4000||gx<0){gx=OBS.W*.5;gy=OBS.H*.5;}
 let ox=gx-x,oy=gy-y;const ol=Math.hypot(ox,oy)||1,om=Math.min(1,ol/(R*3));
 ox=ox/ol*om*R*.24;oy=oy/ol*om*ry*.30;
 const ir=Math.min(R*.4,ry*.74),ix=x+ox,iy=y-ry*.17+oy;
 const pr=ir*(.2+.3*OBS.pup)*OBS.hip;   /* o hip é o tremor de fundo, calculado no passo */
 /* a íris é um DISCO, e ela continua colorida até a borda. deixá-la apagar para o preto no
    limbo — que era o que estava aqui — dissolve justamente a fronteira que faz o olho existir:
    sem borda entre íris e esclera, o que sobra é um halo aceso, e halo aceso é ícone.
    quem fecha a íris é o anel limbal logo abaixo, não o fade.
    o miolo do gradiente é deslocado para cima e para a esquerda: a íris fica acesa do lado de
    onde vem a luz, e é o mesmo lado do brilho lá embaixo */
 const ig=c.createRadialGradient(ix-ir*.18,iy-ir*.2,ir*.12,ix,iy,ir);
 ig.addColorStop(0,OBS.cor(.92,Math.min(1,.9*A)));
 ig.addColorStop(.34,OBS.cor(1,Math.min(1,.95*A)));
 ig.addColorStop(.66,OBS.cor(.8,Math.min(1,.95*A)));
 ig.addColorStop(.9,OBS.cor(.62,Math.min(1,.95*A)));
 ig.addColorStop(1,OBS.cor(.52,Math.min(1,.95*A)));
 c.fillStyle=ig;c.beginPath();c.arc(ix,iy,ir,0,6.2832);c.fill();
 /* as fibras: POUCAS, finas e de opacidade baixa — é textura, não desenho de raios. o ângulo,
    o comprimento, o brilho e o arqueamento de cada uma saem do vnz do jardim (três senos de
    frequências incomensuráveis), então elas não são nem regulares nem sorteadas. e elas
    arqueiam de leve: fibra reta demais vira raio de sol */
 const nf=34;c.lineWidth=Math.max(.5,ir*.022);
 for(let i=0;i<nf;i++){
  const a=i/nf*6.2832+vnz(OBS.seed,i)*.055;
  const r0=pr*1.04,r1=ir*(.80+vnz(OBS.seed*1.9,i)*.13),mr=(r0+r1)*.5;
  const bw=vnz(OBS.seed*3.3,i)*.05;
  c.strokeStyle=OBS.cor(.95,Math.min(1,(.06+.10*(vnz(OBS.seed*2.7,i)*.5+.5))*A));
  c.beginPath();
  c.moveTo(ix+Math.cos(a)*r0,iy+Math.sin(a)*r0);
  c.quadraticCurveTo(ix+Math.cos(a+bw)*mr,iy+Math.sin(a+bw)*mr,
   ix+Math.cos(a)*r1,iy+Math.sin(a)*r1);
  c.stroke();}

 /* --- O ANEL LIMBAL. é o detalhe de maior impacto: sem ele a íris flutua POR CIMA da esclera;
    com ele ela fica ENCAIXADA. vem em duas passadas — um halo escuro e macio primeiro, para a
    transição não ter costura, e por cima um traço fino e opaco na borda exata. a cor é quase
    preta, mas puxada para o --ecd do tema: preto puro destoaria de tudo o mais em cena --- */
 const lg=c.createRadialGradient(ix,iy,ir*.88,ix,iy,ir*1.2);
 lg.addColorStop(0,OBS.cor(.16,0));
 lg.addColorStop(.38,OBS.cor(.16,Math.min(1,.5*A)));    /* o pico do halo cai em cima da borda */
 lg.addColorStop(.72,OBS.cor(.14,Math.min(1,.26*A)));
 lg.addColorStop(1,OBS.cor(.12,0));
 c.fillStyle=lg;c.beginPath();c.arc(ix,iy,ir*1.2,0,6.2832);c.fill();
 c.strokeStyle=OBS.cor(.14,Math.min(1,.95*A));c.lineWidth=Math.max(1,ir*.045);
 c.beginPath();c.arc(ix,iy,ir*.98,0,6.2832);c.stroke();

 /* a pupila é buraco, não cor — e a borda dela não é uma faca: uma sombra curtíssima por fora
    tira o recorte de vetor que denunciava o ícone */
 c.fillStyle=`rgba(0,0,0,${Math.min(1,.95*A).toFixed(3)})`;
 c.beginPath();c.arc(ix,iy,pr,0,6.2832);c.fill();
 const pg=c.createRadialGradient(ix,iy,pr*.9,ix,iy,pr*1.2);
 pg.addColorStop(0,`rgba(0,0,0,${Math.min(1,.55*A).toFixed(3)})`);
 pg.addColorStop(1,"rgba(0,0,0,0)");
 c.fillStyle=pg;c.beginPath();c.arc(ix,iy,pr*1.2,0,6.2832);c.fill();

 /* --- A ÓRBITA: a pálpebra de cima projeta sombra na esclera E na íris, e os cantos ficam
    fundos. sem isto a esclera é uma chapa de cor uniforme, que é o que mais denuncia ícone.
    entra DEPOIS da íris de propósito: a sombra é da órbita inteira, não de cada peça --- */
 /* o degradê é medido pela ABERTURA, não por um retângulo qualquer: começar acima da pálpebra
    gastava a parte forte da rampa fora do olho, e a esclera saía uniforme — que é exatamente
    o que Parte 5 pede para não acontecer */
 const og=c.createLinearGradient(0,y-ry*.9,0,y+ry*.62);
 og.addColorStop(0,`rgba(0,0,0,${Math.min(1,.62*A).toFixed(3)})`);
 og.addColorStop(.3,`rgba(0,0,0,${Math.min(1,.22*A).toFixed(3)})`);
 og.addColorStop(.62,"rgba(0,0,0,0)");
 og.addColorStop(1,`rgba(0,0,0,${Math.min(1,.26*A).toFixed(3)})`);
 c.fillStyle=og;c.fillRect(x-R*1.02,y-ry*1.1,R*2.04,ry*1.9);
 for(const s of [-1,1]){const qx=x+s*R*.94,qy=y+(s<0?ry*.1:-ry*.14);
  const qg=c.createRadialGradient(qx,qy,0,qx,qy,R*.5);
  qg.addColorStop(0,`rgba(0,0,0,${Math.min(1,.5*A).toFixed(3)})`);
  qg.addColorStop(1,"rgba(0,0,0,0)");
  c.fillStyle=qg;c.beginPath();c.arc(qx,qy,R*.5,0,6.2832);c.fill();}

 /* --- O BRILHO. alto e à esquerda, nunca no centro da pupila: é o que diz que existe uma
    fonte de luz na sala e que esta superfície é MOLHADA. mole nas bordas, branco só no miolo
    e puxando para a cor do ambiente da própria ficha em volta — branco chapado vira adesivo.
    entra por último, depois da sombra da órbita: brilho especular não recebe sombra.
    e ele anda com a pupila, porque está grudado na córnea, não na tela --- */
 const hx=ix-ir*.34,hy=iy-ir*.4,hr=Math.max(1.6,ir*.24);
 const hg=c.createRadialGradient(hx,hy,0,hx,hy,hr);
 hg.addColorStop(0,`rgba(255,253,246,${Math.min(1,.62*A).toFixed(3)})`);
 hg.addColorStop(.42,OBS.cor(1,Math.min(1,.3*A)));
 hg.addColorStop(1,OBS.cor(1,0));
 c.fillStyle=hg;c.beginPath();c.arc(hx,hy,hr,0,6.2832);c.fill();
 /* e um segundo minúsculo do outro lado, o reflexo de rebote: é ele que fecha a sensação de
    superfície úmida em vez de disco pintado */
 const wx=ix+ir*.3,wy=iy+ir*.34,wr=Math.max(1,ir*.1);
 const wg=c.createRadialGradient(wx,wy,0,wx,wy,wr);
 wg.addColorStop(0,`rgba(255,250,232,${Math.min(1,.22*A).toFixed(3)})`);
 wg.addColorStop(1,"rgba(255,250,232,0)");
 c.fillStyle=wg;c.beginPath();c.arc(wx,wy,wr,0,6.2832);c.fill();
 c.restore();

 /* o contorno das pálpebras. é ELE que faz a silhueta de olho aparecer por trás dos painéis:
    sem contorno, o que sobra num vão de 20px é um borrão dourado. a de cima é mais forte que
    a de baixo — é a que tem cílio e peso */
 c.lineWidth=lw;
 c.strokeStyle=OBS.cor(.7,Math.min(1,.72*A));
 c.beginPath();obsCi(c,x,y,Rx,ry);obsSup(c,x,y,Rx,ry);c.stroke();
 c.strokeStyle=OBS.cor(.52,Math.min(1,.55*A));
 c.beginPath();obsCo(c,x,y,Rx,ry);obsInf(c,x,y,Rx,ry);c.stroke();
 /* e a prega da pálpebra de cima, um traço acima e mais fraco: é o que dá PÁLPEBRA em vez de
    lente, e acompanha a assimetria da curva que está por baixo */
 c.strokeStyle=OBS.cor(.34,Math.min(1,.3*A));c.lineWidth=Math.max(.7,R*.009);
 c.beginPath();c.moveTo(x-R*.8,y-ry*.16);
 c.bezierCurveTo(x-R*.42,y-ry*1.25,x+R*.2,y-ry*1.25,x+R*.84,y-ry*.4);c.stroke();
 c.restore();}

/* ---------- camada 2: O REGISTRO ---------- */
/* quem está sob o cursor? um elementFromPoint a cada ~190ms — nunca por frame. passando de
   900ms no mesmo texto morto, aquilo fica REGISTRADO */
function obsRegStep(dt,t,b){
 if(t-OBS.hT>190){OBS.hT=t;
  let el=null;
  if(t-OBS.mt<5000&&OBS.mx>=0&&OBS.my>=0){
   const n=document.elementFromPoint(OBS.mx,OBS.my),cd=n&&n.closest&&n.closest(TXSEL);
   if(cd&&txMorto(cd))el=cd;}
  if(el!==OBS.hEl){OBS.hEl=el;OBS.hAcc=0;}
  else if(el&&OBS.hAcc>=0){OBS.hAcc+=190;
   if(OBS.hAcc>=900){OBS.hAcc=-1;obsReg(el);}}
  /* a ficha rerenderiza e rola: os retângulos são reconferidos no mesmo relógio */
  for(let i=OBS.regs.length-1;i>=0;i--){const g=OBS.regs[i];
   if(!g.el.isConnected){OBS.regs.splice(i,1);OBS.dirty=true;continue;}
   const r=g.el.getBoundingClientRect();
   const blk=r.width<8||r.bottom<2||r.top>OBS.H-2||
    OBS.forbBox({l:r.left,r:r.right,t:r.top,b:r.bottom});
   if(!blk){g.q.l=r.left;g.q.r=r.right;g.q.t=r.top;g.q.b=r.bottom;}
   if(blk!==g.blk){g.blk=blk;OBS.dirty=true;}}}
 for(let i=OBS.regs.length-1;i>=0;i--){const g=OBS.regs[i];
  /* na zona sagrada ele não é desenhado NEM envelhece: o "isto foi visto" espera você sair de
     cima. mas não espera para sempre — quatorze segundos abafado e o rastro se perde */
  if(g.blk){g.wait+=dt;if(g.wait>14000){OBS.regs.splice(i,1);OBS.dirty=true;}continue;}
  if(g.t<1){g.t=Math.min(1,g.t+dt/220);OBS.dirty=true;}   /* aparece depressa */
  else{g.a-=dt/g.life;OBS.dirty=true;                     /* e apaga bem devagar */
   if(g.a<=0){OBS.regs.splice(i,1);}}}}
function obsReg(el){
 if(!OBS.on||!el||!el.isConnected||!el.getBoundingClientRect)return;
 for(const g of OBS.regs)if(g.el===el)return;
 const r=el.getBoundingClientRect();
 if(r.width<40||r.height<9||r.height>90||r.top<4||r.bottom>innerHeight-4)return;
 const b=bandOf(S.ruido||0);
 OBS.regs.push({el,q:{l:r.left,r:r.right,t:r.top,b:r.bottom},t:0,a:1,wait:0,blk:true,
  life:5000+b*1400+Math.random()*3000});
 while(OBS.regs.length>OREG)OBS.regs.shift();
 OBS.dirty=true;}
/* a mira: só os cantos, como visor de câmera. o retângulo inteiro seria moldura; o canto é
   enquadramento, e enquadramento é alguém decidindo o que olhar */
function obsRegDraw(c,g){
 const q=g.q,L=Math.min(18,(q.r-q.l)*.28,(q.b-q.t)*1.2)*g.t;
 if(L<1.5)return;
 const P=3,l=q.l-P,r=q.r+P,tp=q.t-P,bt=q.b+P;
 c.strokeStyle=climTinta(Math.min(1,.5*g.a));c.lineWidth=1;
 c.beginPath();
 c.moveTo(l,tp+L);c.lineTo(l,tp);c.lineTo(l+L,tp);
 c.moveTo(r-L,tp);c.lineTo(r,tp);c.lineTo(r,tp+L);
 c.moveTo(l,bt-L);c.lineTo(l,bt);c.lineTo(l+L,bt);
 c.moveTo(r-L,bt);c.lineTo(r,bt);c.lineTo(r,bt-L);
 c.stroke();}

/* ---------- camada 3: SER VISTO DE VOLTA ---------- */
/* você clicou; a borda daquilo pisca de volta. nunca por cima de quem está digitando ali */
function obsFlash(d){
 if(!OBS.on||obsModal())return;
 const el=d&&d.el;
 if(!el||!el.isConnected||!el.getBoundingClientRect)return;
 if(el===document.activeElement&&TXIN(el))return;
 if(obsDigita())return;
 const r=el.getBoundingClientRect();
 if(r.width<10||r.height<6||r.bottom<2||r.top>innerHeight-2)return;
 OBS.fls.push({q:{l:r.left,r:r.right,t:r.top,b:r.bottom},t:0});
 while(OBS.fls.length>3)OBS.fls.shift();
 OBS.dirty=true;}
function obsFlsStep(dt){
 for(let i=OBS.fls.length-1;i>=0;i--){const f=OBS.fls[i];
  f.t+=dt/300;OBS.dirty=true;
  if(f.t>=1)OBS.fls.splice(i,1);}}
function obsFlsDraw(c,f){
 const a=Math.sin(Math.PI*Math.min(1,f.t));if(a<=.02)return;
 const q=f.q,w=q.r-q.l,h=q.b-q.t;
 c.strokeStyle=climTinta(Math.min(1,.6*a));c.lineWidth=1.4;
 c.strokeRect(q.l-1.5,q.t-1.5,w+3,h+3);
 c.strokeStyle=climTinta(Math.min(1,.16*a));c.lineWidth=4;
 c.strokeRect(q.l-3.5,q.t-3.5,w+7,h+7);}

/* ---------- camada 4: O VIDRO ---------- */
/* uma faixa de brilho atravessa a tela UMA vez. é o reflexo de uma superfície que está entre
   você e a ficha — e que portanto tem um lado de lá */
function obsGlint(){
 if(!OBS.on||OBS.gl)return;
 const b=bandOf(S.ruido||0),now=performance.now();
 if(now-OBS.glL<45000)return;
 OBS.glL=now;
 OBS.gl={p:0,dur:1500+Math.random()*900,ang:-1.0+Math.random()*.45,
  w:Math.min(OBS.W,OBS.H)*(.1+b*.035),a:.05+b*.02};
 OBS.dirty=true;}
function obsGlintStep(dt,b){
 if(OBS.gl){OBS.gl.p+=dt/OBS.gl.dur;OBS.dirty=true;if(OBS.gl.p>=1)OBS.gl=null;return;}
 if(b<2)return;
 if(Math.random()<(b>=4?.0000035:.0000012)*dt)obsGlint();}
function obsGlintDraw(c){
 const G=OBS.gl,W=OBS.W,H=OBS.H,D=Math.hypot(W,H),a=G.a*Math.sin(Math.PI*G.p);
 c.save();c.translate(W*.5,H*.5);c.rotate(G.ang);
 const x=(G.p*2-1)*D*.62;
 const g=c.createLinearGradient(x-G.w,0,x+G.w,0);
 g.addColorStop(0,OBS.cor(1,0));
 g.addColorStop(.42,OBS.cor(1,Math.min(1,a*.45)));
 g.addColorStop(.5,OBS.cor(1,Math.min(1,a)));
 g.addColorStop(.58,OBS.cor(1,Math.min(1,a*.45)));
 g.addColorStop(1,OBS.cor(1,0));
 c.fillStyle=g;c.fillRect(-D,-D,D*2,D*2);
 c.restore();}
/* a faixa varre a tela INTEIRA, e a regra 3 não abre exceção para luz. as outras camadas
   evitam a zona por geometria; nesta o furo é feito a bisturi, logo depois do vidro e antes
   de qualquer outra coisa entrar no canvas */
function obsFuro(c){
 const f=OBS.fz,viva=performance.now()-OBS.mt<5000&&OBS.mx>-1e3;
 if(!f&&!viva)return;
 c.save();c.globalCompositeOperation="destination-out";
 if(viva){const R=OBS.zr*1.3;
  const g=c.createRadialGradient(OBS.mx,OBS.my,OBS.zr*.5,OBS.mx,OBS.my,R);
  g.addColorStop(0,"rgba(0,0,0,1)");g.addColorStop(1,"rgba(0,0,0,0)");
  c.fillStyle=g;c.beginPath();c.arc(OBS.mx,OBS.my,R,0,6.2832);c.fill();}
 if(f){c.fillStyle="rgba(0,0,0,1)";c.fillRect(f.l,f.t,f.r-f.l,f.b-f.t);}
 c.restore();}

/* ---------- camada 5: O PISCAR ---------- */
/* só no topo, e raro. a classe sobe o canvas acima da ficha inteira por ~120ms — é o único
   momento em que este Risco fica na frente de alguma coisa, e ele devolve na hora */
function obsLidOff(){if(OBS.lidOn){OBS.lidOn=false;document.body.classList.remove("obs-lid");}}
function obsLidTenta(t,b){
 if(b<5||OBS.lidP>0)return;
 if(OBS.lidN<0){OBS.lidN=t+(90+Math.random()*90)*1000;return;}
 if(t<OBS.lidN)return;
 /* modal aberto ou campo em edição: ADIA, não cancela. a pálpebra espera a hora dela */
 if(obsModal()||obsDigita()||document.hidden){OBS.lidN=t+12000;return;}
 OBS.lidN=t+(90+Math.random()*90)*1000;
 OBS.lidD=90+Math.random()*60;OBS.lidP=.001;
 OBS.lidOn=true;document.body.classList.add("obs-lid");OBS.dirty=true;}

/* ---------- o centro do palco ---------- */
/* distância de um ponto à caixa — NEGATIVA (a profundidade) quando ele está dentro dela */
function obsDist(q,x,y){
 const dx=Math.max(q.l-x,0,x-q.r),dy=Math.max(q.t-y,0,y-q.b);
 if(dx>0||dy>0)return Math.hypot(dx,dy);
 return -Math.min(x-q.l,q.r-x,y-q.t,q.b-y);}
/* o quão livre é este ponto: a folga da CAIXA do olho até o cursor vivo e até o campo em foco.
   a conta continua valendo quando ela fica negativa, e é justamente isso que ainda ordena os
   quadrantes quando o olho de palco é grande demais para caber em qualquer canto sem encostar */
function obsLivre(x,y,R){
 const q={l:x-R,r:x+R,t:y-R*.6,b:y+R*.6};let d=1e9;
 if(performance.now()-OBS.mt<5000&&OBS.mx>-1e3)d=Math.min(d,obsDist(q,OBS.mx,OBS.my)-OBS.zr);
 const f=OBS.fz;
 if(f)d=Math.min(d,obsDist(q,(f.l+f.r)*.5,(f.t+f.b)*.5)-Math.max(f.r-f.l,f.b-f.t)*.5);
 return d;}
function obsPalco(){
 if(!OBS.on||obsModal()||obsDigita())return;
 const W=OBS.W,H=OBS.H,R=OBS.r0*1.85;
 let x=W*.5,y=H*.45;
 if(OBS.forbBox({l:x-R,r:x+R,t:y-R*.6,b:y+R*.6})){
  /* a zona sagrada está bem no meio: ele NÃO desiste de aparecer — muda de quadrante */
  const q=[[W*.26,H*.28],[W*.74,H*.28],[W*.26,H*.72],[W*.74,H*.72]];
  let bs=-1e9;   /* a folga pode ser negativa e ainda ser a MELHOR: ele muda de canto de todo jeito */
  for(const p of q){const s=obsLivre(p[0],p[1],R);if(s>bs){bs=s;x=p[0];y=p[1];}}}
 OBS.stgx=naMesa(x,R);OBS.stgy=y;OBS.stg=4200+Math.random()*3200;OBS.stgf=0;
 OBS.stgL=performance.now();OBS.dirty=true;}
function obsStgStep(dt,t,b,parado){
 if(OBS.stg>0){OBS.stg-=dt*(OBS.stgf?3.5:1);
  if(OBS.stg<=0){OBS.stg=0;OBS.stgf=0;}
  OBS.dirty=true;return;}
 if(b<3||!parado||t-OBS.stgL<70000)return;
 if(Math.random()<(b>=4?.00001:.000003)*dt)obsPalco();}

/* ---------- as reações às SUAS ações ---------- */
/* parou: ele vem te encarar de frente, e a respiração aperta. o ócio é o convite principal do
   centro do palco — narrativamente é o gancho inteiro: você parou, então dá para olhar direito */
function obsIdle(){if(!OBS.on)return;OBS.stgL=-1e9;obsPalco();obsAperta();}
function obsAperta(){_obsAperto=performance.now()+26000;
 if(!AUD.on||!AUD.ctx)return;
 clearTimeout(AUD.timer);AUD.timer=setTimeout(audBreath,700+Math.random()*900);}
/* voltou a mexer: se ele estava no centro do palco, recua depressa — a presença dele é
   interrompida pela sua atenção voltando */
function obsAct(){if(OBS.stg>0&&!OBS.stgf){OBS.stgf=1;OBS.dirty=true;}}
/* apagou: um registro se forma sobre o campo, como se ele tivesse visto o gesto. o campo está
   em foco, então a mira só se revela quando você sair dele — e é aí que ela pega você */
function obsRegErase(d){if(!OBS.on)return;const t=d&&d.el;if(t)obsReg(t);}
/* gastou recurso: ele pisca UMA vez. não é a tela — é a pálpebra dele, e você não tem como
   provar que viu */
function obsPisca(){if(!OBS.on)return;if(OBS.bl<0){OBS.bl=0;OBS.dirty=true;}}
/* o Ruído subiu: o vidro entre vocês pega a luz. sem esperar a carência */
function obsSurto(){if(!OBS.on)return;OBS.glL=-1e9;obsGlint();}

/* as frases: o tom vai do impessoal (um registro sendo feito) ao íntimo (alguém que já sabe
   o que você fez). o motor cuida da carência e das substituições de {nome}/{apagado} */
TRIG.obs={
 idle:["parou de se mexer. agora dá para olhar direito.","eu esperei você parar",
  "não precisa se virar. eu já sei onde você está.","você sente, não sente?"],
 erase:["eu vi você apagar {apagado}","ficou registrado antes","apagar não desfaz o que eu vi",
  "{apagado} — anotado quando ainda estava aí"],
 resource:["anotado","continue. estou anotando.","isso também entra no seu arquivo",
  "eu vi você fazer aquilo"],
 click:["vi onde você clicou","essa foi você","cada dedo seu deixa marca"],
 tabopen:["te sigo de página em página","aqui também estou olhando","não adianta virar a folha"],
 noiseup:["agora estou mais perto da tela","está mais fácil te ver",
  "estou olhando através da tela"]};
/* e os efeitos dos mesmos gatilhos: act = "o usuário voltou a mexer" */
TRIGFX.obs={idle:obsIdle,act:obsAct,erase:obsRegErase,resource:obsPisca,
 click:obsFlash,noiseup:obsSurto};

/* ---------- a repintura ---------- */
function obsDraw(c,c2){
 c.clearRect(0,0,OBS.W,OBS.H);
 /* a tinta por cima do papel: só repinta enquanto há registro ou flash (e uma vez para limpar) */
 if(c2&&(OBS.sujo2||OBS.regs.length||OBS.fls.length)){c2.clearRect(0,0,OBS.W,OBS.H);OBS.sujo2=false;
  if(!OBS.lidOn){for(const g of OBS.regs)if(!g.blk){obsRegDraw(c2,g);OBS.sujo2=true;}
   for(const f of OBS.fls){obsFlsDraw(c2,f);OBS.sujo2=true;}}}
 if(OBS.lidOn){ /* a pálpebra: alpha sobe e cai em poucos frames, e nada mais existe */
  const p=Math.min(1,OBS.lidP/OBS.lidD);
  c.fillStyle=`rgba(0,0,0,${Math.sin(Math.PI*p).toFixed(3)})`;
  c.fillRect(0,0,OBS.W,OBS.H);return;}
 if(OBS.gl){obsGlintDraw(c);obsFuro(c);}   /* o furo só alcança o vidro, e é essa a intenção */
 obsOlhoDraw(c);}

/* sair da Observação (ou calmar) apaga canvas, registros, vidro, a classe da pálpebra e o som.
   o túnel de névoa restante é CSS por data-el, então ele fecha sozinho */
function scopoSync(){const b=bandOf(S.ruido||0),on=OBS.active(1);
 if(!on)obsLidOff();
 OBS.sync();
 audSync(on&&b>=4&&!S.ui.mute,b);}

/* ============ HORROR CÓSMICO — Risco Vazio ============
   onde a escopofobia ACRESCENTA (um olho, um vulto, uma frase a mais), o Vazio SUBTRAI. e
   agora subtrai de verdade, em seis camadas que conversam entre si:

   1. BURACOS QUE ENGOLEM  — preto absoluto com o horizonte em degradê. deslizam das bordas
      para dentro, PUXAM e dissolvem as partículas do #fx-canvas, CRESCEM quando você fica
      parado e RECUAM perto do cursor. banda 1: um mínimo, num canto. banda 5: vários, grandes.
   2. ESTRELAS QUE SE APAGAM — um céu de pontos parados demais que se apagam um a um e nunca
      voltam na mesma proporção: o céu só rareia. e, só na banda 5 e com minutos de carência,
      A FORMA VASTA — sem olho, sem rosto, no limiar da percepção: só uma região por onde as
      estrelas somem ao passar, e da qual dá para duvidar depois.
   3. DISTORÇÃO DO ESPAÇO — perto de um buraco o céu entorta na radial, e um trecho de texto
      REAL estica na direção dele e volta inteiro (transform CSS, sempre reversível).
   4. SUBTRAÇÃO DE MATÉRIA — pedaços da interface piscam para fora por instantes. NUNCA sai do
      DOM, nunca encosta em .value nem em S — e os contadores essenciais (Vida, Fôlego,
      Sintonia, Lucidez e suas barras) são território proibido inteiro.
   5. O SILÊNCIO QUE CORTA — o drone que você não nota é cortado para você sentir a falta. até
      a banda 4 ele só AFUNDA (o ar continua); na 5 o corte é ABSOLUTO, e dura mais.
   6. REATIVIDADE — o Vazio agora RESPONDE (TRIG.vaz/TRIGFX.vaz): o ócio faz os buracos
      avançarem e o ar abafar, apagar/gastar recebe a frase de dispensa, e há o teletransporte
      curto — algo muda de lugar, mas nunca sob o seu olhar.

   o esvaecimento dos painéis por banda continua sendo CSS puro (grátis) — e é justamente ele
   que deixa o canvas, que fica ATRÁS da interface, aparecer por trás dos painéis. o gate do
   Risco é a regra 4 da base, sem cópia local: VAZ é o ClimateEffect do Vazio. */
const vazModal=()=>$("modal").classList.contains("on");

const VHOL=[0,1,1,2,3,5];              /* buracos simultâneos por banda */
const VHR =[0,30,46,74,116,190];       /* raio visual maduro (o miolo preto é ~46% disto) */
const VSTR=[0,26,38,54,74,96];         /* estrelas do céu, por banda */

/* o Vazio É um ClimateEffect: canvas, cursor, zona proibida, gate, loop, teardown e áudio vêm
   da base; o que está declarado aqui embaixo é só o que é do Vazio */
const VAZ=new ClimateEffect({id:"vaz",cv:"fx-void",zr:120,pad:26,
 timers:["subT","subRm","strSch","strT","vastT","mufT","retT"],
 state:{hl:[],st:[],vast:null,lb:-1,cut:0,muf:0,tp:-1e9,pux:-1e9,
  subT:null,subRm:null,subEl:null,strSch:null,strT:null,strEl:null,vastT:null,mufT:null,retT:null},
 /* já entra com céu e com o primeiro buraco: o Vazio nunca começa cheio de nada */
 mount(){const b=bandOf(S.ruido||0);VAZ.lb=b;
  vazSemear(VSTR[b]);
  for(let i=0;i<Math.min(2,VHOL[b]);i++)vazBuraco(b,true);
  vazSubSched();vazStrSched();vazVastSched();VAZ.dirty=true;},
 /* regra 6 — nada sobra: nem buraco, nem estrela, nem classe pendurada em texto de verdade */
 tear(){VAZ.hl.length=0;VAZ.st.length=0;VAZ.vast=null;VAZ.lb=-1;VAZ.cut=0;VAZ.muf=0;
  vazSubClear();vazStrClear();},
 /* só na MUDANÇA de banda: se isto rodasse a cada syncFX (todo clique dispara um), o céu se
    repovoaria sozinho e nunca chegaria a rarear — que é o efeito inteiro da camada 2 */
 band(b){if(b===VAZ.lb)return;VAZ.lb=b;
  while(VAZ.hl.length>VHOL[b])VAZ.hl.pop();
  for(const h of VAZ.hl)if(h.r0>VHR[b])h.r0=VHR[b];
  while(VAZ.st.length>VSTR[b])VAZ.st.pop();
  if(VAZ.st.length<VSTR[b])vazSemear(VSTR[b]-VAZ.st.length,true);
  if(b<5&&VAZ.vast)VAZ.vast=null;
  VAZ.dirty=true;},
 step:vazStep,draw:vazDraw,
 /* o vácuo auditivo: o grafo (dois senos batendo em 44Hz) é do audBuild; o nível, o corte e
    o abafamento são do Vazio. subir e decair o ganho é a regra 6 da base */
 aud:{gain:"vgain",flag:"von",timer:"vtimer",fade:.5,tc:1.4,
  lvl:b=>vazNivel(b),tick:()=>vazCut(),first:()=>(10+Math.random()*10)*1000}});

/* ---------- camada 1: OS BURACOS QUE ENGOLEM ---------- */
/* nascem numa borda e vêm para dentro. na banda baixa é um ponto quieto num canto; da 3 em
   diante eles ATRAVESSAM a tela, e é isso que faz a sensação de avanço */
function vazBuraco(b,jaCrescido){const W=VAZ.W,H=VAZ.H,r=Math.random;
 if(VAZ.hl.length>=VHOL[b])return null;
 const R=VHR[b]*(.55+r()*.7);
 let x,y,vx,vy;
 if(b<=2){const cx=r()<.5,cy=r()<.5;      /* um canto, e ele quase não anda */
  x=cx?R*.55:W-R*.55;y=cy?R*.6:H-R*.6;
  vx=(cx?1:-1)*(.002+r()*.003);vy=(cy?1:-1)*(.002+r()*.002);}
 else if(mesaFaixas(R).length){            /* com mesa: atravessa a faixa dela, de cima a baixo */
  x=xMesa();const dc=r()<.5;y=dc?-R*.4:H+R*.4;vx=(r()-.5)*.004;vy=(dc?1:-1)*(.009+r()*.011);}
 else{const e=Math.floor(r()*4);          /* de uma borda, avançando para o miolo */
  if(e===0)     {x=-R*.4;      y=H*(.1+r()*.8);vx= .009+r()*.011;vy=(r()-.5)*.006;}
  else if(e===1){x=W+R*.4;     y=H*(.1+r()*.8);vx=-.009-r()*.011;vy=(r()-.5)*.006;}
  else if(e===2){x=W*(.1+r()*.8);y=H+R*.4;    vx=(r()-.5)*.006;  vy=-.009-r()*.011;}
  else          {x=W*(.1+r()*.8);y=-R*.4;     vx=(r()-.5)*.006;  vy= .009+r()*.011;}}
 const h={x,y,px:x,py:y,r:jaCrescido?R*.4:1,r0:R,g:1,vx,vy};
 VAZ.hl.push(h);VAZ.dirty=true;return h;}
/* o passo: deslizar, crescer no ócio, recuar do cursor. a repintura só é pedida a cada ~0,6px
   percorrido — o Vazio é lento de propósito, e não paga um frame cheio para andar 0,2px */
function vazBuracoStep(dt,b,parado){
 for(let i=VAZ.hl.length-1;i>=0;i--){const h=VAZ.hl[i];
  h.x+=h.vx*dt;h.y+=h.vy*dt;
  if(Math.abs(h.x-h.px)+Math.abs(h.y-h.py)>.6){h.px=h.x;h.py=h.y;VAZ.dirty=true;}
  /* REGRA SAGRADA: onde você está, nada engole. ele murcha até zero e ainda é empurrado
     para longe do cursor — e volta ao tamanho sozinho quando você sai de perto */
  let tgt=h.r0*h.g*(parado?1.3:1);
  if(VAZ.forbBox({l:h.x-h.r,r:h.x+h.r,t:h.y-h.r,b:h.y+h.r})){tgt=0;
   const dx=h.x-VAZ.mx,dy=h.y-VAZ.my,l=Math.hypot(dx,dy)||1;
   h.x+=dx/l*.05*dt;h.y+=dy/l*.05*dt;VAZ.dirty=true;}
  const k=Math.min(1,(tgt>h.r?.0002:.0025)*dt);  /* cresce devagar, recua depressa */
  const nr=h.r+(tgt-h.r)*k;
  if(Math.abs(nr-h.r)>.05){h.r=nr;VAZ.dirty=true;}
  const F=h.r0*2;
  if(h.x<-F||h.x>VAZ.W+F||h.y<-F||h.y>VAZ.H+F){VAZ.hl.splice(i,1);VAZ.dirty=true;}}
 if(VAZ.hl.length<VHOL[b]&&Math.random()<.00012*dt)vazBuraco(b);}
/* --- ENGOLIR: as partículas do #fx-canvas que chegam perto são puxadas em espiral, encolhem
   ao cruzar o horizonte e não voltam. só toca vx/vy/s/op da partícula: o filtro do fxTick
   descarta a que teve a vida encerrada, no mesmo frame --- */
function vazEngolir(){if(!VAZ.hl.length||!FX.ps.length)return;
 for(const p of FX.ps){
  for(const h of VAZ.hl){if(h.r<6)continue;
   const dx=h.x-p.x,dy=h.y-p.y,R=h.r*3.2,d2=dx*dx+dy*dy;
   if(d2>R*R)continue;
   const d=Math.sqrt(d2)||1,f=1-d/R,nx=dx/d,ny=dy/d;
   /* amortecido: a queda tem velocidade terminal em vez de virar um estilingue */
   p.vx=p.vx*.94+(nx*f*f*.09-ny*f*.03);
   p.vy=p.vy*.94+(ny*f*f*.09+nx*f*.03);
   if(d<h.r*.46){p.s*=.86;p.op*=.8;              /* cruzou o horizonte: escala→0 e apaga */
    if(p.s<.7||d<h.r*.18)p.life=p.max;}
   break;}}}
/* preto absoluto no miolo; o horizonte não tem linha, tem degradê. o anel na cor do Risco
   é o pouco que ainda circula na beirada, e só existe quando o buraco já é grande */
function vazBuracoDraw(c,h){const R=h.r;if(R<1.2)return;
 const g=c.createRadialGradient(h.x,h.y,0,h.x,h.y,R);
 g.addColorStop(0,"rgba(0,0,0,1)");
 g.addColorStop(.46,"rgba(0,0,0,1)");
 g.addColorStop(.58,"rgba(1,2,6,.8)");
 g.addColorStop(.74,"rgba(2,3,9,.42)");
 g.addColorStop(.89,"rgba(2,3,9,.14)");
 g.addColorStop(1,"rgba(2,3,9,0)");
 c.fillStyle=g;c.beginPath();c.arc(h.x,h.y,R,0,6.2832);c.fill();
 if(R>26){c.globalAlpha=Math.min(.42,(R-26)/150);
  c.strokeStyle=VAZ.cor(.66,.55);c.lineWidth=Math.max(.6,R*.011);
  c.beginPath();c.arc(h.x,h.y,R*.5,0,6.2832);c.stroke();c.globalAlpha=1;}}

/* ---------- camada 2: O CÉU QUE SE APAGA ---------- */
/* pontos PARADOS: não cintilam, não derivam. é a imobilidade que os torna errados */
function vazSemear(n,extra){const r=Math.random;
 if(!extra)VAZ.st.length=0;
 for(let i=0;i<n;i++)VAZ.st.push({x:xMesa(),y:r()*VAZ.H,s:.6+r()*1.5,a:.18+r()*.5,al:1,d:0,up:0});
 VAZ.dirty=true;}
function vazCeuStep(dt,b){const n=VSTR[b];
 let viv=0;for(const s of VAZ.st)if(!s.d)viv++;
 /* uma se apaga de vez em quando (~1 a cada 16s), e volta gente numa fração do que foi —
    o piso em 28% só existe para o céu não zerar e a camada 3 não ficar sem o que entortar */
 if(viv>Math.max(3,Math.round(n*.28))&&Math.random()<.00006*dt){
  const c=[];for(const s of VAZ.st)if(!s.d)c.push(s);
  c[Math.floor(Math.random()*c.length)].d=1;}
 if(VAZ.st.length<n&&Math.random()<.00002*dt){const r=Math.random;
  VAZ.st.push({x:xMesa(),y:r()*VAZ.H,s:.6+r()*1.5,a:.18+r()*.5,al:0,d:0,up:1});VAZ.dirty=true;}
 for(let i=VAZ.st.length-1;i>=0;i--){const s=VAZ.st[i];
  if(s.d){s.al-=dt*.0016;VAZ.dirty=true;   /* fade curto: em ~0,6s ela nunca esteve ali */
   if(s.al<=0)VAZ.st.splice(i,1);}
  else if(s.up&&s.al<1){s.al=Math.min(1,s.al+dt*.0004);VAZ.dirty=true;}}}

/* --- A FORMA VASTA: banda 5, carência de 3 a 6 minutos, e uma travessia de quase um minuto.
   sem olho, sem rosto, sem borda: o desenho dela está no limiar da percepção de propósito, e
   o que você percebe de verdade é indireto — as estrelas somem por onde ela passa --- */
function vazVast(){if(!VAZ.on||bandOf(S.ruido||0)<5||VAZ.vast)return;
 const r=Math.random,W=VAZ.W,H=VAZ.H,R=Math.min(W,H)*(.62+r()*.5),esq=r()<.5;
 VAZ.vast={x:esq?-R*1.15:W+R*1.15,y:H*(.2+r()*.6),r:R,
  vx:(esq?1:-1)*(W+R*2.4)/52000,vy:(r()-.5)*.004};
 VAZ.dirty=true;}
function vazVastSched(){clearTimeout(VAZ.vastT);VAZ.vastT=null;
 if(!VAZ.on)return;
 VAZ.vastT=setTimeout(()=>{VAZ.vastT=null;vazVast();vazVastSched();},(180+Math.random()*180)*1000);}
function vazVastStep(dt){const V=VAZ.vast;if(!V)return;
 V.x+=V.vx*dt;V.y+=V.vy*dt;VAZ.dirty=true;
 if(V.vx>0?V.x>VAZ.W+V.r*1.2:V.x<-V.r*1.2)VAZ.vast=null;}
/* a oclusão: a estrela dentro dela simplesmente não está mais lá enquanto ela passa */
function vazOcl(x,y){const V=VAZ.vast;if(!V)return 1;
 const dx=(x-V.x)/V.r,dy=(y-V.y)/(V.r*.72),d=Math.sqrt(dx*dx+dy*dy);
 return d>=1?1:(d<.8?0:(d-.8)*5);}
function vazVastDraw(c){const V=VAZ.vast;
 const g=c.createRadialGradient(V.x,V.y,V.r*.2,V.x,V.y,V.r);
 g.addColorStop(0,"rgba(0,0,0,.085)");g.addColorStop(.72,"rgba(0,0,0,.05)");
 g.addColorStop(1,"rgba(0,0,0,0)");
 c.fillStyle=g;c.beginPath();c.ellipse(V.x,V.y,V.r,V.r*.72,0,0,6.2832);c.fill();}

/* ---------- camada 3: A DISTORÇÃO DO ESPAÇO ---------- */
/* o céu entorta perto do que engole. é só DESENHO: a posição verdadeira da estrela nunca muda,
   então ela volta ao lugar sozinha quando o buraco passa */
function vazWarp(sx,sy,out){let x=sx,y=sy;
 for(const h of VAZ.hl){if(h.r<6)continue;
  const dx=x-h.x,dy=y-h.y,R=h.r*3.4,d=Math.hypot(dx,dy)||1;
  if(d>R)continue;
  const f=1-d/R,k=h.r*.5*f*f/d;
  x-=dx*k;y-=dy*k;}
 out[0]=x;out[1]=y;}
/* e a distorção alcança o TEXTO: um trecho real perto de um buraco estica na direção dele e
   volta inteiro. nunca o campo em edição, nunca o que está sob o cursor (vazAlvos cuida) */
function vazStrClear(){clearTimeout(VAZ.strT);VAZ.strT=null;
 const el=VAZ.strEl;VAZ.strEl=null;if(!el)return;
 el.style.transform="";el.classList.remove("vaz-str");}
function vazStretch(){vazStrClear();
 if(!VAZ.on||bandOf(S.ruido||0)<4||vazModal()||!VAZ.hl.length)return;
 /* transform desloca o alvo do CLIQUE junto com o desenho: entortar só vale para texto morto.
    o que é clicável fica para a camada 4, que mexe em opacidade e não move nada de lugar */
 const cand=vazAlvos().filter(p=>!vazClic(p[0]));if(!cand.length)return;
 /* o alvo tem que estar PERTO de um buraco: quem entorta é a gravidade dele, não o acaso */
 let alvo=null,bd=1e9,bh=null;
 for(const p of cand){const cx=(p[1].left+p[1].right)/2,cy=(p[1].top+p[1].bottom)/2;
  for(const h of VAZ.hl){if(h.r<20)continue;
   const d=Math.hypot(cx-h.x,cy-h.y);
   if(d<bd&&d<h.r*3.2){bd=d;alvo=p;bh=h;}}}
 if(!alvo)return;
 const el=alvo[0],r=alvo[1],cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
 const ang=Math.atan2(bh.y-cy,bh.x-cx),f=Math.min(.5,(1-bd/(bh.r*3.2))*.6);
 el.classList.add("vaz-str");
 el.style.transform=`translate(${(Math.cos(ang)*bh.r*.11).toFixed(1)}px,${(Math.sin(ang)*bh.r*.08).toFixed(1)}px) `+
  `scale(${(1+f*.42).toFixed(3)},${(1-f*.3).toFixed(3)}) skewX(${(Math.cos(ang)*f*10).toFixed(2)}deg)`;
 VAZ.strEl=el;
 /* fase 2: solta e deixa a transição do .vaz-str trazer de volta, e só então tira a classe */
 VAZ.strT=setTimeout(()=>{VAZ.strT=null;
  if(VAZ.strEl!==el)return;
  el.style.transform="";
  VAZ.strT=setTimeout(()=>{VAZ.strT=null;
   if(VAZ.strEl===el){VAZ.strEl=null;el.classList.remove("vaz-str");}},1200);},1100+Math.random()*700);}
function vazStrSched(){clearTimeout(VAZ.strSch);VAZ.strSch=null;
 if(!VAZ.on)return;
 const b=bandOf(S.ruido||0),iv=b>=5?(16+Math.random()*14):(26+Math.random()*24);
 VAZ.strSch=setTimeout(()=>{VAZ.strSch=null;vazStretch();vazStrSched();},iv*1000);}

/* ---------- camada 4: A SUBTRAÇÃO DE MATÉRIA ---------- */
/* os alvos possíveis: texto de verdade, nunca o que você está usando — e NUNCA os contadores
   essenciais. um .rec que contenha um input de "atual" (cur_ na ficha, scur_ na sessão, mcur_
   nos medidores) é território proibido INTEIRO: Vida, Fôlego, Sintonia, Lucidez e as barras
   deles ficam onde estão, sempre. eles são o que você precisa ler no meio de uma cena. */
const VAZSEL=".hx,.panel h2,.hint,label,.tabs button";
const VAZREC='input[id^="cur_"],input[id^="scur_"],input[id^="mcur_"]';
const vazClic=el=>el.matches("button,a,input,select,textarea")||!!el.querySelector("button,a");
function vazAlvos(){const out=[];
 document.querySelectorAll(VAZSEL).forEach(el=>{
  if(el.querySelector("input,textarea,select"))return;
  const rec=el.closest&&el.closest(".rec");
  if(rec&&rec.querySelector(VAZREC))return;      /* os números essenciais nunca somem */
  if(el.matches(":hover"))return;
  const a=document.activeElement;
  if(a&&a!==document.body&&(el===a||el.contains(a)))return;
  if(!el.textContent.trim())return;
  const r=el.getBoundingClientRect();
  if(r.width<44||r.height<9||r.height>90||r.top<4||r.bottom>innerHeight-4)return;
  if(VAZ.forbBox({l:r.left,r:r.right,t:r.top,b:r.bottom}))return;
  out.push([el,r]);});
 return out;}
function vazSubClear(){clearTimeout(VAZ.subRm);VAZ.subRm=null;
 const el=VAZ.subEl;VAZ.subEl=null;if(!el)return;
 el.classList.remove("vaz-sub","vaz-cut");el.style.removeProperty("--vzd");}
function vazSub(){vazSubClear();
 if(!VAZ.on||bandOf(S.ruido||0)<3||vazModal())return;
 const cand=vazAlvos();if(!cand.length)return;
 const el=cand[Math.floor(Math.random()*cand.length)][0];
 const dur=.2+Math.random()*.4;
 /* clip-path também recorta o CLIQUE: o que é clicável só pode piscar por opacidade, que não
    tira o alvo do lugar nem por um frame */
 el.style.setProperty("--vzd",dur.toFixed(2)+"s");
 el.classList.add(!vazClic(el)&&Math.random()<.45?"vaz-cut":"vaz-sub");
 VAZ.subEl=el;
 VAZ.subRm=setTimeout(vazSubClear,Math.round(dur*1000)+220);}
function vazSubSched(){clearTimeout(VAZ.subT);VAZ.subT=null;
 if(!VAZ.on)return;
 const b=bandOf(S.ruido||0),iv=b>=5?(7+Math.random()*8):(b>=4?(12+Math.random()*12):(20+Math.random()*20));
 VAZ.subT=setTimeout(()=>{VAZ.subT=null;vazSub();vazSubSched();},iv*1000);}

/* ---------- camada 5: O SILÊNCIO QUE CORTA ---------- */
const vazLvl=b=>b>=5?.014:.009;
/* na banda 5 o corte é ABSOLUTO — zero, silêncio de verdade. abaixo dela o drone só afunda:
   some do consciente, mas o ar continua ali, e é por isso que o topo pesa tanto mais */
const vazDip=b=>b>=5?0:vazLvl(b)*.16;
/* o nível que o audSync da base persegue. um syncFX no meio de um corte (qualquer clique
   dispara um) devolveria o drone antes da hora: por isso o corte e o abafamento entram AQUI,
   e não só como rampa solta no grafo */
function vazNivel(b){const n=performance.now();
 if(n<VAZ.cut)return vazDip(b);
 return vazLvl(b)*(n<VAZ.muf?.22:1);}
function vazCut(){if(!AUD.von||!AUD.ctx)return;
 const b=bandOf(S.ruido||0),t=AUD.ctx.currentTime,g=AUD.vgain.gain;
 const tot=b>=5,dur=tot?5+Math.random()*4:2+Math.random()*2,volta=tot?2.8:1.8;
 VAZ.cut=performance.now()+dur*1000;
 try{g.cancelScheduledValues(t);g.setValueAtTime(vazDip(b),t);   /* corte seco: o vácuo */
  g.setValueAtTime(vazDip(b),t+dur);g.linearRampToValueAtTime(vazLvl(b),t+dur+volta);}catch(e){}
 /* rede: se um syncFX cancelar a rampa de volta no meio do silêncio, este resync a refaz */
 clearTimeout(VAZ.retT);
 VAZ.retT=setTimeout(()=>{VAZ.retT=null;vazSync();},Math.round((dur+volta+.3)*1000));
 AUD.vtimer=setTimeout(vazCut,Math.round((dur+(tot?12+Math.random()*10:20+Math.random()*20))*1000));}
/* o ar abafa: não é o corte seco, é o ambiente perdendo densidade enquanto você não faz nada */
function vazAbafa(){if(!VAZ.on)return;
 const seg=10+Math.random()*8;
 VAZ.muf=performance.now()+seg*1000;
 clearTimeout(VAZ.mufT);
 VAZ.mufT=setTimeout(()=>{VAZ.mufT=null;vazSync();},Math.round(seg*1000)+300);
 vazSync();}

/* ---------- camada 6: A REATIVIDADE ---------- */
/* parou: os buracos AVANÇAM — nasce mais um, os que já estão engordam (com teto, senão o
   ócio repetido os faria engolir a tela) e ficam mais rápidos. e o ar abafa junto */
function vazIdle(){if(!VAZ.on)return;
 const b=bandOf(S.ruido||0);
 vazBuraco(b);
 for(const h of VAZ.hl){h.g=Math.min(1.9,h.g*1.24);h.vx*=1.35;h.vy*=1.35;}
 VAZ.dirty=true;vazAbafa();}
/* voltou a mexer: o avanço morre na hora (o recuo em si é contínuo, em vazBuracoStep) */
function vazAct(){let m=false;
 for(const h of VAZ.hl)if(h.g>1){h.g=1;m=true;}
 if(m)VAZ.dirty=true;}
/* gastou recurso: um buraco PUXA — cresce de repente e leva o que estava em volta junto */
function vazPuxa(d){if(!VAZ.on||!(d&&d.dir<0))return;
 const now=performance.now();if(now-VAZ.pux<9000)return;
 VAZ.pux=now;
 if(!VAZ.hl.length){vazBuraco(bandOf(S.ruido||0),true);return;}
 const h=VAZ.hl[Math.floor(Math.random()*VAZ.hl.length)];
 h.g=Math.min(1.9,h.g*1.45);h.r=Math.min(h.r0*h.g,h.r+h.r0*.3);VAZ.dirty=true;}
/* o Ruído subiu: falta menos. mais um buraco, todos avançando, e uma estrela a menos */
function vazSurto(){if(!VAZ.on)return;
 const b=bandOf(S.ruido||0);
 vazBuraco(b);vazBuraco(b);
 for(const h of VAZ.hl)h.g=Math.min(1.9,h.g*1.3);
 const c=[];for(const s of VAZ.st)if(!s.d)c.push(s);
 if(c.length>4)c[Math.floor(Math.random()*c.length)].d=1;
 VAZ.dirty=true;}
/* --- O TELETRANSPORTE CURTO: uma coisa muda de lugar, mas NUNCA sob o olhar direto. só
   quando a janela perde o foco, ou quando o cursor está longe e parado há um tempo. você
   volta e algo não está mais onde estava — e não há como provar que estava.
   (a aba OCULTA já desmonta o Risco inteiro pela regra 4, então voltar para ela reencontra
   um céu outro de qualquer jeito; o ajuste fino aqui é para a janela que perde o foco sem
   esconder a aba, que é o caso em que o céu de antes continua na sua frente) --- */
function vazTeleport(){
 if(!VAZ.on||!VAZ.active(2))return;
 const now=performance.now();if(now-VAZ.tp<20000)return;
 const longe=now-VAZ.mt>5000,W=VAZ.W,H=VAZ.H,R=VAZ.zr;
 const olhando=(x,y)=>!longe&&Math.hypot(x-VAZ.mx,y-VAZ.my)<R*2.6;
 const peq=[];for(const h of VAZ.hl)if(h.r>4&&h.r<VHR[bandOf(S.ruido||0)]*.7&&!olhando(h.x,h.y))peq.push(h);
 if(peq.length&&Math.random()<.3){const o=peq[Math.floor(Math.random()*peq.length)];
  for(let k=0;k<8;k++){const x=xMesa(),y=H*(.1+Math.random()*.8);
   if(olhando(x,y)||VAZ.forbBox({l:x-o.r,r:x+o.r,t:y-o.r,b:y+o.r}))continue;
   o.x=o.px=x;o.y=o.py=y;VAZ.tp=now;VAZ.dirty=true;return;}
  return;}
 const st=[];for(const s of VAZ.st)if(!s.d&&!olhando(s.x,s.y))st.push(s);
 if(!st.length)return;
 const s=st[Math.floor(Math.random()*st.length)];
 for(let k=0;k<8;k++){const x=xMesa(),y=Math.random()*H;
  if(olhando(x,y)||VAZ.forb(x,y))continue;
  s.x=x;s.y=y;VAZ.tp=now;VAZ.dirty=true;return;}}
addEventListener("blur",vazTeleport,{passive:true});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)vazTeleport();});

/* as reações do Vazio às suas ações. o tom nunca é ameaça — é DISPENSA: o que está do outro
   lado não quer nada de você, e é exatamente por isso que dói. o motor cuida da carência e
   das substituições de {nome}/{apagado} */
TRIG.vaz={
 erase:["não precisava estar aí","some mais rápido do que você apaga","{apagado} — ninguém ia ler",
  "apagar é o trabalho mais honesto daqui","ficou igual"],
 resource:["não muda o total","gasta. sobra o mesmo nada.","o número não estava segurando nada",
  "isso ia embora de um jeito ou de outro"],
 idle:["podia ficar aí para sempre","não há nada esperando você","é assim que termina: sem aviso",
  "o resto não parou junto com você"],
 tabopen:["aqui também não tem nada","outra página, mesma ausência","não procure: não foi guardado"],
 noiseup:["está mais perto do fim","falta menos para não haver"]};
/* e os efeitos dos mesmos gatilhos: act = "o usuário voltou a mexer" */
TRIGFX.vaz={idle:vazIdle,act:vazAct,erase:()=>vazSub(),resource:vazPuxa,noiseup:vazSurto};

/* --- o passo por frame. o gate, o resize, o dt, a zona de foco e a repintura por dirty são
   da base (ClimateEffect.tick); daqui para baixo é só o Vazio --- */
function vazStep(dt){
 const b=bandOf(S.ruido||0),parado=performance.now()-VAZ.mt>4200;
 vazBuracoStep(dt,b,parado);
 vazEngolir();
 vazCeuStep(dt,b);
 vazVastStep(dt);
 /* longe do olhar e parado: de raro em raro, algo se move sozinho (a carência é do teleport) */
 if(parado&&Math.random()<.00002*dt)vazTeleport();}

/* --- a repintura: só acontece com VAZ.dirty. ordem = céu, forma vasta, buracos por cima --- */
function vazDraw(c){
 c.clearRect(0,0,VAZ.W,VAZ.H);
 const col=VAZ.cor(1,1),p=[0,0];      /* a cor sai do _ecCache uma vez, não por estrela */
 c.fillStyle=col;
 for(const s of VAZ.st){if(s.al<=0)continue;
  const o=vazOcl(s.x,s.y);if(o<=0)continue;
  vazWarp(s.x,s.y,p);
  if(VAZ.forb(p[0],p[1]))continue;    /* nem um ponto de 1px entra na sua zona */
  c.globalAlpha=s.a*s.al*o;
  c.beginPath();c.arc(p[0],p[1],s.s,0,6.2832);c.fill();}
 c.globalAlpha=1;
 if(VAZ.vast)vazVastDraw(c);
 for(const h of VAZ.hl)vazBuracoDraw(c,h);}

/* espelho do gerSync: sair do Vazio (ou calmar) apaga timers, canvas, classes e som. os
   agendadores das camadas 2/3/4 nascem no mount e morrem no tear, como no jardim */
function vazSync(){const b=bandOf(S.ruido||0),on=VAZ.active(1);
 if(!on||b<3){vazSubClear();vazStrClear();}
 VAZ.sync();
 const som=on&&b>=4&&!S.ui.mute;
 if(!som){VAZ.cut=0;VAZ.muf=0;}      /* sem som, o corte e o abafamento não ficam pendurados */
 VAZ.audSync(som,b);}

/* ============ DÉJÀ VU — Risco Eco ============
   o Eco repete. só que repetir no relógio é clima, não déjà vu: déjà vu é quando VOCÊ faz uma
   coisa e ela volta. agora ele funciona assim, em cinco camadas:

   1. O OUTRO CURSOR — no lugar do rastro: um cursor branco que refaz o caminho do seu, com
      atraso nas faixas baixas e com trechos de mais cedo na sessão na faixa alta (ver abaixo).
   2. O FANTASMA DO APAGADO — o que você digitou e apagou reaparece em outro lugar. antes caía
      num timer solto de 30-60s, mesmo já existindo um buffer que capturava o apagão no instante
      exato; agora nasce do gatilho `erase`, na hora, com chance que sobe por banda (15% / 30% /
      55%). o timer continua atrás, mais raro, para quem passa a sessão inteira sem apagar nada.
   3. O SOLUÇO — um texto morto salta 220ms e volta ao lugar.
   4. O MICRO-LOOP E A CICATRIZ — um nó repete o próprio movimento 3× e trava. ficar parado
      alimenta o loop ("você parou, e o tempo volta a se repetir"); voltar a agir o CORTA antes da
      hora — você escapa. e onde um loop deu ao menos uma volta inteira fica um vinco duplicado,
      fino, que não sai enquanto a aba estiver aberta: loop de novo no MESMO nó sobrepõe
      outra linha, mais densa, como a mancha do Pacto. é EFÊMERA — vive só nesta aba do
      navegador, não entra em S nem no localStorage.
   5. O ECO SONORO — um tom que volta 3-4 vezes, cada vez mais fraco e mais atrasado.

   tudo é sobreposição efêmera — nada aqui escreve em campo, dispara oninput ou toca em S.
   o gate do Risco é a regra 4 da base: ECO é o ClimateEffect do Eco, e ecoOn é o atalho que
   as camadas de DOM (soluço, fantasma, loop) usam para pedir uma banda mínima maior. */
const ecoOn=min=>S.risco==="eco"&&bandOf(S.ruido||0)>=(min||1)&&!S.ui.calm&&!RM()&&!document.hidden;
const ecoModal=()=>$("modal").classList.contains("on");

const EGCH=[0,0,0,.15,.30,.55];      /* chance de o fantasma vir NA HORA em que você apagou */
const ECOSEL=".panel h2,.tabs button,label";  /* o que pode entrar em loop — e cicatrizar */

/* --- camada 1: O OUTRO CURSOR (no lugar do rastro que o Eco tinha) ---
   ele tem uma fonte, como tudo no Eco (a Lei do Retorno): o seu próprio movimento. o caminho do
   seu cursor fica guardado enquanto o Eco está ligado (só nesta aba, nunca em S), e ele o refaz:
   - faixas 1 e 2: o mesmo caminho, uns três segundos depois;
   - faixas 3 e 4: o mesmo, deixando um tracejado leve do caminho (em tinta, por cima do papel,
     pulando campos e números);
   - faixa 5: trechos de mais cedo na sessão, e às vezes para em cima de um campo de texto onde
     você já esteve.
   é um cursor branco, meio transparente, sem nada escrito. nunca clica (pointer-events:none, e
   nenhum evento sai daqui), nunca entra num campo (não pega foco) e nunca fica parado em cima de
   um número: parado em cima de um, ele some. com Menos movimento, ele não existe. */
const ECO_ATRASO=[0,3000,3200,2600,2400,4000];
const ECO_NUM='input[type=number],.num,.pb,.num-ruido,.def b,.attr,.rec .rv,.rseg,.meter-n,.prog-n,.carimbo,.cx';
const ECO_TXT='input[type=text],textarea,select';
const ECO=new ClimateEffect({id:"eco",cv:"fx-echo",cv2:"fx-tinta",zr:104,pad:22,
 state:{mk:[],bst:0,sy:-1,hs:[],cps:[],gx:-1e4,gy:-1e4,gv:0,gvq:0,gpar:0,gck:0,ep:null,epT:0,tr:[],rects:[],rectT:0,el:null,traco:false},
 mount(){ECO.hs.length=0;ECO.tr.length=0;ECO.ep=null;ECO.epT=performance.now()+6000;ECO.gv=0;ecoCursorEl();ECO.dirty=true;},
 /* regra 6 — nada sobra: nem cursor, nem caminho, nem classe de loop pendurada num nó de verdade.
    as cicatrizes NÃO morrem aqui: calmar e movimento reduzido só as escondem (o canvas inteiro
    sai por CSS), e quem as apaga de fato é a troca de Risco, lá no ecoSync */
 tear(){ECO.hs.length=0;ECO.tr.length=0;ECO.ep=null;ECO.bst=0;ECO.gv=0;ecoLoopClear();
  if(ECO.el){ECO.el.style.opacity="0";ECO.el.style.transform="translate(-100px,-100px)";}},
 step:ecoStep,draw:ecoDraw});
/* os campos de texto por onde você passou: para onde ele volta, na faixa 5 */
addEventListener("focusin",e=>{if(!ECO.on)return;const el=e.target;
 if(!el||!el.matches||!el.matches(ECO_TXT)||el.closest("#modal"))return;
 ECO.cps=ECO.cps.filter(x=>x!==el&&x.isConnected);ECO.cps.push(el);if(ECO.cps.length>20)ECO.cps.shift();},true);
function ecoCursorEl(){if(ECO.el&&ECO.el.isConnected)return ECO.el;
 const d=document.createElement("div");d.id="eco-cursor";d.setAttribute("aria-hidden","true");
 d.innerHTML='<svg viewBox="0 0 18 26" width="18" height="26"><path d="M1 1 L1 21 L6 16 L9.5 24 L12.5 22.8 L9 15 L16 15 Z" fill="#fff" stroke="#111" stroke-width="1.2"/></svg>';
 document.body.appendChild(d);ECO.el=d;return d;}
function ecoNoFoco(x,y){const r=ECO.fz;
 return !!(r&&x>r.l&&x<r.r&&y>r.t&&y<r.b);}
/* onde você estava no instante t: entre dois pontos guardados; parado se houve uma pausa */
function ecoPathAt(t){const H=ECO.hs,n=H.length;if(!n||t<H[0].t)return null;
 let lo=0,hi=n-1;if(t>=H[hi].t)return {x:H[hi].x,y:H[hi].y,fim:t-H[hi].t};
 while(hi-lo>1){const m=(lo+hi)>>1;if(H[m].t<=t)lo=m;else hi=m;}
 const p=H[lo],q=H[hi];if(q.t-p.t>260)return {x:p.x,y:p.y,fim:0};
 const k=(t-p.t)/(q.t-p.t||1);return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,fim:0};}
function ecoStep(dt,t){
 const b=bandOf(S.ruido||0);
 if(ECO.bst>0)ECO.bst=Math.max(0,ECO.bst-dt);
 /* guardar o caminho: só o que mexeu, e nunca o que passa por cima do campo em edição */
 const H=ECO.hs,u=H[H.length-1];
 if(ECO.mt>-1e8&&(!u||Math.abs(ECO.mx-u.x)+Math.abs(ECO.my-u.y)>=4))H.push({x:ECO.mx,y:ECO.my,t:ECO.mt});
 if(H.length>6000)H.splice(0,1000);
 /* onde o outro cursor está agora */
 let p=null;
 if(b>=5){p=ecoEpisodio(t);}
 else{p=ecoPathAt(t-ECO_ATRASO[b]);if(p&&p.fim>500)p=null;}
 const quer=!!p&&!ecoModal();
 if(p){ECO.gx=p.x;ECO.gy=p.y;}
 /* parado em cima de um número: some. conferido a cada ~200ms, nunca por frame */
 if(quer&&t-ECO.gck>200){ECO.gck=t;const el=document.elementFromPoint(ECO.gx+3,ECO.gy+3);
  ECO.gpar=!!(el&&el.closest&&el.closest(ECO_NUM));}
 const alvo=quer&&!ECO.gpar&&!ecoNoFoco(ECO.gx,ECO.gy)?1:0;
 ECO.gv+=(alvo-ECO.gv)*Math.min(1,dt/(alvo?180:120));if(ECO.gv<.01&&!alvo)ECO.gv=0;
 const el=ecoCursorEl(),op=(ECO.gv*.55).toFixed(2);
 if(op!==ECO.gvq){ECO.gvq=op;el.style.opacity=op;}
 if(ECO.gv>0)el.style.transform=`translate(${Math.round(ECO.gx)}px,${Math.round(ECO.gy)}px)`;
 /* faixas 3 e 4: o tracejado do caminho que ele acabou de refazer */
 const traco=b===3||b===4;
 if(traco&&p&&ECO.gv>.05){const l=ECO.tr[ECO.tr.length-1];
  if(!l||Math.abs(l.x-ECO.gx)+Math.abs(l.y-ECO.gy)>=5)ECO.tr.push({x:ECO.gx,y:ECO.gy,t});}
 const had=ECO.tr.length;while(ECO.tr.length&&(t-ECO.tr[0].t>2200||!traco))ECO.tr.shift();
 if(had||ECO.tr.length)ECO.dirty=true;
 if(t-ECO.rectT>500&&ECO.tr.length){ECO.rectT=t;ECO.rects=[];
  for(const e of document.querySelectorAll(ECO_TXT+","+ECO_NUM)){const r=e.getBoundingClientRect();
   if(r.bottom>0&&r.top<innerHeight&&r.width)ECO.rects.push({l:r.left-4,r:r.right+4,t:r.top-4,b:r.bottom+4});}}
 /* rolar a página leva os nós, e as cicatrizes moram na posição deles */
 if(ECO.mk.length&&scrollY!==ECO.sy){ECO.sy=scrollY;ECO.dirty=true;}}
/* faixa 5: um trecho de mais cedo na sessão, tocado no tempo dele; no fim, às vezes, ele vai até
   um campo de texto onde você esteve e fica parado ali um pouco */
function ecoEpisodio(t){const H=ECO.hs;let E=ECO.ep;
 if(!E){if(t<ECO.epT)return null;
  const velhos=H.filter(q=>q.t<t-15000);
  if(velhos.length<20){ECO.epT=t+2000;const p=ecoPathAt(t-ECO_ATRASO[5]);return p&&p.fim<=500?p:null;}
  const i0=Math.floor(Math.random()*(velhos.length-10)),t0=velhos[i0].t;
  E=ECO.ep={t0,dur:2500+Math.random()*2500,ini:t,campo:null,fase:0};
  if(ECO.cps.length&&Math.random()<.4){const c=ECO.cps[Math.floor(Math.random()*ECO.cps.length)];if(c.isConnected)E.campo=c;}}
 const k=t-E.ini;
 if(E.fase===0){const p=ecoPathAt(E.t0+k);
  if(k<E.dur&&p)return p;
  if(!E.campo)return ecoFimEp(t);
  E.fase=1;E.ini=t;E.x0=ECO.gx;E.y0=ECO.gy;return {x:ECO.gx,y:ECO.gy};}
 const r=E.campo.isConnected?E.campo.getBoundingClientRect():null;
 if(!r||r.bottom<0||r.top>innerHeight)return ecoFimEp(t);
 const ax=r.left+Math.min(r.width*.4,90),ay=r.top+r.height/2,q=Math.min(1,k/650),e=q*q*(3-2*q);
 if(k<2100)return {x:E.x0+(ax-E.x0)*e,y:E.y0+(ay-E.y0)*e};
 return ecoFimEp(t);}
function ecoFimEp(t){ECO.ep=null;ECO.epT=t+2500+Math.random()*4500;return null;}
/* o tracejado, em tinta, por cima do papel: pula os campos e os números */
function ecoTraco(c){const P=ECO.tr,n=P.length;if(n<2)return false;
 const fora=(x,y)=>{for(const r of ECO.rects)if(x>r.l&&x<r.r&&y>r.t&&y<r.b)return false;return !ecoNoFoco(x,y);};
 c.save();c.setLineDash([2,5]);c.lineCap="round";c.lineWidth=1.2;c.strokeStyle=climTinta(1);
 const t=performance.now();
 for(let i=1;i<n;i++){const p=P[i-1],q=P[i];if(!fora(p.x,p.y)||!fora(q.x,q.y))continue;
  c.globalAlpha=.34*Math.max(0,1-(t-q.t)/2200);
  c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();}
 c.restore();return true;}

/* --- camada 4b: A CICATRIZ DO LOOP ---
   ancorada pela CHAVE do nó (aba + posição + rótulo), porque render() recria os nós.
   efêmera por sessão: só nesta aba, nunca em S, nunca no localStorage */
function ecoKey(el){
 const t=(el.textContent||"").replace(/\s+/g," ").trim().slice(0,48);
 let i=0,n=el;while((n=n.previousElementSibling))i++;
 return (S.ui.tab||"")+(S.ui.sess?"|s":"")+"|"+el.tagName+"|"+i+"|"+t;}
function ecoCicatriz(el){
 if(!el||!el.isConnected||!ECO.on)return;
 const k=ecoKey(el);let m=null;
 for(const x of ECO.mk)if(x.k===k)m=x;
 if(!m){m={k,el,rt:0,ls:[]};ECO.mk.push(m);
  if(ECO.mk.length>16)ECO.mk.shift();}  /* teto: 16 lugares com vinco por sessão */
 m.el=el;
 m.ls.push({dx:(Math.random()-.5)*5,dy:(Math.random()-.5)*3.4,rot:(Math.random()-.5)*.03,
  al:.26+Math.random()*.14,w:.7+Math.random()*.5,s:1.5+Math.random()*1.3,g:Math.random()*9});
 if(m.ls.length>8)m.ls.shift();         /* mais que isto vira borrão, não vinco */
 ECO.dirty=true;}
function ecoCicDraw(c,m){
 if(!m.el||!m.el.isConnected){  /* um re-render trocou o nó: reencontra o nó pela chave */
  const t=performance.now();if(t-m.rt<400)return;
  m.rt=t;m.el=null;
  const ns=document.querySelectorAll(ECOSEL);
  for(const el of ns)if(ecoKey(el)===m.k){m.el=el;break;}
  if(!m.el)return;}             /* nó de outra aba: a marca espera você voltar */
 const r=m.el.getBoundingClientRect();
 if(r.width<24||r.bottom<8||r.top>ECO.H-8)return;
 if(ECO.forbBox({l:r.left-5,r:r.right+5,t:r.top-5,b:r.bottom+5}))return;  /* regra 3 */
 const h=(r.right-r.left)/2,cx=(r.left+r.right)/2,cy=r.bottom-1.5;
 c.lineCap="butt";c.strokeStyle=climTinta(1);
 for(const l of m.ls){
  c.save();c.translate(cx+l.dx,cy+l.dy);c.rotate(l.rot);
  c.globalAlpha=l.al;c.lineWidth=l.w;
  c.beginPath();c.moveTo(-h,0);c.lineTo(h,0);           /* o vinco é DUPLO: duas linhas quase */
  c.moveTo(-h+l.g,l.s);c.lineTo(h-l.g,l.s);             /* paralelas, uma sombra da outra */
  c.stroke();c.restore();}
 c.globalAlpha=1;}

/* --- a repintura: cicatriz por baixo (é resíduo velho), o tracejado do outro cursor por cima --- */
function ecoDraw(c,c2){
 c.clearRect(0,0,ECO.W,ECO.H);
 if(c2&&(ECO.sujo2||ECO.mk.length||ECO.tr.length)){c2.clearRect(0,0,ECO.W,ECO.H);
  for(const m of ECO.mk)ecoCicDraw(c2,m);   /* o vinco fica no papel, em tinta */
  const tr=ecoTraco(c2);ECO.sujo2=ECO.mk.length>0||tr;}}

/* --- o soluço: um clone do texto que salta por 220ms e some --- */
let _stT=null,_stEl=null,_stRm=null;
function ecoStClear(){clearTimeout(_stRm);_stRm=null;
 if(_stEl&&_stEl.parentNode)_stEl.parentNode.removeChild(_stEl);_stEl=null;}
function ecoStutter(){ecoStClear();
 if(!ecoOn(3)||ecoModal())return;
 const p=txPick();if(!p)return; /* o mesmo texto morto que a Observação registra: sem hover, foco nem campos */
 const el=p[0],r=p[1],cs=getComputedStyle(el),d=document.createElement("div");
 d.className="fx-flash fx-stut";
 d.style.cssText=`left:${r.left}px;top:${r.top}px;width:${Math.ceil(r.width)}px;height:${Math.ceil(r.height)}px;`+
  `color:${cs.color};font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};`+
  `letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform}`;
 d.textContent=el.textContent.trim().slice(0,90);
 document.body.appendChild(d);_stEl=d;
 _stRm=setTimeout(ecoStClear,240);}
function stutSched(){clearTimeout(_stT);_stT=setTimeout(()=>{ecoStutter();stutSched();},15000+Math.random()*20000);}

/* --- camada 2: o fantasma do que foi digitado e apagado ---
   ECOBUF é volátil: vive só em memória, nunca entra em S, nunca é salvo, nunca reescreve campo */
let ECOBUF=[],_ghT=null,_ghEl=null,_ghRm=null;
const _lastVal=new WeakMap();
const TXIN=el=>el&&(el.tagName==="TEXTAREA"||(el.tagName==="INPUT"&&(!el.type||el.type==="text"||el.type==="search")));
function _apagado(prev,now){let a=0;const m=Math.min(prev.length,now.length);
 while(a<m&&prev[a]===now[a])a++;
 let b=0;while(b<m-a&&prev[prev.length-1-b]===now[now.length-1-b])b++;
 return prev.slice(a,prev.length-b).trim();}
/* na CAPTURA de propósito: o motor de gatilhos escuta `input` em captura também, mas é
   registrado depois (só quando trigBind liga). ouvir aqui primeiro garante que, quando o
   TRIGFX.eco.erase rodar, o trecho apagado JÁ é o último item do buffer */
document.addEventListener("input",e=>{const t=e.target;if(!TXIN(t))return;
 const prev=_lastVal.has(t)?_lastVal.get(t):(t.defaultValue||""),now=t.value||"";
 _lastVal.set(t,now);
 if(S.risco!=="eco"||now.length>=prev.length-2)return;
 const gone=_apagado(prev,now);
 if(gone.length<4)return;
 ECOBUF.push(gone.slice(0,60));if(ECOBUF.length>10)ECOBUF.shift();},{capture:true,passive:true});
function ecoGhClear(){clearTimeout(_ghRm);_ghRm=null;
 if(_ghEl&&_ghEl.parentNode)_ghEl.parentNode.removeChild(_ghEl);_ghEl=null;}
/* um campo de texto vazio, visível, sem foco nem cursor em cima — senão, um ponto solto da tela */
function ghostSpot(){const out=[];
 document.querySelectorAll("input[type=text],textarea").forEach(el=>{
  if(el.value||el===document.activeElement||el.matches(":hover"))return;
  const r=el.getBoundingClientRect();
  if(r.width<90||r.height<14||r.top<12||r.bottom>innerHeight-12)return;
  out.push({x:r.left+9,y:r.top+Math.min(9,(r.height-15)/2),w:r.width-18});});
 if(out.length)return out[Math.floor(Math.random()*out.length)];
 return climLivre(260,20);}
/* mostrar um trecho: quem chama diz a banda mínima, porque o fantasma do gatilho existe uma
   banda antes do fantasma do timer */
function ecoGhMostra(tx,min){ecoGhClear();
 if(!ecoOn(min||4)||!tx||ecoModal())return;
 const a=ghostSpot();if(!a)return;
 const d=document.createElement("div");d.className="fx-ghost"+(a.papel!==false?" papel":"");
 d.style.cssText=`left:${Math.round(a.x)}px;top:${Math.round(a.y)}px;max-width:${Math.round(a.w)}px`;
 d.textContent=tx;
 document.body.appendChild(d);_ghEl=d;
 _ghRm=setTimeout(ecoGhClear,1900);}
/* o timer de fundo: agora é o RESERVA do gatilho, não o motor principal — mais espaçado, e
   sorteando qualquer coisa do buffer (o gatilho é que cita o apagão exato de agora) */
function ecoGhost(){
 if(!ECOBUF.length)return void ecoGhClear();
 ecoGhMostra(ECOBUF[Math.floor(Math.random()*ECOBUF.length)],4);}
function ghostSched(){clearTimeout(_ghT);_ghT=setTimeout(()=>{ecoGhost();ghostSched();},55000+Math.random()*45000);}

/* --- camada 4: o micro-loop: um nó repete o mesmo movimento 3× e destrava ---
   a animação são 3 voltas de .42s: passados ~460ms, uma volta INTEIRA já aconteceu, e é isso
   que a cicatriz registra. o teto de 1500ms é o fim natural (as três voltas + a folga) */
let _lpT=null,_lpEl=null,_lpRm=null,_lpT0=0;
function ecoLoopClear(){clearTimeout(_lpRm);_lpRm=null;
 if(_lpEl){_lpEl.classList.remove("fx-loop");_lpEl=null;}}
function ecoLoopNow(min){ecoLoopClear();
 if(!ecoOn(min||5)||ecoModal())return;
 const out=[];document.querySelectorAll(ECOSEL).forEach(el=>{
  if(el.matches(":hover"))return;
  if(document.activeElement&&el.contains(document.activeElement))return;
  const r=el.getBoundingClientRect();
  if(r.width<30||r.height<8||r.top<6||r.bottom>innerHeight-6)return;out.push(el);});
 if(!out.length)return;
 _lpEl=out[Math.floor(Math.random()*out.length)];_lpEl.classList.add("fx-loop");
 _lpT0=performance.now();
 _lpRm=setTimeout(ecoLoopFim,1500);}
/* o loop foi até o fim: fica o vinco no lugar onde o tempo emperrou */
function ecoLoopFim(){_lpRm=null;
 if(_lpEl)ecoCicatriz(_lpEl);
 ecoLoopClear();}
function loopSched(){clearTimeout(_lpT);_lpT=setTimeout(()=>{ecoLoopNow();loopSched();},28000+Math.random()*32000);}

/* --- o eco sonoro: um tom melancólico que volta 3–4 vezes, cada vez mais longe --- */
function ecoPing(){if(!AUD.ctx||S.ui.mute||!ecoOn(4))return;
 const c=AUD.ctx,t0=c.currentTime,b=bandOf(S.ruido||0),n=b>=5?4:3;
 try{const g=c.createGain();g.gain.value=0;g.connect(c.destination);
  const o=c.createOscillator();o.type="sine";o.frequency.value=196;o.connect(g);o.start(t0);
  let d=0,lvl=b>=5?.05:.036;
  for(let i=0;i<=n;i++){const t=t0+d;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.02);
   g.gain.exponentialRampToValueAtTime(.0001,t+.5);
   d+=(b>=5?.6:.42)+i*.06;lvl*=.55;} /* atraso crescente, volume decaindo: a lembrança se afastando */
  o.stop(t0+d+.6);AUD.eg=g;}catch(e){}}
function ecoAudOff(){clearTimeout(AUD.etimer);AUD.etimer=null;AUD.eon=false;
 if(!AUD.ctx||!AUD.eg)return;try{const t=AUD.ctx.currentTime;
  AUD.eg.gain.cancelScheduledValues(t);AUD.eg.gain.setTargetAtTime(0,t,.05);}catch(e){}}
function ecoAudTick(){if(!AUD.eon)return;const b=bandOf(S.ruido||0);
 ecoPing();
 AUD.etimer=setTimeout(ecoAudTick,(b>=5?12+Math.random()*12:18+Math.random()*17)*1000);}
function ecoAudSync(want){
 if(!want||!AUD.gest)return ecoAudOff();
 if(!audBuild())return;
 if(AUD.ctx.state==="suspended")AUD.ctx.resume().catch(()=>{});
 if(!AUD.eon){AUD.eon=true;AUD.etimer=setTimeout(ecoAudTick,(6+Math.random()*8)*1000);}}

/* --- as reações às SUAS ações: é daqui que sai o déjà vu de verdade, porque a repetição passa
   a ter causa. o motor de gatilhos cuida da carência da frase; cada efeito guarda a sua --- */
/* apagou: o que você acabou de arrancar volta NA HORA, em outro canto da tela. o buffer já
   capturou o trecho no instante do apagão (listener em captura, acima) — o gatilho só decide
   se ele aparece agora ou fica esperando o timer de fundo */
function ecoFantasma(d){const b=bandOf(S.ruido||0);
 if(!ecoOn(3)||Math.random()>=EGCH[b])return;
 const tx=ECOBUF.length?ECOBUF[ECOBUF.length-1]:(((d&&d.txt)||"").trim().slice(0,60));
 if(!tx||tx.length<4)return;
 ecoGhMostra(tx,3);}
/* parou: o tempo volta a se repetir. o loop vem na hora e o próximo vem bem mais cedo */
function ecoIdle(){const b=bandOf(S.ruido||0);
 if(!ECO.on||b<4)return;
 if(Math.random()<(b>=5?.85:.5))ecoLoopNow(4);  /* o ócio adianta o loop uma banda inteira */
 if(_lpT){clearTimeout(_lpT);_lpT=setTimeout(()=>{ecoLoopNow();loopSched();},9000+Math.random()*9000);}}
/* voltou a agir: você ESCAPA do déjà vu, e ele morre antes da hora. mas se já tinha dado uma
   volta inteira, o vinco fica mesmo assim — aquela repetição já aconteceu */
function ecoAct(){if(!_lpEl)return;
 if(performance.now()-_lpT0>=460)ecoCicatriz(_lpEl);
 ecoLoopClear();}
/* o Ruído subiu: na faixa 5, o outro cursor volta na hora, com um trecho de mais cedo */
function ecoSurto(){if(!ECO.on)return;
 ECO.bst=Math.max(ECO.bst,7000);ECO.epT=Math.min(ECO.epT,performance.now());ECO.dirty=true;
 ecoPing();}

/* as frases: o Eco não ameaça nem lamenta — CONSTATA, como quem já assistiu a isto e sabe o
   final. no noiseup ele devolve os próprios sussurros do topo (SUS_ECO.hi): a frase que você
   já viu passar volta como reação, que é o déjà vu do déjà vu. o motor cuida da carência e das
   substituições de {nome}/{apagado} */
TRIG.eco={
 erase:["você já apagou isso","{apagado} — você apaga sempre nessa hora","apagou de novo",
  "{apagado}. igualzinho da outra vez.","não é a primeira vez que some daí"],
 idle:["já ficamos parados assim","você para sempre aqui","de novo o silêncio, no mesmo ponto",
  "volte ao começo. você sabe o caminho."],
 resource:["esse número já foi esse número","você já gastou isso","cai igual toda vez",
  "a mesma conta, outra vez"],
 tabopen:["você já leu isso","já esteve nesta página","a mesma aba, de novo","já estava assim"],
 click:["você já clicou aí","essa mão já fez esse movimento","de novo. no mesmo lugar."],
 noiseup:SUS_ECO.hi.concat(["já subiu assim antes","você lembra desta parte"])};
TRIGFX.eco={erase:ecoFantasma,idle:ecoIdle,act:ecoAct,noiseup:ecoSurto};

/* sair do Eco apaga timers, overlays, canvas, cicatrizes e som — e o buffer volátil não vaza
   para outro personagem. calmar/movimento reduzido passam pelo ECO.active() da base */
function ecoSync(){const b=bandOf(S.ruido||0),on=ecoOn(1);
 /* o buffer e as cicatrizes são desta sessão NESTE Risco: trocar de Risco zera os dois */
 if(S.risco!=="eco"){ECOBUF.length=0;ECO.mk.length=0;clearTimeout(_wEt);_wEt=null;}
 if(on&&b>=3){if(!_stT)stutSched();}else{clearTimeout(_stT);_stT=null;ecoStClear();}
 if(on&&b>=4){if(!_ghT)ghostSched();}else{clearTimeout(_ghT);_ghT=null;ecoGhClear();}
 /* o agendador do loop continua sendo da banda 5; o que desce para a 4 é o loop POR GATILHO,
    e por isso a classe só é varrida quando o Risco inteiro sai do ar */
 if(on&&b>=5){if(!_lpT)loopSched();}else{clearTimeout(_lpT);_lpT=null;}
 if(!on)ecoLoopClear();
 ECO.sync();
 if(ECO.on)ECO.dirty=true;  /* render() remontou a ficha: as cicatrizes mudaram de lugar */
 ecoAudSync(on&&b>=4&&!S.ui.mute);}

/* ============ CARNE-METAL — Risco Ascensão ============
   a moldura de aço, a ferrugem e o passo travado das transições são CSS puro (grátis, e somem
   junto com o data-el). aqui fica o que precisa de TEMPO: a correção, a pele que descasca, a
   junta que emperra e os servos do áudio. nada muta o DOM real nem S: overlays
   pointer-events:none e classes efêmeras.

   A VOZ DO RISCO decide o ritmo. "o metal não hesita" — logo o Ascensão não treme: ele
   CORRIGE. antes, o servo era animação CSS infinita em TODOS os painéis ao mesmo tempo mais o
   .wrap inteiro vibrando sem parar; era a tela toda nervosa, sempre, e cansava em minutos.
   agora o tremor de fundo é sub-pixel (quase invisível, no CSS) e o que se vê é um EVENTO:
   um alvo por vez, movimento seco, assenta parado, acabou. raro na banda 3, frequente na 5 —
   e com um PISO de intervalo que ninguém fura, nem os gatilhos, porque é justamente ele que
   impede a banda 5 de virar "quase contínua" e recair no problema original por outro caminho. */
const ascOn=min=>S.risco==="asc"&&bandOf(S.ruido||0)>=(min||1)&&!S.ui.calm&&!RM()&&!document.hidden;
const ascModal=()=>$("modal").classList.contains("on");

/* ============ OS DOIS EIXOS ============================================================
   o Ruído e a Perfeição são escalas SEPARADAS, e a Perfeição não vem do S: vem do atributo
   que o core.js publica no body. o clima LÊ o data-perf e nunca escreve nele — o que ele
   escreve é o --ouro, a cobertura derivada que o CSS consome, do mesmo jeito que o applyTheme
   já escreve o --band. e o --ouro só existe enquanto o Ascensão está no ar: sair do Risco
   ou entrar em calmar remove a propriedade, e aí nenhuma regra dourada tem de onde puxar. */
const ascPerf=()=>{const v=parseInt(document.body.dataset.perf||"0",10);
 return isNaN(v)?0:Math.max(0,Math.min(100,v))/100;};
function ascOuroSync(){const st=document.body.style;
 if(S.risco!=="asc"||S.ui.calm||RM())return void st.removeProperty("--ouro");
 st.setProperty("--ouro",ascPerf().toFixed(3));}
/* o medidor não passa por render() a cada passo do stepper — ele mexe no data-perf e pronto.
   então o clima escuta o atributo: é o que faz a ficha inteira responder ao arrastar da barra
   sem que o core.js precise conhecer o clima */
if(window.MutationObserver)new MutationObserver(()=>{ascOuroSync();ascSync();})
 .observe(document.body,{attributes:true,attributeFilter:["data-perf"]});

/* ============ AS ENGRENAGENS — o inferno que MOVE a ficha ============
   um canvas atrás dos painéis (z2, como o jardim do Germe e o céu do Vazio). engrenagens
   sujas girando devagar, com dentes gastos e óleo, e uma delas é a MESTRA: cada volta que ela
   fecha é uma batida — a moldura da ficha pulsa e o impacto soa. é isso que amarra o giro à
   interface, em vez de deixar um enfeite girando num plano de fundo qualquer.
   conforme a Perfeição sobe, o metal sujo vira geometria dourada limpa girando em silêncio. */
const ASCN=[0,3,4,6,8,10];                                  /* engrenagens por banda */
const ASCV=[0,.000075,.000105,.00014,.000185,.00024];       /* rad/ms da mestra por banda */
const TAU=Math.PI*2;
/* a cor: aço sujo no inferno, ouro no topo. interpolação em rgb mesmo — são tons próximos o
   bastante para não passar por cinza no meio do caminho */
function ascMix(a,b,k,al){return `rgba(${Math.round(a[0]+(b[0]-a[0])*k)},${Math.round(a[1]+(b[1]-a[1])*k)},${Math.round(a[2]+(b[2]-a[2])*k)},${al})`;}
const GC={aco:[58,50,45],ouro:[196,166,96],  /* corpo */
 luz:[128,116,104],luzo:[252,241,203],       /* aresta iluminada */
 esc:[16,11,9],esco:[92,74,34]};             /* sombra/vão */
/* o desenho de UMA engrenagem, centrado na origem — vai para um sprite e não se repete por
   frame: girar é drawImage com rotate, e é isso que deixa dez engrenagens caberem no orçamento */
function ascGearPath(c,g,p){
 const R=g.r,Rr=R*.83,n=g.n,pass=TAU/n,w=pass*.27,gp=pass*.5-w;
 c.beginPath();
 for(let i=0;i<n;i++){const a=i*pass;
  /* dente gasto: o topo vem mais baixo e mais estreito — a máquina já rodou muito */
  const ga=g.wr[i%g.wr.length],Rt=R*(1-ga*.16),ww=w*(1-ga*.3);
  c.lineTo(Math.cos(a-ww)*Rt,Math.sin(a-ww)*Rt);
  c.lineTo(Math.cos(a+ww)*Rt,Math.sin(a+ww)*Rt);
  c.lineTo(Math.cos(a+ww+gp)*Rr,Math.sin(a+ww+gp)*Rr);
  c.lineTo(Math.cos(a+pass-ww-gp)*Rr,Math.sin(a+pass-ww-gp)*Rr);}
 c.closePath();
 const gr=c.createRadialGradient(-R*.3,-R*.3,R*.15,0,0,R);
 gr.addColorStop(0,ascMix(GC.aco,GC.ouro,p,.92));
 gr.addColorStop(.72,ascMix(GC.esc,GC.esco,p,.95));
 gr.addColorStop(1,ascMix(GC.aco,GC.ouro,p,.85));
 c.fillStyle=gr;c.fill();
 c.lineWidth=1;c.strokeStyle=ascMix(GC.luz,GC.luzo,p,.34+p*.3);c.stroke();
 /* o vão central e os raios: sem eles a engrenagem vira uma roda dentada chapada */
 c.beginPath();c.arc(0,0,R*.3,0,TAU);
 c.fillStyle=ascMix(GC.esc,GC.esco,p,.9);c.fill();
 c.strokeStyle=ascMix(GC.luz,GC.luzo,p,.3+p*.28);c.stroke();
 c.beginPath();c.arc(0,0,R*.115,0,TAU);c.fillStyle="rgba(6,4,3,.95)";c.fill();
 c.lineWidth=Math.max(2,R*.055);c.strokeStyle=ascMix(GC.aco,GC.ouro,p,.6+p*.25);
 for(let i=0;i<g.rd;i++){const a=i*TAU/g.rd+g.ro;
  c.beginPath();c.moveTo(Math.cos(a)*R*.16,Math.sin(a)*R*.16);
  c.lineTo(Math.cos(a)*R*.74,Math.sin(a)*R*.74);c.stroke();}
 /* o ÓLEO: manchas escuras escorrendo do eixo para fora. é o que separa maquinário sujo de
    ícone de engrenagem — e é a primeira coisa que o ouro apaga */
 if(p<.98)for(const o of g.oil){
  c.save();c.rotate(o.a);
  c.beginPath();c.ellipse(o.d*R,0,R*o.w,R*o.h,0,0,TAU);
  c.fillStyle=`rgba(10,7,5,${(.5*(1-p)*o.o).toFixed(3)})`;c.fill();
  c.restore();}}
function ascSprite(g,p){const R=g.r,W=Math.ceil(R*2+8);
 const cv=document.createElement("canvas");cv.width=cv.height=W;
 const c=cv.getContext("2d");if(!c)return;
 c.translate(W/2,W/2);ascGearPath(c,g,p);
 g.sp=cv;g.spk=Math.round(p*10);}
/* ONDE CADA UMA NASCE. sorteio puro deixava duas engrenagens uma por cima da outra e juntava
   tudo num canto — o que se lia era borrão, não maquinário. aqui a posição sai por REJEIÇÃO
   POR DISTÂNCIA: várias candidatas, e fica a que estiver mais longe de todas as já colocadas,
   medindo a folga entre as BORDAS (distância entre centros menos os dois raios).
   quando aparece uma candidata com folga suficiente, para de procurar — assim elas se espalham
   sem ficarem todas equidistantes, que pareceria grade. se a tela estiver cheia demais para
   caber sem encostar, fica a menos ruim: melhor sobrepor de leve do que não nascer. */
const ASCFOLGA=16;
function ascPos(R,exist){const r=Math.random,W=ASC.W||innerWidth,H=ASC.H||innerHeight;
 /* a máquina passa por trás das bordas: centro pode sair um pouco da tela e a engrenagem
    entra cortada, o que ajuda a espalhar e a dar a sensação de que ela continua lá fora */
 const mx=R*.4,py=()=>-mx+r()*(H+mx*2);
 /* com mesa, o centro cai na faixa dela (ou encostado na beira do papel): engrenagem escondida
    inteira atrás do papel não gira para ninguém */
 const F=mesaFaixas(),px=()=>{if(!F.length)return -mx+r()*(W+mx*2);
  const f=F[Math.floor(r()*F.length)];return Math.max(-mx,Math.min(W+mx,f.l-R*.35+r()*(f.r-f.l+R*.7)));};
 let bx=px(),by=py(),bd=-1e9;
 for(let t=0;t<90;t++){const x=px(),y=py();
  let d=1e9;
  for(const o of exist){const dx=x-o.x,dy=y-o.y;
   const f=Math.sqrt(dx*dx+dy*dy)-(R+o.r+ASCFOLGA);
   if(f<d)d=f;}
  if(d>bd){bd=d;bx=x;by=y;}
  if(bd>=0&&t>=11)break;}
 return {x:bx,y:by};}
/* uma engrenagem nova. as grandes são poucas e lentas; as pequenas enchem os vãos e giram mais
   rápido — proporção de trem de engrenagens, não de enfeite espalhado.
   ela GIRA NO LUGAR e só isso: x e y não são tocados em nenhum passo depois daqui */
function ascGearNew(grande,exist){const r=Math.random;
 const R=grande?(104+r()*86):(30+r()*54);
 const n=Math.max(9,Math.round(R/7.2));
 const wr=[];for(let i=0;i<7;i++)wr.push(r()<.3?r()*.9:0);   /* alguns dentes gastos */
 const oil=[];for(let i=0,k=1+Math.floor(r()*3);i<k;i++)oil.push({a:r()*TAU,d:.32+r()*.4,w:.07+r()*.1,h:.16+r()*.16,o:.5+r()*.5});
 const pos=ascPos(R,exist||[]);
 return {x:pos.x,y:pos.y,r:R,n,wr,oil,rd:3+Math.floor(r()*4),ro:r()*TAU,
  a:r()*TAU,dir:r()<.5?-1:1,k:grande?1:(.5+r()*1.5)*(R>60?1:1.8),sp:null,spk:-1,big:!!grande};}
function ascSemear(alvo){const r=Math.random;
 while(ASC.gs.length>alvo)ASC.gs.pop();
 /* as grandes primeiro: são as difíceis de encaixar, e deixar para o fim seria empurrá-las
    para cima de alguém */
 while(ASC.gs.length<alvo)ASC.gs.push(ascGearNew(ASC.gs.length<2||r()<.22,ASC.gs));
 /* a mestra é a maior: é a volta dela que vira batida */
 ASC.drv=null;for(const g of ASC.gs)if(!ASC.drv||g.r>ASC.drv.r)ASC.drv=g;
 ASC.acc=0;}
function ascBeatClear(){clearTimeout(ASC.beatRm);ASC.beatRm=null;
 document.body.classList.remove("asc-beat");}
/* A BATIDA: a mestra fechou a volta. a moldura pulsa e o impacto soa — o mesmo instante para
   os dois, que é o que faz parecer que a engrenagem MOVE a ficha e não só gira atrás dela */
function ascBeat(p){ascBeatClear();
 document.body.classList.add("asc-beat");
 ASC.beatRm=setTimeout(ascBeatClear,190);
 if(AUD.ctx&&!S.ui.mute)ascImpact(p);}
function ascStep(dt){const b=bandOf(S.ruido||0),p=ascPerf();
 const v=ASCV[b]||0;
 let nsp=0;   /* no máximo dois sprites por quadro: repintar o trem inteiro de uma vez passava de 50 ms */
 for(const g of ASC.gs){g.a+=v*g.k*g.dir*dt;
  if(g.spk!==Math.round(p*10)&&nsp<2){ascSprite(g,p);nsp++;}}   /* o ouro subiu: repinta o sprite */
 if(ASC.drv){ASC.acc+=v*ASC.drv.k*dt;
  if(ASC.acc>=TAU){ASC.acc-=TAU;ascBeat(p);}}
 ASC.dirty=true;}
/* A LAVAGEM DE FUNDO — o inferno escorrendo pelos cantos e, por cima dele, a tinta dourada. as
   duas na mesma camada e com pesos complementares: no p=0 não há uma gota de ouro, no p=1 não
   sobra vermelho nenhum.
   fica em CACHE porque ela só muda quando a banda ou a Perfeição mudam — três gradientes de
   tela cheia por quadro custavam mais que as dez engrenagens somadas (47fps contra 60) */
function ascWash(){const b=bandOf(S.ruido||0),p=ascPerf(),W=ASC.W,H=ASC.H;
 const k=b+"|"+Math.round(p*20)+"|"+W+"x"+H;
 if(ASC.washk===k&&ASC.wash)return ASC.wash;
 const cv=ASC.wash&&ASC.wash.width===W&&ASC.wash.height===H?ASC.wash:document.createElement("canvas");
 cv.width=W;cv.height=H;
 const c=cv.getContext("2d");if(!c)return null;
 c.clearRect(0,0,W,H);
 if(p<1){const a=(1-p)*(.1+b*.055);
  let gr=c.createRadialGradient(W*.04,H*.02,0,W*.04,H*.02,Math.max(W,H)*.78);
  gr.addColorStop(0,`rgba(96,26,18,${(a*.9).toFixed(3)})`);gr.addColorStop(1,"rgba(96,26,18,0)");
  c.fillStyle=gr;c.fillRect(0,0,W,H);
  gr=c.createRadialGradient(W*.98,H,0,W*.98,H,Math.max(W,H)*.7);
  gr.addColorStop(0,`rgba(58,20,14,${(a*.8).toFixed(3)})`);gr.addColorStop(1,"rgba(58,20,14,0)");
  c.fillStyle=gr;c.fillRect(0,0,W,H);}
 if(p>0){const gr=c.createLinearGradient(0,0,0,H);
  gr.addColorStop(0,`rgba(252,241,203,${(p*.10).toFixed(3)})`);
  gr.addColorStop(.55,`rgba(226,198,132,${(p*.05).toFixed(3)})`);
  gr.addColorStop(1,`rgba(255,250,232,${(p*.085).toFixed(3)})`);
  c.fillStyle=gr;c.fillRect(0,0,W,H);}
 ASC.wash=cv;ASC.washk=k;return cv;}
function ascDraw(c){const p=ascPerf(),W=ASC.W,H=ASC.H;
 c.clearRect(0,0,W,H);
 const w=ascWash();if(w)c.drawImage(w,0,0);
 /* e as engrenagens — SEM o recuo da zona ativa, de propósito. a regra 3 existe para que
    geometria não cubra nem faça piscar o campo em que você está trabalhando, e nada aqui pode:
    este canvas é z2, mora atrás do .wrap (z5), e o painel sob o cursor ou em edição volta a
    ser opaco pela regra do CSS — não há caminho para uma engrenagem aparecer por cima de um
    campo. o que havia era o efeito colateral: passar o mouse por perto APAGAVA a engrenagem,
    e um pedaço do fundo sumindo atrás de um painel translúcido é mais chamativo do que o
    fundo parado. quem continua sob a regra 3 é quem de fato cobre a ficha: peel, jam,
    correção e pistão. o único descarte que sobra aqui é o de quem está fora da tela. */
 for(const g of ASC.gs){
  if(!g.sp)continue;   /* a engrenagem sem sprite ainda entra no quadro seguinte (ascStep) */
  const R=g.r+4;
  if(g.x+R<0||g.x-R>W||g.y+R<0||g.y-R>H)continue;
  c.save();c.translate(g.x,g.y);c.rotate(g.a);
  c.drawImage(g.sp,-g.sp.width/2,-g.sp.height/2);c.restore();}}
const ASC=new ClimateEffect({id:"asc",cv:"fx-asc",zr:118,pad:26,fb:"#c15a45",
 timers:["beatRm"],
 state:{gs:[],drv:null,acc:0,lb:-1,beatRm:null,wash:null,washk:""},
 mount(){ASC.lb=bandOf(S.ruido||0);ascSemear(ASCN[ASC.lb]);ASC.dirty=true;},
 /* regra 6 — nada sobra: nem engrenagem, nem sprite, nem lavagem em cache, nem a classe da
    batida no body. o cache guarda um canvas do tamanho da tela: soltá-lo é o certo */
 tear(){ASC.gs=[];ASC.drv=null;ASC.acc=0;ASC.lb=-1;ASC.wash=null;ASC.washk="";ascBeatClear();},
 /* só na MUDANÇA de banda: semear a cada syncFX repovoaria o trem inteiro a cada clique */
 band(b){if(b===ASC.lb)return;ASC.lb=b;ascSemear(ASCN[b]);ASC.dirty=true;},
 step:ascStep,draw:ascDraw});
/* de propósito SEM o bloco `aud` da base: ela sobe e desce UM ganho, e aqui são dois — o
   industrial e o coral, cruzados pela Perfeição. quem cuida disso é o ascAudSync, e o tear da
   base não tem gain nenhum para mexer (this.aud é nulo, o audOff dela sai na primeira linha) */
/* a zona ativa, na forma que o Ascensão usa em TUDO (correção, peel e jam): o que está sob o
   cursor e o que está em edição ficam de fora, sempre, e o alvo nunca é um controle.
   um painel CONTÉM campos (é um painel) — quem não pode ter campo dentro é o alvo de texto do
   jam, e essa regra a mais mora no jamLivre */
function ascLivre(el){
 if(!el||!el.isConnected||!el.matches)return false;
 if(el.matches("input,textarea,select,button,a"))return false;
 if(el.matches(":hover"))return false;
 const a=document.activeElement;
 return !(a&&a!==document.body&&(el===a||el.contains(a)));}
const jamLivre=el=>ascLivre(el)&&!el.querySelector("input,textarea,select,button");
/* o cursor descansando em cima de um controle: a ficha inteira não se mexe nessa hora, senão
   o clique que você já está mirando anda 2px embaixo do ponteiro */
const ascMaoOcupada=()=>!!document.querySelector("button:hover,input:hover,textarea:hover,select:hover,a:hover,.rseg:hover,.chip:hover");

/* --- o assentamento: só na troca de aba, o conteúdo novo para como braço robótico --- */
let _lndT=null,_lndEl=null;
function ascLandClear(){clearTimeout(_lndT);_lndT=null;
 if(_lndEl){_lndEl.classList.remove("asc-land");_lndEl=null;}}
function ascLand(){ascLandClear();if(!ascOn(3))return;
 const m=S.ui.sess?$("sessview"):$("mainview");if(!m)return;
 _lndEl=m;m.classList.add("asc-land");
 _lndT=setTimeout(ascLandClear,560);}

/* --- A CORREÇÃO: o novo centro do Risco ---------------------------------------------
   um painel (ou, no topo, a ficha inteira) faz UM movimento travado e rápido e assenta de
   volta perfeitamente parado. dispara e termina — a classe some sozinha, não há loop.

   o PISO é a regra que segura tudo: entre duas correções passam no mínimo ASCPISO ms, sempre.
   nem o noiseup fura — o que ele ganha é a GARANTIA de que a correção acontece, e se o piso
   ainda não venceu ela apenas ESPERA e acontece no primeiro instante permitido. sem isso, a
   banda 5 com gatilhos empilhados voltaria a ser vibração contínua com outro nome. */
const ASCPISO=5600;
/* o intervalo do agendador segue o ARCO, e por isso ele NÃO é uma rampa: raro na 3 (o processo
   mal começou), frequente na 4 (a violência, o metal ganhando), e mais espaçado de novo na 5.
   o topo ter mais silêncio é de propósito — a banda 5 é a calma da certeza absoluta, não o
   auge do nervosismo. quem já está certo não precisa se reajustar toda hora; quando ele age,
   age uma vez e a luz corta. o piso continua valendo por baixo de tudo isso */
const ascGap=b=>(b>=5?24+Math.random()*26:b>=4?18+Math.random()*17:40+Math.random()*30)*1000;
let _crT=null,      /* o agendador de fundo — um timer só, sempre reagendado */
    _crEl=null,_crRm=null,
    _crLast=-1e9,   /* o instante da última correção: é daqui que o piso conta */
    _crForce=false, /* um gatilho pediu uma: ela não se perde, no máximo espera o piso */
    _crLoud=0;      /* o Ruído acabou de subir: o estalo sai mais alto por alguns segundos */
let _jgEl=null,_jgRm=null;

/* o corte de julgamento (só banda 5): um traço reto atravessa o que travou, no mesmo instante
   em que trava, e some junto — o overlay morre em 260ms e a animação já acabou antes disso */
function ascJudgeClear(){clearTimeout(_jgRm);_jgRm=null;
 if(_jgEl&&_jgEl.parentNode)_jgEl.parentNode.removeChild(_jgEl);_jgEl=null;}
function ascJudge(el){ascJudgeClear();
 /* no papel, o corte atravessa o TÍTULO do bloco: luz por cima dos números, nunca */
 const h=el.querySelector&&el.querySelector(":scope > h2");if(h)el=h;else if(el.closest&&el.closest(".dossie")&&!el.matches("h2"))return;
 const r=el.getBoundingClientRect();
 const t=Math.max(0,r.top),bt=Math.min(innerHeight,r.bottom);
 if(r.width<40||bt-t<12)return;
 const d=document.createElement("div");d.className="fx-judge";
 d.style.cssText=`left:${Math.round(r.left)}px;top:${Math.round(t)}px;width:${Math.round(r.width)}px;height:${Math.round(bt-t)}px`;
 d.appendChild(document.createElement("i"));
 document.body.appendChild(d);_jgEl=d;
 _jgRm=setTimeout(ascJudgeClear,260);}

function ascCorrClear(){clearTimeout(_crRm);_crRm=null;
 if(_crEl){_crEl.classList.remove("asc-correct");_crEl=null;}
 ascJudgeClear();}
/* o alvo: UM por vez, e nunca onde você está. na banda 5 às vezes é a ficha inteira — e aí a
   exigência é maior, porque mover o .wrap move tudo: só com nada em foco e nada sob a mão */
function ascCorrAlvo(b){
 if(b>=5&&Math.random()<.3){const w=document.querySelector(".wrap"),a=document.activeElement;
  if(w&&(!a||a===document.body)&&!ascMaoOcupada())return w;}
 const out=[];
 document.querySelectorAll(".wrap .panel").forEach(p=>{
  if(!ascLivre(p)||p.matches(":focus-within"))return;
  const r=p.getBoundingClientRect();
  if(r.width<120||r.height<28||r.bottom<8||r.top>innerHeight-8)return;
  out.push(p);});
 return out.length?out[Math.floor(Math.random()*out.length)]:null;}
/* o evento. devolve true se a correção ACONTECEU agora */
function ascCorrNow(force){
 if(force)_crForce=true;
 if(!ascOn(3)||ascModal())return false;
 const agora=performance.now(),falta=ASCPISO-(agora-_crLast);
 if(falta>0){                          /* o piso é absoluto — ninguém fura, nem gatilho */
  if(_crForce)ascCorrArm(falta+40);    /* quem pediu não perde: acontece quando o piso vencer */
  return false;}
 ascCorrClear();
 const b=bandOf(S.ruido||0),alvo=ascCorrAlvo(b);
 if(!alvo)return false;                /* tudo ocupado: a máquina espera a próxima janela */
 _crForce=false;_crLast=agora;
 _crEl=alvo;alvo.classList.add("asc-correct");
 /* O MESMO EVENTO, DUAS CARAS, e quem escolhe é a Perfeição — não a banda. no inferno é o
    estalo metálico sujo e nada mais; no ouro é o corte de luz reto no MESMO instante do som.
    a chance de o corte sair é o próprio p, então a travessia é contínua: em 50% metade das
    correções vira luz, e é essa alternância que faz a ficha parecer estar sendo trocada peça
    por peça. no meio do caminho ainda escapa a rachadura — ouro preso embaixo do metal */
 const p=ascPerf();
 if(Math.random()<p)ascJudge(alvo);
 else if(p>0&&p<.8&&Math.random()<p*1.6)ascCrack(alvo);
 if(AUD.ctx&&!S.ui.mute&&b>=2)ascClick(AUD.ctx.currentTime+.005,agora<_crLoud);
 _crRm=setTimeout(ascCorrClear,alvo.classList.contains("wrap")?480:400);
 ascCorrSched();                       /* a correção que acabou de sair reancora o agendador */
 return true;}
/* o agendador: um timer só. se o ascCorrNow rearmou (adiamento pelo piso), não sobrescreve */
function ascCorrArm(ms){clearTimeout(_crT);
 _crT=setTimeout(()=>{_crT=null;ascCorrNow(false);if(!_crT)ascCorrSched();},Math.max(60,ms));}
function ascCorrSched(){ascCorrArm(ascGap(bandOf(S.ruido||0)));}

/* --- O OURO VAZANDO — a Perfeição ainda presa embaixo do inferno ------------------------
   uma rachadura quente abre numa junta de aço por um instante, como se algo radiante estivesse
   pressionando por baixo do metal sujo, e fecha no mesmo movimento. é o estágio INTERMEDIÁRIO
   do eixo dourado: em perf baixo ela é o único ouro que se vê, e some quando o ouro deixa de
   precisar vazar porque já É a moldura (perf alto, tudo CSS). nunca é protagonista — sai de
   carona na correção e no pistão, sempre sorteada, sempre sozinha, sempre sumindo. */
let _ckEl=null,_ckRm=null;
function crackClear(){clearTimeout(_ckRm);_ckRm=null;
 if(_ckEl&&_ckEl.parentNode)_ckEl.parentNode.removeChild(_ckEl);_ckEl=null;}
function ascCrack(el){const p=ascPerf();
 if(!ascOn(1)||p<=0||p>=.8||!el||!el.getBoundingClientRect)return;
 const r=el.getBoundingClientRect();
 if(r.width<90||r.height<26)return;
 const vert=Math.random()<.35;
 let cs;
 if(vert){                                                /* a junta vertical */
  const h=Math.min(r.height-8,54+Math.random()*90),t=r.top+Math.random()*(r.height-h);
  if(t<4||t+h>innerHeight-4)return;
  cs=`left:${Math.round(Math.random()<.5?r.left-7:r.right+4)}px;top:${Math.round(t)}px;width:3px;height:${Math.round(h)}px`;
 }else{                                                   /* a junta horizontal */
  const w=Math.min(r.width-10,90+Math.random()*170),l=r.left+Math.random()*(r.width-w),
   y=Math.random()<.5?r.top:r.bottom-3;
  if(y<4||y>innerHeight-6)return;
  cs=`left:${Math.round(l)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:3px`;}
 crackClear();
 const d=document.createElement("div");d.className=vert?"fx-crack v":"fx-crack";
 d.style.cssText=cs;document.body.appendChild(d);_ckEl=d;
 _ckRm=setTimeout(crackClear,470);}

/* --- O PISTÃO — a máquina operando SOBRE a carne ----------------------------------------
   um lado do painel é comprimido e solto, travado, com o estalo metálico. a diferença para a
   correção é de quem age: a correção é o painel se ajustando, o pistão é algo de FORA prensando
   ele. por isso os dois nunca saem juntos. é peça do EIXO RUÍDO: nasce na banda 3 e vai até a
   5, e quem o mata é a Perfeição — quando não sobra carne para prensar, não há o que prensar.
   piso próprio, zona ativa igual à de todo o resto do Risco. */
const ASCXPISO=9000;
let _pxT=null,_pxEl=null,_pxRm=null,_pxLast=-1e9,_pxB=false;
function pistonClear(){clearTimeout(_pxRm);_pxRm=null;
 if(_pxEl){_pxEl.classList.remove("asc-piston");_pxEl.style.removeProperty("--porig");_pxEl=null;}}
function pistonNow(){const b=bandOf(S.ruido||0),p=ascPerf();
 if(!ascOn(3)||ascModal()||performance.now()-_pxLast<ASCXPISO)return false;
 if(Math.random()<p)return false;       /* o ouro cobriu justamente esta: o inferno rareia */
 if(_crEl)return false;                 /* correção em curso: um alvo por vez, sempre */
 const alvo=ascCorrAlvo(1);             /* o 1 tira o caso do .wrap: o pistão prensa PAINEL */
 if(!alvo||alvo===_crEl)return false;
 pistonClear();
 _pxLast=performance.now();
 _pxEl=alvo;alvo.style.setProperty("--porig",Math.random()<.5?"left":"right");
 alvo.classList.add("asc-piston");
 if(AUD.ctx&&!S.ui.mute)ascClick(AUD.ctx.currentTime+.07);  /* o estalo no fundo do curso */
 if(Math.random()<p*1.6)ascCrack(alvo);                     /* o ouro espremido pela junta */
 _pxRm=setTimeout(pistonClear,440);return true;}
function pistonSched(){clearTimeout(_pxT);_pxB=bandOf(S.ruido||0)>=4;
 _pxT=setTimeout(()=>{pistonNow();pistonSched();},(_pxB?17+Math.random()*16:34+Math.random()*26)*1000);}

/* --- a pele que descasca: um overlay revela aço e circuito por baixo, e fecha ---
   candidatos: a borda de cima de um painel ou a caixa de um título. nunca sob o cursor,
   sob edição, nem com modal aberto */
/* o peel e o jam ganharam gatilho (Parte 5), e gatilho dispara na SUA mão: apagando texto
   depressa você chamaria um por segundo. cada um tem o seu piso, pelo mesmo motivo da
   correção — o que vale para o evento principal vale para os dois de apoio */
const ASCPPISO=11000,ASCJPISO=7000;
/* _pkB guarda em que metade do arco o timer atual foi armado (baixa ou 4+). subir de banda tem
   que reancorar a cadência na hora — senão a ficha fica presa no ritmo lento por mais um minuto */
let _pkT=null,_pkEl=null,_pkRm=null,_pkLast=-1e9,_pkB=false;
function peelClear(){clearTimeout(_pkRm);_pkRm=null;
 if(_pkEl&&_pkEl.parentNode)_pkEl.parentNode.removeChild(_pkEl);_pkEl=null;}
function peelPick(){const out=[];
 document.querySelectorAll(".panel").forEach(p=>{
  if(!ascLivre(p))return;
  const r=p.getBoundingClientRect();
  if(r.width<130||r.top<10||r.top>innerHeight-46)return;
  out.push({x:r.left,y:r.top,w:r.width,h:7}); /* a borda abrindo */
  const h=p.querySelector("h2");if(!h||!jamLivre(h))return;
  const q=h.getBoundingClientRect();
  if(q.width>70&&q.height>8&&q.top>10&&q.bottom<innerHeight-10)out.push({x:q.left-4,y:q.top-3,w:q.width+8,h:q.height+6});});
 return out.length?out[Math.floor(Math.random()*out.length)]:null;}
/* o peel desce até a banda 2 por causa do ARCO: é justamente lá embaixo que ele conta a fusão
   à força (aço ENTRANDO na carne — ver .fx-peel das bandas baixas no CSS), e um recorte que só
   existisse no fim do processo nunca mostraria o começo dele. o que muda é a CADÊNCIA: nas
   bandas 2-3 o agendador é raríssimo e não há gatilho nenhum chamando — é um lembrete, não um
   acontecimento. da 4 para cima o ritmo do prompt-base fica exatamente como estava */
function peelNow(){peelClear();
 if(!ascOn(2)||ascModal()||performance.now()-_pkLast<ASCPPISO)return false;
 const a=peelPick();if(!a)return false;
 _pkLast=performance.now();
 const d=document.createElement("div");d.className="fx-peel";
 d.style.cssText=`left:${Math.round(a.x)}px;top:${Math.round(a.y)}px;width:${Math.round(a.w)}px;height:${Math.round(a.h)}px`;
 document.body.appendChild(d);_pkEl=d;
 _pkRm=setTimeout(peelClear,1100);return true;}
/* o timer de fundo virou RESERVA do gatilho (o ócio é que chama o peel agora): bem mais raro —
   e nas bandas baixas, onde gatilho nenhum o chama, ele é o único, e por isso ainda mais lento */
function peelSched(){clearTimeout(_pkT);const b=bandOf(S.ruido||0);_pkB=b>=4;
 _pkT=setTimeout(()=>{peelNow();peelSched();},_pkB?40000+Math.random()*35000:74000+Math.random()*46000);}

/* --- o glitch mecânico: a junta emperra e força o mesmo fim de curso, ou salta e se corrige.
   só em texto — nunca em campo de edição, botão ou aba, para não desalinhar um clique --- */
const JAMSEL=".panel h2,label,.hint,.rec .rn,.attr .an";
let _jmT=null,_jmEl=null,_jmRm=null,_jmLast=-1e9;
function jamClear(){clearTimeout(_jmRm);_jmRm=null;
 if(_jmEl){_jmEl.classList.remove("fx-jam","fx-jolt");_jmEl=null;}}
function jamPick(){const out=[];document.querySelectorAll(JAMSEL).forEach(el=>{
  if(!jamLivre(el))return;
  const r=el.getBoundingClientRect();
  if(r.width<40||r.height<8||r.top<12||r.bottom>innerHeight-12)return;out.push(el);});
 return out.length?out[Math.floor(Math.random()*out.length)]:null;}
/* o alvo do GATILHO: a junta que emperra é a mais perto do que você acabou de fazer — o rótulo
   do campo que você apagou, o nome do recurso que você gastou. o campo em si nunca: ele está
   em foco, e a zona ativa não abre exceção nem para o gatilho que a invocou */
function jamPerto(el){if(!el||!el.isConnected||!el.closest)return null;
 const p=el.closest(".rec,.attr")||el.closest(".panel");if(!p)return null;
 const out=[];p.querySelectorAll(JAMSEL).forEach(x=>{if(jamLivre(x))out.push(x);});
 return out.length?out[Math.floor(Math.random()*out.length)]:null;}
function jamNow(min,alvo){jamClear();
 if(!ascOn(min||5)||ascModal()||performance.now()-_jmLast<ASCJPISO)return false;
 const el=(alvo&&jamLivre(alvo))?alvo:jamPick();
 if(!el)return false;
 _jmLast=performance.now();
 _jmEl=el;el.classList.add(Math.random()<.6?"fx-jam":"fx-jolt");
 _jmRm=setTimeout(jamClear,900);return true;}
/* também reserva de fundo: o jam de verdade nasce do que VOCÊ faz (ver TRIGFX.asc) */
function jamSched(){clearTimeout(_jmT);_jmT=setTimeout(()=>{jamNow();jamSched();},50000+Math.random()*45000);}

/* ============ O SOM DOS DOIS EIXOS ============
   o RUÍDO manda no volume do industrial (drone distorcido + impactos de engrenagem + estalos
   ásperos). a PERFEIÇÃO faz o crossfade: ela abaixa o inferno e levanta o coral, e no meio do
   caminho os dois tocam juntos de propósito — ouvir o coral nascendo por cima da distorção é
   parte do que a transformação deveria dar de desconfortável. */
const ascLvl=b=>b>=5?.030:(b>=4?.024:(b>=3?.017:(b>=2?.011:.006)));
const ascAnjLvl=p=>.012+p*.018;   /* o coral não precisa ser alto: ele precisa cobrir */
/* o estalo. no inferno é sujo e áspero (banda larga, ruído junto); no ouro é um corte curto,
   alto e limpo. os dois saem no mesmo evento com pesos complementares — nunca há um terceiro
   som, é o MESMO estalo sendo trocado peça por peça, igual ao resto da ficha.
   forte = o estalo do surto: mais alto e mais nítido */
function ascClick(t,forte){const c=AUD.ctx;if(!c)return;const p=ascPerf();
 try{
  if(p<1){ /* o lado sujo */
   const g=c.createGain(),f=c.createBiquadFilter(),o=c.createOscillator();
   f.type="bandpass";f.frequency.value=(forte?3100:2300)+Math.random()*1000;f.Q.value=forte?9:5.5;
   o.type="square";o.frequency.value=1900+Math.random()*900;
   const pk=(forte?.042:.022)*(1-p);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.003);
   g.gain.exponentialRampToValueAtTime(.0001,t+(forte?.09:.065));
   o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.13);
   /* e a aspereza: um estouro curto de ruído junto do estalo. é isto que o faz soar a metal
      batendo em metal sujo, e não a um bip de sintetizador */
   const n=Math.floor(c.sampleRate*.05),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
   for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*(1-i/n);
   const s=c.createBufferSource();s.buffer=bf;
   const nf=c.createBiquadFilter();nf.type="bandpass";nf.frequency.value=1500+Math.random()*1400;nf.Q.value=1.1;
   const ng=c.createGain();ng.gain.setValueAtTime(pk*.85,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.06);
   s.connect(nf);nf.connect(ng);ng.connect(c.destination);s.start(t);s.stop(t+.08);}
  if(p>0){ /* o lado do julgamento: seno alto, ataque instantâneo, decaimento curto e limpo */
   const g=c.createGain(),o=c.createOscillator();
   o.type="sine";o.frequency.value=2093;                         /* C7 */
   const o2=c.createOscillator();o2.type="sine";o2.frequency.value=3136;
   const g2=c.createGain();g2.gain.value=.4;o2.connect(g2);g2.connect(g);
   const pk=(forte?.03:.02)*p;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.002);
   g.gain.exponentialRampToValueAtTime(.0001,t+.16);
   o.connect(g);g.connect(c.destination);o.start(t);o2.start(t);o.stop(t+.2);o2.stop(t+.2);}
 }catch(e){}}
/* O IMPACTO da engrenagem-mestra: o golpe pesado do maquinário fechando a volta. corpo grave
   com queda rápida de pitch + o baque de ruído filtrado. é a batida da "banda de metal", e é o
   primeiro som que o ouro cala — na catedral a máquina gira sem fazer barulho */
function ascImpact(p){const c=AUD.ctx;if(!c||S.ui.mute||!ascOn(1))return;
 const b=bandOf(S.ruido||0),t=c.currentTime+.01,k=(1-(p==null?ascPerf():p));
 if(k<=.02)return;
 const pk=(b>=5?.075:(b>=4?.058:(b>=3?.042:(b>=2?.028:.017))))*k;
 try{
  const o=c.createOscillator();o.type="sine";
  o.frequency.setValueAtTime(104,t);o.frequency.exponentialRampToValueAtTime(31,t+.16);
  const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+.006);
  g.gain.exponentialRampToValueAtTime(.0001,t+.34);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.4);
  /* o baque: ruído curto num passa-baixa. dá o "peso" que o seno sozinho não tem */
  const n=Math.floor(c.sampleRate*.2),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.4);
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=340;f.Q.value=2.6;
  const ng=c.createGain();ng.gain.setValueAtTime(pk*.9,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.22);
  s.connect(f);f.connect(ng);ng.connect(c.destination);s.start(t);s.stop(t+.26);}catch(e){}}
/* o RANGIDO: metal sob esforço, no meio dos impactos. varredura de pitch subindo e freando */
function ascServo(){if(!AUD.ctx||S.ui.mute||!ascOn(3))return;
 const k=1-ascPerf();if(k<=.05)return;
 const c=AUD.ctx,t=c.currentTime,b=bandOf(S.ruido||0),dur=.2+Math.random()*.2,pico=(b>=5?.03:.02)*k;
 try{const g=c.createGain(),f=c.createBiquadFilter(),o=c.createOscillator();
  f.type="bandpass";f.Q.value=3.2;f.frequency.setValueAtTime(650,t);
  f.frequency.linearRampToValueAtTime(1800,t+dur*.5);f.frequency.linearRampToValueAtTime(600,t+dur);
  o.type="sawtooth";o.frequency.setValueAtTime(150+Math.random()*60,t);
  o.frequency.linearRampToValueAtTime(500+Math.random()*230,t+dur*.45);
  o.frequency.linearRampToValueAtTime(230,t+dur); /* sobe rápido, freia: o motor sob carga */
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pico,t+.012);
  g.gain.setValueAtTime(pico,t+dur-.03);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.06);
  o.connect(f);f.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.12);}catch(e){}}
/* regra 6: sair do Risco deixa OS DOIS barramentos caindo, não só o industrial */
function ascAudOff(){clearTimeout(AUD.atimer);AUD.atimer=null;AUD.aon=false;AUD.jon=false;
 if(!AUD.ctx)return;try{const t=AUD.ctx.currentTime;
  for(const g of [AUD.agn,AUD.ajn]){if(!g)continue;
   g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.5);}}catch(e){}}
function ascAudTick(){if(!AUD.aon)return;const b=bandOf(S.ruido||0);
 ascServo();
 AUD.atimer=setTimeout(ascAudTick,(b>=5?9+Math.random()*9:13+Math.random()*13)*1000);}
/* O CROSSFADE. os dois ganhos são complementares e ambos derivam de p: no 0 o coral está em
   zero absoluto (nenhum ouro se ouve sem Perfeição), no 1 o industrial está em zero absoluto
   (o inferno some mesmo com o Ruído em 5), e no meio os dois têm ganho > 0 ao mesmo tempo */
function ascAudSync(want,b){
 if(!want||!AUD.gest)return ascAudOff();
 if(!audBuild())return;
 if(AUD.ctx.state==="suspended")AUD.ctx.resume().catch(()=>{});
 const p=ascPerf();
 try{const t=AUD.ctx.currentTime;
  AUD.agn.gain.cancelScheduledValues(t);
  AUD.agn.gain.setTargetAtTime(ascLvl(b)*(1-p),t,1.6);
  AUD.ajn.gain.cancelScheduledValues(t);
  AUD.ajn.gain.setTargetAtTime(ascAnjLvl(p)*p,t,2.4);   /* o coral entra mais devagar */
  AUD.jon=p>0;}catch(e){}
 if(!AUD.aon){AUD.aon=true;AUD.atimer=setTimeout(ascAudTick,(5+Math.random()*7)*1000);}}

/* --- as reações às SUAS ações. o Ascensão não é aleatório: ele te observa e te ajusta ------
   parou: a máquina APROVEITA. você quieto é a janela boa para recalibrar — a correção vem, e
   a pele descasca junto. o piso continua mandando: se ele barrar, nada é forçado (isso é só do
   noiseup), só a próxima janela chega bem mais cedo.
   a chance segue o ARCO e não uma rampa: o pico é a banda 4 (a violência), e na 5 ela cai de
   novo — no topo o silêncio é parte do personagem, e ele age menos e mais definitivo */
function ascIdle(){const b=bandOf(S.ruido||0);
 if(!ascOn(3))return;
 if(Math.random()<(b>=5?.5:b>=4?.65:.42)&&!ascCorrNow(false))ascCorrArm(5000+Math.random()*7000);
 if(ascOn(4)&&Math.random()<.55){peelNow();peelSched();}}
/* mexeu na ficha (apagou texto, gastou recurso): a junta emperra JUSTO ali, no que você fez.
   o metal reage ao gesto — não é sorteio cego em outro canto da tela */
function ascJam(d){const b=bandOf(S.ruido||0);
 if(!ascOn(4)||Math.random()>=(b>=5?.7:.4))return;
 let ref=(d&&d.el)||null;
 if(!ref&&d&&d.rec)ref=$("cur_"+d.rec);   /* o recurso que mudou tem o campo com id conhecido */
 jamNow(4,ref?jamPerto(ref):null);}
/* o Ruído subiu: o estalo sai mais alto e mais nítido por alguns segundos, e a próxima
   correção está GARANTIDA — o que não quer dizer imediata. o piso não abre exceção nem aqui:
   se ele ainda não venceu, a correção espera e sai no primeiro instante permitido */
function ascSurto(){if(!ascOn(3))return;
 _crLoud=performance.now()+9000;
 if(AUD.ctx&&!S.ui.mute)ascClick(AUD.ctx.currentTime+.02,true);
 ascCorrNow(true);}

/* as frases: o Ascensão não ameaça nem se desculpa — CONSTATA, de cima, com a calma de quem já
   trocou tudo que doía. no noiseup ele devolve os sussurros do topo (SUS_ASC.hi).
   NÃO existe reação a `act`: você voltar a se mexer não interrompe nada aqui. o Eco morre
   quando você escapa; o Ascensão não se importa — ele estava certo antes e continua certo. */
TRIG.asc={
 idle:["parado é mais fácil de alinhar","aproveitei para te corrigir","você não precisava se mexer mesmo",
  "obrigado por ficar quieto","assim eu trabalho melhor"].concat(SUS_ASC.mid),
 erase:["corrigido","{apagado} era um defeito","apaguei antes de você","você chegou à mesma conclusão",
  "{apagado}. nem devia estar aí."],
 resource:["um número a menos para gerenciar","a carne gasta. eu não.","isso vai acabar de qualquer jeito",
  "reservas são um problema de quem é feito de carne"],
 tabopen:["já está calibrado aqui também","não há parte sua fora do projeto","esta página também é minha"],
 click:["o dedo hesitou. a peça não vai hesitar.","reparei no atraso","mão é uma ferramenta antiga"],
 noiseup:SUS_ASC.hi.concat(["mais uma peça encaixou","o ajuste está adiantado","não dói. nunca doeu."])};
/* e os efeitos dos mesmos gatilhos — `act` fica de fora de propósito (ver acima) */
TRIGFX.asc={idle:ascIdle,erase:ascJam,resource:ascJam,noiseup:ascSurto};

/* sair do Ascensão (ou calmar) apaga timers, overlays, classes e o zumbido — e nenhuma
   correção pode ficar pendurada com transform em cima de um painel: o travamento em si é CSS
   por data-el, então o resto volta ao movimento suave sozinho */
function ascSync(){const b=bandOf(S.ruido||0),on=ascOn(1);
 if(!on)ascLandClear();
 if(on&&b>=3){if(!_crT)ascCorrSched();}else{clearTimeout(_crT);_crT=null;_crForce=false;_crLoud=0;}
 if(!on||b<3)ascCorrClear();
 /* o pistão vive na faixa 3-4 e em nenhum outro lugar: descer da 5 tem que APAGAR a classe,
    senão a compressão fica pendurada num painel que já virou geometria dourada */
 /* o pistão é do inferno e vai até o topo do Ruído agora; quem o apaga é a Perfeição, e isso
    é sorteio dentro do pistonNow — não gate de banda */
 if(on&&b>=3){if(!_pxT||_pxB!==(b>=4))pistonSched();}else{clearTimeout(_pxT);_pxT=null;}
 if(!on||b<3)pistonClear();
 /* O OURO É EXCLUSIVO DA PERFEIÇÃO, e some no instante em que ela sai de faixa: a rachadura só
    vive na travessia (0 < p < .8) e o corte de luz só onde há p. sem isto, baixar a barra ou
    trocar de personagem deixaria luz dourada acesa numa ficha que voltou a ser só carne */
 const p=ascPerf();
 if(!on||p<=0||p>=.8)crackClear();
 if(!on||p<=0)ascJudgeClear();
 if(on&&b>=2){if(!_pkT||_pkB!==(b>=4))peelSched();}else{clearTimeout(_pkT);_pkT=null;peelClear();}
 /* o agendador do jam continua sendo da banda 5; o que desce para a 4 é o jam POR GATILHO, e
    por isso a classe só é varrida quando o Risco inteiro sai do ar ou cai abaixo da 4 */
 if(on&&b>=5){if(!_jmT)jamSched();}else{clearTimeout(_jmT);_jmT=null;}
 if(!on||b<4)jamClear();
 /* as engrenagens (regra 1/6 da base: montar, redimensionar, apagar e esquecer) e a cobertura
    dourada que o CSS lê. o ascOuroSync também tira a variável quando o Risco sai de cena */
 ASC.sync();ascOuroSync();
 if(!on)ascBeatClear();
 /* o som existe a partir da banda 1 — o industrial é o AMBIENTE do Risco agora, não um
    extra de banda alta. o volume é que escala, e o coral entra por cima pela Perfeição */
 ascAudSync(on&&!S.ui.mute,b);}

/* ============ PRESENÇA / INTRUSÃO — Risco Pacto ============
   os outros cinco DECORAM a tela. o Pacto invade a conversa: ele responde ao que você acabou
   de fazer, oferece, e no topo te chama pelo nome. o medo é ter alguém do outro lado.

   CONTRATO DE SEGURANÇA — vale para tudo que está abaixo desta linha, com UMA exceção nomeada:
   nada aqui muta S, rouba foco ou escreve no .value de qualquer input/textarea. o botão que
   "pede clique" é box-shadow e nada mais: se você clicar, roda o onclick normal dele, sem nada
   extra. o texto que "se completa" é uma div sobreposta que se remove sozinha. o número que
   "hesita" é o próprio campo tremendo, borrando e sumindo por um instante: nada é desenhado
   por cima dele, e o valor certo é o único que aparece, sempre.

   A EXCEÇÃO (Lei do Consentimento dramatizada): o SEQUESTRO DO CONSENTIMENTO, lá no fim deste
   bloco, escreve de verdade — e é a única coisa neste arquivo que escreve. só na banda 5, uma
   vez a cada 60-90s, por 3-5s, e SÓ no único campo de texto livre que já estava em foco
   recebendo as suas teclas. nunca em número, nunca em contador de jogo, nunca em dois campos,
   nunca em S direto. bandas 1-4 continuam 100% ilusão: ele PREFERE que você aceite. */
const pacBase=min=>S.risco==="pac"&&bandOf(S.ruido||0)>=(min||1)&&!S.ui.calm&&!RM()&&!document.hidden;
/* o Pacto inteiro se cala durante o minuto do silêncio (ver pacEscultor) */
const pacOn=min=>pacBase(min)&&!(performance.now()<PCT.mudoAte);
const pacModal=()=>$("modal").classList.contains("on");
/* nunca sobre o que está sob o cursor nem sobre o que está em edição */
const pacLivre=el=>!el.matches(":hover")&&!(document.activeElement&&(el===document.activeElement||el.contains(document.activeElement)));

/* --- o nome: lido no instante da fala (o usuário pode trocá-lo agora), nunca cacheado --- */
function pacNome(){return((S.nome||"").trim()||(S.jogador||"").trim()).slice(0,24);}
/* sem nome nenhum: o vocativo do fim cai fora (soaria truncado) e o do começo vira "você" */
function pacTx(tx){if(tx.indexOf("{nome}")<0)return tx;
 const n=pacNome();if(n)return tx.replace(/\{nome\}/g,n);
 return tx.replace(/ *, *\{nome\}/g,"").replace(/\{nome\}/g,"você");}

/* --- parte 1: a reação. o sussurro do Pacto vem LOGO DEPOIS de você fazer algo, como se
   a presença estivesse respondendo — e não no compasso frio de um timer --- */
/* last começa muito no passado: a carência não deve valer para a PRIMEIRA reação da sessão */
let PACR={bound:false,last:-1e9,t:null};
function pacSpeak(){const b=bandOf(S.ruido||0),e=RSC("pac");if(!e)return;
 const lst=susOf(e,b);
 showWhisper(pacTx(lst[Math.floor(Math.random()*lst.length)]),climLivre(240,58));
 if(b>=4&&Math.random()<.5)pacMurmur();}
function pacReact(){if(!pacOn(2)||S.ui.mute||PACR.t)return;
 const now=performance.now();
 if(now-PACR.last<9000)return; /* nem toda interação vira resposta: senão vira tique, não presença */
 if(Math.random()>=(bandOf(S.ruido||0)>=4?.5:.3))return;
 PACR.last=now;
 PACR.t=setTimeout(()=>{PACR.t=null;if(pacOn(2)&&!S.ui.mute)pacSpeak();},1000+Math.random()*1000);}
function pacBind(on){if(on===PACR.bound)return;PACR.bound=on;
 const m=on?"addEventListener":"removeEventListener";
 document[m]("pointerdown",pacReact,{capture:true,passive:true});
 document[m]("focusout",pacReact,{capture:true,passive:true});}

/* --- parte 2: o texto que se completa. fantasma SOBREPOSTO ao fim do que você escreveu —
   nunca entra no campo, nunca altera o valor, nunca dispara evento --- */
const PAC_SUG=["…e você aceitou","…como combinamos","…o preço já foi pago","…não foi?","…eu lembro disso"];
let _pacTb=false,_sugT=null,_sugRm=null,_sugEl=null,_sugLast=-1e9,_pacKey=0,_mcx=null;
/* medida de texto num canvas fora da tela: sem reflow, sem nó extra no documento */
function pacTextW(cs,s){try{if(!_mcx)_mcx=document.createElement("canvas").getContext("2d");
 _mcx.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
 return _mcx.measureText(s).width;}catch(e){return -1;}}
function pacSugClear(){clearTimeout(_sugRm);_sugRm=null;
 if(_sugEl&&_sugEl.parentNode)_sugEl.parentNode.removeChild(_sugEl);_sugEl=null;}
/* cada tecla/input REARMA a espera: a sugestão só nasce depois que você para de verdade */
function pacType(e){const t=e.target;if(!TXIN(t))return;
 _pacKey=performance.now();clearTimeout(_sugT);_sugT=null;
 if(!pacOn(3))return;
 /* a confiança dele cresce com a banda: na 3 ele espera você parar de verdade, na 5 ele quase
    não espera — é a mesma oferta, feita cada vez mais perto do seu ouvido */
 const b=bandOf(S.ruido||0);
 _sugT=setTimeout(()=>{_sugT=null;pacSuggest(t);},(b>=5?1500:b>=4?2000:2600)+Math.random()*1500);}
function pacTypeBind(on){if(on===_pacTb)return;_pacTb=on;
 const m=on?"addEventListener":"removeEventListener";
 document[m]("input",pacType,{capture:true,passive:true});
 document[m]("keydown",pacType,{capture:true,passive:true});
 if(!on){clearTimeout(_sugT);_sugT=null;pacSugClear();}}
function pacSuggest(t){pacSugClear();
 if(!pacOn(3)||!t||!t.isConnected||pacModal())return;
 if(performance.now()-_pacKey<2000)return;   /* voltou a digitar: a presença não interrompe */
 const b=bandOf(S.ruido||0);
 /* carência e chance por banda: raro na 3, insistente na 5 — e ainda assim só oferta */
 if(performance.now()-_sugLast<(b>=5?13000:b>=4?19000:28000))return;
 if((t.value||"").trim().length<3||Math.random()>=(b>=5?.5:b>=4?.36:.24))return;
 const r=t.getBoundingClientRect();
 if(r.width<70||r.height<12||r.bottom<24||r.top>innerHeight-24)return;
 const cs=getComputedStyle(t),fs=parseFloat(cs.fontSize)||14;
 let x=r.left+8,y=r.bottom+1; /* padrão (e único caso da textarea): flutuando sob o campo */
 if(t.tagName==="INPUT"){ /* uma linha só: dá para medir e encostar no fim do que foi escrito */
  const w=pacTextW(cs,t.value||"");
  const px=r.left+(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.borderLeftWidth)||0)+w-(t.scrollLeft||0)+5;
  /* medida suspeita (fonte que o canvas não aceitou) cai no fantasma flutuante, sem encavalar */
  if(w>0&&px>r.left&&px<r.right-40){x=px;y=r.top+(r.height-fs*1.25)/2;}}
 _sugLast=performance.now();
 const d=document.createElement("div");d.className="pac-sug";
 d.style.cssText=`left:${Math.round(x)}px;top:${Math.round(y)}px;font-size:${cs.fontSize};`+
  `font-family:${cs.fontFamily};max-width:${Math.max(80,Math.round(innerWidth-x-12))}px`;
 d.textContent=PAC_SUG[Math.floor(Math.random()*PAC_SUG.length)];
 document.body.appendChild(d);_sugEl=d;
 _sugRm=setTimeout(pacSugClear,1500);}

/* --- parte 3: a autonomia simulada. três micro-intrusões, nenhuma delas executa ação --- */
let _autoT=null,_begEl=null,_begRm=null,_carEl=null,_carRm=null,_hesEl=null,_hesRm=null;
function pacBegClear(){clearTimeout(_begRm);_begRm=null;
 if(_begEl){_begEl.classList.remove("pac-beg");_begEl=null;}}
function pacCarClear(){clearTimeout(_carRm);_carRm=null;
 if(_carEl&&_carEl.parentNode)_carEl.parentNode.removeChild(_carEl);_carEl=null;}
function pacHesClear(){clearTimeout(_hesRm);_hesRm=null;
 if(_hesEl)_hesEl.classList.remove("pac-hes-n");_hesEl=null;}
function pacAutoClear(){pacBegClear();pacCarClear();pacHesClear();}
/* o botão que pede clique: só stepper e aba — nada destrutivo. e é classe de brilho, mais nada:
   ignorá-lo não faz nada, clicá-lo faz exatamente o que aquele botão sempre fez */
function pacBeg(){const out=[];
 document.querySelectorAll(".rec .stp,.tabs button").forEach(el=>{
  if(!pacLivre(el))return;const r=el.getBoundingClientRect();
  if(r.width<14||r.top<12||r.bottom>innerHeight-12)return;out.push(el);});
 if(!out.length)return;
 _begEl=out[Math.floor(Math.random()*out.length)];_begEl.classList.add("pac-beg");
 _begRm=setTimeout(pacBegClear,2050);}
/* o cursor fantasma: um caret desenhado num campo VAZIO que ninguém está usando.
   é um span sobre a tela — o foco real do usuário fica onde ele deixou */
function pacCaret(){const out=[];
 document.querySelectorAll("input[type=text],textarea").forEach(el=>{
  if(el.value||!pacLivre(el))return;const r=el.getBoundingClientRect();
  if(r.width<90||r.height<14||r.top<12||r.bottom>innerHeight-12)return;
  out.push({x:r.left+10,y:r.top+Math.min(9,Math.max(3,(r.height-16)/2))});});
 if(!out.length)return;
 const a=out[Math.floor(Math.random()*out.length)],d=document.createElement("span");
 d.className="pac-caret";d.style.cssText=`left:${Math.round(a.x)}px;top:${Math.round(a.y)}px`;
 d.textContent="|";
 document.body.appendChild(d);_carEl=d;
 _carRm=setTimeout(pacCarClear,2100);}
/* o número que hesita: por 150ms ele treme, borra, some e volta. ele NUNCA mostra outro valor:
   nada se desenha por cima dele (nenhum ±1, nenhum número falso), e a hesitação é só uma classe
   de animação no próprio campo. S e .value nunca são tocados */
function pacHesita(){const out=[];
 document.querySelectorAll(".attr input[type=number],.rec .rv input[type=number]").forEach(el=>{
  if(!pacLivre(el))return;
  if(el.value===""||isNaN(parseInt(el.value,10)))return;
  const r=el.getBoundingClientRect();
  if(r.width<26||r.height<14||r.top<12||r.bottom>innerHeight-12)return;
  out.push(el);});
 if(!out.length)return;
 const el=out[Math.floor(Math.random()*out.length)];
 el.classList.add("pac-hes-n");_hesEl=el;
 _hesRm=setTimeout(pacHesClear,150);}
function pacAuto(){pacAutoClear();
 if(!pacOn(4)||pacModal())return;
 const r=Math.random();if(r<.4)pacBeg();else if(r<.72)pacCaret();else pacHesita();}
/* o intervalo é lido a cada rearme, então subir de banda aperta o cerco sem religar nada */
function autoSched(){clearTimeout(_autoT);const b=bandOf(S.ruido||0),base=b>=5?11000:(b>=4?15000:20000);
 _autoT=setTimeout(()=>{pacAuto();autoSched();},base+Math.random()*base);}

/* --- parte 5: o som de NÃO ESTAR SOZINHO. a respiração vive no grafo (audBuild); aqui fica
   o nível por banda e o murmúrio — a resposta baixa demais para se entender --- */
const pacLvl=b=>b>=5?.034:.02;
/* dois ou três pulsos graves com cadência de sílabas: a forma da fala, sem palavra nenhuma */
function pacMurmur(){if(!AUD.ctx||S.ui.mute||!pacOn(4))return;
 const c=AUD.ctx,b=bandOf(S.ruido||0),n=2+Math.floor(Math.random()*2);
 try{const g=c.createGain();g.gain.value=0;
  const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=340;f.Q.value=.8;
  const o=c.createOscillator();o.type="sawtooth";
  o.connect(f);f.connect(g);g.connect(c.destination);
  let t=c.currentTime+.05;const lvl=b>=5?.05:.034;o.start(t-.03);
  for(let i=0;i<n;i++){const d=.12+Math.random()*.1;
   o.frequency.setValueAtTime(78+Math.random()*30,t);
   o.frequency.linearRampToValueAtTime(60+Math.random()*22,t+d); /* a sílaba caindo */
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lvl,t+.05);
   g.gain.setValueAtTime(lvl*.85,t+d-.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.07);
   t+=d+.07+Math.random()*.07;}
  o.stop(t+.25);}catch(e){}}
function pacAudOff(){clearTimeout(AUD.ptimer);AUD.ptimer=null;AUD.pon=false;
 if(!AUD.ctx||!AUD.pgn)return;try{const t=AUD.ctx.currentTime;
  AUD.pgn.gain.cancelScheduledValues(t);AUD.pgn.gain.setTargetAtTime(0,t,.7);}catch(e){}}
function pacAudTick(){if(!AUD.pon)return;const b=bandOf(S.ruido||0);
 pacMurmur();
 AUD.ptimer=setTimeout(pacAudTick,(b>=5?15+Math.random()*12:20+Math.random()*15)*1000);}
function pacAudSync(want,b){
 if(!want||!AUD.gest)return pacAudOff();
 if(!audBuild())return;
 if(AUD.ctx.state==="suspended")AUD.ctx.resume().catch(()=>{});
 try{const t=AUD.ctx.currentTime;AUD.pgn.gain.cancelScheduledValues(t);
  AUD.pgn.gain.setTargetAtTime(pacLvl(b),t,2.2);}catch(e){}  /* na banda 5 ela chega mais perto */
 if(!AUD.pon){AUD.pon=true;AUD.ptimer=setTimeout(pacAudTick,(8+Math.random()*10)*1000);}}
/* a pena: um risco de tinta no papel — dois ou três traços de ruído num passa-banda que DESCE,
   com o peso grave da palma apoiando por baixo. sem transiente seco: não é carimbo batido,
   é alguém assinando devagar do outro lado da mesa */
function pacPena(){if(!AUD.ctx||S.ui.mute||!pacOn(5))return;
 const c=AUD.ctx;
 try{const n=Math.floor(c.sampleRate*.9),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*.5;
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="bandpass";f.Q.value=2.4;
  const g=c.createGain();g.gain.value=0;
  s.connect(f);f.connect(g);g.connect(c.destination);
  let t=c.currentTime+.03;s.start(t);
  const k=2+Math.floor(Math.random()*2);
  for(let i=0;i<k;i++){const d=.09+Math.random()*.07;
   f.frequency.setValueAtTime(2500+Math.random()*900,t);
   f.frequency.exponentialRampToValueAtTime(880+Math.random()*320,t+d);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.021,t+d*.38);
   g.gain.linearRampToValueAtTime(.0001,t+d);
   t+=d+.05+Math.random()*.05;}
  s.stop(t+.1);
  const o=c.createOscillator();o.type="sine";o.frequency.value=66;
  const og=c.createGain();og.gain.value=0;o.connect(og);og.connect(c.destination);
  const t0=c.currentTime+.02;o.start(t0);
  og.gain.setValueAtTime(0,t0);og.gain.linearRampToValueAtTime(.03,t0+.2);
  og.gain.exponentialRampToValueAtTime(.0001,t0+.8);o.stop(t0+.85);}catch(e){}}

/* ================= O PACTO NOVO: o contato, a secretária, a cláusula, a garantia =================
   no lugar da mão e da assinatura (que saíram), o Pacto vira alguém do outro lado da linha:
   - Ruído 1 a 7: a janelinha do "contato" na mesa, embaixo à esquerda (um bate-papo de 2002,
     inventado), que às vezes está digitando e para; e a secretária eletrônica na mesa, com a luz
     vermelha piscando e os recados subindo com o Ruído, e um telefone que toca baixinho e para
     quando você mexe o mouse;
   - Ruído 8 a 16: a cláusula que muda. com o cursor longe, um rótulo ganha um complemento e
     volta quando o cursor chega perto. nunca num número;
   - Ruído 17 a 20: "EM GARANTIA" no carimbo de uma Âncora Firme (a que pesa mais, de
     preferência), a secretária que atende sozinha, e o sequestro também no campo da janelinha.
   nada aqui muda o estado da ficha: nem número, nem Dívida, nem trato. o bate-papo não guarda o
   que foi digitado. tudo para com Menos movimento; o som de cada coisa para com o Som desligado.
   os nomes da história estão abertos aqui no código, só para o bate-papo (decisão de 29/11): na
   tela, nenhuma resposta diz um desses nomes nem explica nada. */
const PCT={el:null,sec:null,tab:null,msgs:[],dig:false,digT:null,fechadaAte:0,voltaT:null,mudoAte:0,mudoT:null,
 primeiraVolta:false,minim:false,clausAte:0,ult:{},mx:-1e4,my:-1e4,mt:-1e9,larga:true,aberta:false,idleT:null,idleDig:false,
 claus:null,clausT:0,gar:null,garT:0,ringT:null,ring:null,atT:null,tick:0,seq:false,ocupado:false,lastIn:0};
addEventListener("mousemove",e=>{PCT.mx=e.clientX;PCT.my=e.clientY;PCT.mt=performance.now();
 if(PCT.ring)pacRingPara();},{passive:true});
addEventListener("keydown",()=>{PCT.mt=performance.now();},{passive:true,capture:true});
const pacNorm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()
 .replace(/th/g,"t").replace(/y/g,"i").replace(/[^a-z0-9]+/g," ").trim();
const pacTem=(tx,k)=>(" "+tx+" ").indexOf(" "+pacNorm(k)+" ")>=0;
const PAC_PARA=new Set(["que","com","dos","das","uma","umas","uns","para","pelo","pela","nao","sem","mais","ela","ele","seu","sua","meu","minha","isso","isto","aqui","quando","como","onde","foi","era","tem","pai"].map(pacNorm));
/* ---------- as respostas (copiadas do briefing, em minúsculas) ----------
   r: {b: baixa (Ruído 1 a 7), m: média (8 a 16), a: alta (17 a 20)}. uma resposta é um texto, ou
   um objeto: {pausa} espera antes, {silencio} espera sem digitar, {nada} não responde,
   {digita} digita e para sem mandar nada, {fecha} fecha a janelinha depois */
const T3=x=>({b:x,m:x,a:x});
const PAC_HIST=[
 {k:["escultor","o escultor"],acao:"escultor"},
 {k:["synthekos","sintekos","sinthekos"],r:{b:[{pausa:9000,tx:"não fala o nome do dono da casa."}],m:["eu só trabalho aqui."],a:["ele já sabe que você sabe."]}},
 {k:["kenoma","quenoma"],r:T3(["dessa conta ninguém fala.",{silencio:16000,tx:"esquece."}])},
 {k:["amalgama","antifona","argos","perpetua"],r:T3(["não é comigo.","outra firma.","concorrência."])},
 {k:["alytros","alitros","aliatros"],r:{b:["esse também achou que era o escolhido."],m:["ele não paga mais. mas ainda cobra."],a:["você tem o mesmo sorriso que ele tinha."]}},
 {k:["loki"],r:T3(["esse ri das nossas contas.","não empresta nada pra ele."])},
 {k:["vressalha","vresalha"],r:T3(["ela vende mais barato. e cobra mais caro."])},
 {k:["theoros","mnemos","thanatos","thanatos-nul"],r:T3(["não trabalho com eles.","esses não fazem trato."])},
 {k:["forja","acordo","acordo do começo","sem-nome","sem nome"],acao:"forja"},
 {k:["corretor","o corretor"],r:T3(["meu colega. ele manda lembranças."])},
 {k:["apeiron","argivo"],r:T3(["isso é conversa de bar.","não acredita em tudo que te contam."])}];
const PAC_COMUM=[
 {k:["oi","olá","boa noite","alô","e aí"],r:{b:["boa noite, {nome}.","oi. tudo bem por aí?","achei que você não ia aparecer."],m:["eu estava esperando.","boa noite. de novo."],a:["você sempre volta.","oi, {nome}. senta."]}},
 {k:["quem é você","quem é","quem fala","seu nome"],r:{b:["alguém que pode ajudar.","um amigo. por enquanto."],m:["você sabe quem eu sou.","o nome não importa. o que importa é o que eu faço."],a:["o mesmo de sempre.","o que você assinou."]}},
 {k:["o que você quer","quer o quê","por quê"],r:{b:["que você fique bem. o resto a gente vê depois.","nada que você não possa dar."],m:["o que você me deve. mas sem pressa.","o que todo mundo quer: um trato justo."],a:["a mesma coisa que você.","você já sabe."]}},
 {k:["ajuda","preciso","me ajuda","socorro","por favor"],r:{b:["é só pedir direito.","claro. o que você precisa?"],m:["de novo?","eu ajudo. sempre ajudo."],a:["eu sei. eu ouvi antes de você escrever."]}},
 {k:["não","nunca","vai embora","sai","me deixa","chega"],r:{b:["claro. eu fico por aqui, caso mude de ideia.","sem problema."],m:["você disse isso da outra vez.","tá bom."],a:["não é você quem decide quando eu vou embora.","…"]}},
 {k:["quanto","preço","custa","custo","cobra"],r:{b:["a gente não fala de preço antes. é falta de educação.","barato. pra você."],m:["depende do que você quer.","o preço é sempre justo. você vai ver."],a:["você já está pagando.",{anc:"pesa",tx:"pergunta pra {âncora}."}]}},
 {k:["aceito","sim","fechado","combinado","topo"],acao:"aceito"},
 {k:["obrigado","obrigada","valeu","brigado"],r:{b:["imagina.","o prazer é meu."],m:["não precisa agradecer. precisa pagar."],a:["não precisa agradecer. precisa pagar."]}},
 {k:["desculpa","perdão","foi mal"],r:T3(["não tem o que perdoar. tem o que acertar.","anotado."])},
 {k:["deus","jesus","reza","orixá","terreiro","santo","oração"],r:T3(["lá eles não me atendem.","pode rezar. eu espero.","eles sabem que não é com eles."])},
 {k:["polícia","delegacia","denúncia","brigada"],r:T3(["e vai dizer o quê?","eles também me devem."])},
 {k:["morrer","morte","matar","morto"],r:{b:["ninguém precisa morrer.","calma."],m:["morrer não quita nada.","aí a conta passa adiante."],a:["morrer não quita nada.","aí a conta passa adiante."]}},
 {k:["dinheiro","grana","real","reais","pagar"],r:T3(["dinheiro é o de menos.","eu não cobro em dinheiro."])},
 /* os palavrões comuns */
 {k:["porra","caralho","merda","puta","puto","foda","foder","fodase","foda-se","fdp","pqp","vsf","cacete","bosta","cu","desgraça","arrombado","otário","babaca","buceta"],r:T3(["eu entendo. todo mundo fica nervoso no começo.","anotado."])}];
const PAC_OUTRA=T3(["…","hm.",{digita:1},{nada:1}]);
const PAC_ANC={r:{b:["{âncora} vai bem?","manda um abraço pra {âncora}."],m:["faz tempo que você não vê {âncora}, né?","{âncora} perguntou de você."],a:["{âncora} está em boas mãos.","não se preocupa com {âncora}. eu cuido."]}};
const PAC_DES={r:{b:["{desejo}… bonito isso."],m:["isso podia durar mais, sabia?"],a:["isso podia durar para sempre. é só pedir."]}};
const PAC_NOME={r:T3(["eu sei quem você é.","presente."])};
const pacFaixa=()=>{const r=S.ruido||0;return r>=17?"a":r>=8?"m":"b";};
/* a busca: história, depois ficha, depois comuns; nada bateu, "qualquer outra coisa" */
function pacAcha(tx){const n=pacNorm(tx);
 for(const H of PAC_HIST)if(H.k.some(k=>pacTem(n,k)))return {id:"h:"+H.k[0],e:H,palavra:H.k.find(k=>pacTem(n,k))};
 for(const a of S.ancoras){const nm=pacNorm(a.nome);if(!nm)continue;
  const ws=nm.split(" ").filter(w=>w.length>=3&&!PAC_PARA.has(w));
  if(pacTem(n,nm)||ws.some(w=>pacTem(n,w)))return {id:"f:anc",e:PAC_ANC,anc:a.nome};}
 const ds=pacNorm(S.desejo).split(" ").filter(w=>w.length>=4&&!PAC_PARA.has(w));
 if(ds.some(w=>pacTem(n,w)))return {id:"f:des",e:PAC_DES};
 const nm=pacNorm(S.nome).split(" ").filter(w=>w.length>=3);
 if(nm.some(w=>pacTem(n,w)))return {id:"f:nome",e:PAC_NOME};
 for(const C of PAC_COMUM)if(C.k.some(k=>pacTem(n,k)))return {id:"c:"+C.k[0],e:C};
 return {id:"outra",e:{r:PAC_OUTRA}};}
/* o sorteio: entre as respostas da mesma faixa, nunca a mesma da vez anterior */
function pacSorteia(id,lst){if(!lst||!lst.length)return null;
 const u=PCT.ult[id];let i=Math.floor(Math.random()*lst.length);
 if(lst.length>1&&i===u)i=(i+1+Math.floor(Math.random()*(lst.length-1)))%lst.length;
 PCT.ult[id]=i;return lst[i];}
const pacPesa=()=>{const a=S.ancoras.find(x=>x.pesa&&x.nome)||S.ancoras.find(x=>x.nome);return a?a.nome:"";};
function pacMarcas(tx,anc){return tx.replace(/\{nome\}/g,pacNome()||"você").replace(/\{âncora\}/g,anc||pacPesa()).replace(/\{desejo\}/g,(S.desejo||"").trim());}

/* ---------- a janelinha ---------- */
function pacChatEl(){if(PCT.el&&PCT.el.isConnected)return PCT.el;
 const d=document.createElement("div");d.id="pac-chat";d.className="pac-chat";d.setAttribute("role","dialog");d.setAttribute("aria-label","contato");
 d.innerHTML=`<div class="pc-bar"><span>◆ contato</span><button type="button" class="pc-x" aria-label="fechar a janelinha">_</button></div>
 <div class="pc-msgs" aria-live="polite"></div><div class="pc-dig" hidden>o contato está digitando…</div>
 <form class="pc-f"><input type="text" id="pac-in" autocomplete="off" spellcheck="false" aria-label="mensagem para o contato"></form>`;
 document.body.appendChild(d);PCT.el=d;
 d.querySelector(".pc-f").addEventListener("submit",e=>{e.preventDefault();const i=$("pac-in");const v=i.value;i.value="";if(v.trim())pacEnvia(v);});
 d.querySelector(".pc-x").addEventListener("click",()=>{if(PCT.larga)PCT.minim=!PCT.minim;else PCT.aberta=false;pacLayout();});
 const t=document.createElement("button");t.type="button";t.id="pac-tab";t.className="pac-tab";t.setAttribute("aria-label","abrir a janelinha do contato");t.textContent="◆";
 t.addEventListener("click",()=>{PCT.aberta=true;pacLayout();const i=$("pac-in");if(i)i.focus();});
 document.body.appendChild(t);PCT.tab=t;
 const s=document.createElement("div");s.id="pac-sec";s.className="pac-sec";s.setAttribute("aria-hidden","true");
 s.innerHTML='<span class="led"></span><span class="rot">RECADOS</span><span class="num"></span><span class="fita"></span>';
 document.body.appendChild(s);PCT.sec=s;
 return d;}
function pacMsgs(){const box=PCT.el&&PCT.el.querySelector(".pc-msgs");if(!box)return;
 box.innerHTML=PCT.msgs.slice(-6).map(m=>`<p class="${m.eu?"eu":""}">${esc(m.tx)}</p>`).join("");box.scrollTop=1e5;}
function pacDiz(tx){PCT.msgs.push({tx,eu:false});if(PCT.msgs.length>12)PCT.msgs.shift();pacMsgs();pacPlim();}
function pacDigita(on){PCT.dig=on;const d=PCT.el&&PCT.el.querySelector(".pc-dig");if(d)d.hidden=!on;}
/* onde ela cabe: na mesa. se a mesa é estreita (tela pequena), vira uma lingueta na borda, que
   abre a janelinha com um toque; e a secretária só aparece se couber inteira na mesa */
function pacLayout(){const el=PCT.el;if(!el)return;
 const pap=$("papel"),mesa=pap?Math.round(pap.getBoundingClientRect().left):0;
 const vivo=pacOn(1)&&performance.now()>=PCT.fechadaAte;
 PCT.larga=mesa-20>=118;
 const w=Math.min(220,mesa-20);
 if(PCT.larga){el.style.width=w+"px";el.style.left="10px";el.classList.remove("solta");}
 else{el.style.width="";el.style.left="";el.classList.add("solta");}
 el.hidden=!vivo||(!PCT.larga&&!PCT.aberta);el.classList.toggle("min",PCT.larga&&!!PCT.minim);
 PCT.tab.hidden=!vivo||PCT.larga||PCT.aberta;
 const sw=Math.min(124,mesa-22),sec=PCT.sec;
 sec.hidden=!pacBase(1)||sw<100;sec.style.width=sw+"px";
 sec.classList.toggle("apagada",performance.now()<PCT.mudoAte);
 const n=sec.querySelector(".num");if(n)n.textContent=String(Math.ceil((S.ruido||0)/2));}
/* o que você manda: aparece, e a resposta vem depois de "digitando…" */
function pacEnvia(v){const agora=performance.now();PCT.lastIn=agora;
 PCT.msgs.push({tx:v,eu:true});if(PCT.msgs.length>12)PCT.msgs.shift();pacMsgs();
 const seq=PCT.seq;PCT.seq=false;
 if(PCT.primeiraVolta){PCT.primeiraVolta=false;return pacResponde({tx:"não faz mais isso."});}
 const A=pacAcha(v),f=pacFaixa();
 if(A.e.acao==="escultor")return pacEscultor();
 if(A.e.acao==="aceito")return pacResponde({tx:seq?"ótimo.":"anotado.",fecha:1});
 if(A.e.acao==="forja"){
  const tx=(A.palavra&&pacNorm(A.palavra)==="acordo"&&Math.random()<.35)?"esse ninguém assinou. todo mundo paga.":"você anda lendo coisa que não devia.";
  return pacResponde({silencio:40000+Math.random()*30000,tx});}
 let r=pacSorteia(A.id+"|"+f,A.e.r[f]);
 if(r&&typeof r==="object"&&r.anc==="pesa"&&!pacPesa())r=A.e.r[f].find(x=>typeof x==="string");
 if(r==null)return;
 pacResponde(typeof r==="string"?{tx:r}:r,A.anc);}
function pacResponde(o,anc){clearTimeout(PCT.digT);PCT.ocupado=true;
 if(o.nada){PCT.ocupado=false;return;}
 const tx=o.tx?pacMarcas(o.tx,anc):"";
 const espera=o.silencio||o.pausa||(400+Math.random()*700);
 const dur=o.digita?2200+Math.random()*1800:1500+Math.min(2500,tx.length*45)+Math.random()*900;
 /* às vezes ele digita, para, e só depois volta a digitar */
 const hesita=!o.digita&&!o.silencio&&Math.random()<.12;
 PCT.digT=setTimeout(()=>{if(!pacVivo())return pacFim();
  pacDigita(true);
  PCT.digT=setTimeout(()=>{
   if(hesita){pacDigita(false);PCT.digT=setTimeout(()=>{pacDigita(true);PCT.digT=setTimeout(fim,900+Math.random()*900);},1100+Math.random()*900);}
   else fim();},hesita?900+Math.random()*700:dur);},espera);
 function fim(){pacDigita(false);if(!pacVivo())return pacFim();
  if(tx)pacDiz(tx);pacFim();
  if(o.fecha)pacFecha(5*60000+Math.random()*10*60000);}}
function pacFim(){PCT.ocupado=false;}
const pacVivo=()=>pacOn(1)&&performance.now()>=PCT.fechadaAte;
/* "aceito": a janelinha fecha e volta sozinha, entre 5 e 15 minutos depois */
function pacFecha(ms){PCT.fechadaAte=performance.now()+ms;PCT.aberta=false;pacDigita(false);pacLayout();
 clearTimeout(PCT.voltaT);PCT.voltaT=setTimeout(()=>{PCT.fechadaAte=0;PCT.msgs=[];pacMsgs();pacLayout();},ms);}
/* o Escultor: ele digita e apaga três vezes, a janelinha fecha, a luz da secretária apaga, e todo
   o clima do Pacto fica em silêncio por um minuto. na volta, a primeira mensagem recebe a resposta */
function pacEscultor(){clearTimeout(PCT.digT);let k=0;
 const passo=()=>{if(k>=6){pacDigita(false);pacMudo(60000);PCT.primeiraVolta=true;return;}
  pacDigita(k%2===0);k++;PCT.digT=setTimeout(passo,k%2?1300+Math.random()*500:700);};
 PCT.digT=setTimeout(passo,900);}
function pacMudo(ms){PCT.mudoAte=performance.now()+ms;PCT.aberta=false;
 document.body.classList.add("pac-mudo");pacRingPara();pacClausVolta();pacGarVolta();pacSync();whisperLoop();
 clearTimeout(PCT.mudoT);PCT.mudoT=setTimeout(()=>{PCT.mudoAte=0;document.body.classList.remove("pac-mudo");pacSync();whisperLoop();},ms);}
/* de vez em quando ele está digitando e para; quando você para de mexer na ficha, volta a digitar */
function pacOcioso(t){if(!pacVivo()||PCT.ocupado)return;
 const parado=t-PCT.mt>12000;
 if(parado&&!PCT.idleDig){PCT.idleDig=true;pacDigita(true);return;}
 if(!parado&&PCT.idleDig){PCT.idleDig=false;pacDigita(false);}
 if(!parado&&!PCT.dig&&t>PCT.idleT){PCT.idleT=t+25000+Math.random()*35000;pacDigita(true);
  clearTimeout(PCT.digT);PCT.digT=setTimeout(()=>{if(!PCT.ocupado)pacDigita(false);},2000+Math.random()*3000);}}

/* ---------- o som: o plim, o telefone, a secretária atendendo ---------- */
const pacSom=()=>AUD.ctx&&AUD.gest&&!S.ui.mute&&!document.hidden;
function pacPlim(){if(!pacSom())return;const c=AUD.ctx;
 try{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=1320;o.connect(g);g.connect(c.destination);
  const t=c.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.35);
  o.frequency.setValueAtTime(1320,t);o.frequency.setValueAtTime(1760,t+.09);o.start(t);o.stop(t+.4);}catch(e){}}
/* o telefone: o toque duplo de 2002, baixinho; para assim que o mouse se mexe */
function pacRing(){if(!pacOn(1)||!pacSom()||performance.now()<PCT.mudoAte)return;const c=AUD.ctx;
 try{const g=c.createGain();g.gain.value=0;g.connect(c.destination);const os=[440,480].map(f=>{const o=c.createOscillator();o.frequency.value=f;o.connect(g);return o;});
  const t=c.currentTime;for(let i=0;i<3;i++){const t0=t+i*3;
   for(let k=0;k<2;k++){const a=t0+k*.5;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.016,a+.03);g.gain.setValueAtTime(.016,a+.38);g.gain.linearRampToValueAtTime(0,a+.42);}}
  os.forEach(o=>{o.start(t);o.stop(t+9);});PCT.ring={g,os};PCT.sec&&PCT.sec.classList.add("tocando");
  PCT.ringT=setTimeout(pacRingPara,9000);}catch(e){}}
function pacRingPara(){clearTimeout(PCT.ringT);PCT.ringT=null;const R=PCT.ring;PCT.ring=null;
 if(PCT.sec)PCT.sec.classList.remove("tocando");
 if(R&&AUD.ctx)try{const t=AUD.ctx.currentTime;R.g.gain.cancelScheduledValues(t);R.g.gain.setValueAtTime(0,t);R.os.forEach(o=>o.stop(t+.05));}catch(e){}}
/* a secretária atende sozinha: um chiado e uma respiração, e a frase aparece na janelinha */
function pacAtende(){if(!pacOn(5)||performance.now()<PCT.mudoAte)return;
 if(PCT.sec){PCT.sec.classList.add("atendendo");setTimeout(()=>PCT.sec&&PCT.sec.classList.remove("atendendo"),4200);}
 if(pacSom()){const c=AUD.ctx;
  try{const n=Math.floor(c.sampleRate*4),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
   for(let i=0;i<n;i++)ch[i]=Math.random()*2-1;
   const s=c.createBufferSource();s.buffer=bf;const f=c.createBiquadFilter();f.type="bandpass";f.frequency.value=1800;f.Q.value=.7;
   const g=c.createGain();s.connect(f);f.connect(g);g.connect(c.destination);const t=c.currentTime;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.15);g.gain.setValueAtTime(.012,t+.9);g.gain.linearRampToValueAtTime(.004,t+1.2);
   /* a respiração: o mesmo ruído, abafado, entrando e saindo devagar */
   const s2=c.createBufferSource();s2.buffer=bf;const f2=c.createBiquadFilter();f2.type="lowpass";f2.frequency.value=520;const g2=c.createGain();g2.gain.value=0;
   s2.connect(f2);f2.connect(g2);g2.connect(c.destination);
   for(let k=0;k<2;k++){const a=t+1.2+k*1.35;g2.gain.setValueAtTime(0,a);g2.gain.linearRampToValueAtTime(.05,a+.6);g2.gain.linearRampToValueAtTime(0,a+1.25);}
   s.start(t);s.stop(t+4);s2.start(t);s2.stop(t+4);}catch(e){}}
 setTimeout(()=>{if(pacVivo())pacDiz("então temos um trato.");},3800);}

/* ---------- a cláusula que muda e o EM GARANTIA: só com o cursor longe; voltam quando ele chega ---------- */
const PAC_CLAUS={"Vida":"(emprestada)","Lucidez":"(a pagar)","Desejo":"(em negociação)","Fôlego":"(cedido)"};
const pacLonge=(el,d)=>{const r=el.getBoundingClientRect();const dx=Math.max(r.left-PCT.mx,0,PCT.mx-r.right),dy=Math.max(r.top-PCT.my,0,PCT.my-r.bottom);return dx*dx+dy*dy>d*d;};
const pacNaTela=el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.width>0;};
function pacClausVolta(){const c=PCT.claus;PCT.claus=null;if(c&&c.isConnected)c.remove();}
function pacClaus(t){if(PCT.claus){const lb=PCT.claus.parentNode;
  if(!lb||!PCT.claus.isConnected||!pacLonge(lb,220)||t>PCT.clausAte)pacClausVolta();return;}
 if(!pacOn(3)||t<PCT.clausT)return;PCT.clausT=t+15000+Math.random()*20000;
 const ls=[...document.querySelectorAll("#mainview label,#sessview label")].filter(l=>PAC_CLAUS[l.textContent.trim()]&&pacNaTela(l)&&pacLonge(l,300));
 if(!ls.length)return;const l=ls[Math.floor(Math.random()*ls.length)];
 const s=document.createElement("span");s.className="clausula";s.textContent=" "+PAC_CLAUS[l.textContent.trim()];
 l.appendChild(s);PCT.claus=s;PCT.clausAte=t+6000+Math.random()*4000;}
function pacGarVolta(){const g=PCT.gar;PCT.gar=null;if(g&&g.el.isConnected){g.el.textContent=g.tx;g.el.classList.remove("garantia");}}
function pacGar(t){if(PCT.gar){const g=PCT.gar;
  if(!g.el.isConnected||!pacLonge(g.el,220)||t>g.ate)pacGarVolta();return;}
 if(!pacOn(5)||t<PCT.garT)return;PCT.garT=t+20000+Math.random()*20000;
 const cs=[...document.querySelectorAll(".anc")].filter(a=>{const e=a.querySelector(".est");return e&&e.textContent.trim()==="Firme"&&pacNaTela(e)&&pacLonge(e,300);});
 if(!cs.length)return;const a=cs.find(x=>x.querySelector(".peso.on"))||cs[Math.floor(Math.random()*cs.length)];
 const e=a.querySelector(".est");PCT.gar={el:e,tx:e.textContent,ate:t+8000+Math.random()*4000};
 e.textContent="EM GARANTIA";e.classList.add("garantia");}
/* o passo: no fxTick, a cada ~150ms (nunca mais que isso) */
function pacTick(t){
 if(PACH.el&&!PACH.el.isConnected)pacHijEnd();  /* o campo saiu do DOM: solta a tecla na hora */
 if(t-PCT.tick<150)return;PCT.tick=t;
 if(!pacOn(1)){if(PCT.claus)pacClausVolta();if(PCT.gar)pacGarVolta();return;}
 pacOcioso(t);pacClaus(t);pacGar(t);}
/* os agendamentos lentos: o telefone (todas as faixas) e a secretária que atende (faixa 5) */
let _pacRingSch=null,_pacAtSch=null;
function pacSlowSync(on,b){
 if(on&&!_pacRingSch)_pacRingSch=setTimeout(function f(){_pacRingSch=setTimeout(f,45000+Math.random()*65000);pacRing();},30000+Math.random()*40000);
 if(!on){clearTimeout(_pacRingSch);_pacRingSch=null;pacRingPara();}
 const at=on&&b>=5;
 if(at&&!_pacAtSch)_pacAtSch=setTimeout(function g(){_pacAtSch=setTimeout(g,60000+Math.random()*60000);pacAtende();},40000+Math.random()*30000);
 if(!at){clearTimeout(_pacAtSch);_pacAtSch=null;}}

/* ================= O SEQUESTRO DO CONSENTIMENTO — só no topo =================
   a Lei do Consentimento: ele PREFERE que você aceite. bandas 1-4 são oferta e só oferta —
   sussurro, sugestão sobreposta, botão que pede, o contato que digita. na banda 5, e só nela, ele
   força: uma vez a cada 60-90s, por 3-5s (ou 8-12 teclas, o que vier primeiro), as suas letras
   saem como "eu aceito". e forçar MANCHA — o que ficou escrito fica. nada aqui reverte,
   corrige nem pede desculpa: apagar é trabalho seu. esse é o preço.

   O QUE ELE PODE TOCAR (pacHijOK): um único campo de TEXTO LIVRE dentro de um .panel que já
   estava em foco recebendo as SUAS teclas. contador de jogo é impossível por construção —
   Vida/Fôlego/Sintonia/Lucidez, os máximos, os medidores de maestria, PP e atributos são todos
   input[type=number], e aqui só passa TEXTAREA ou input[type=text]. fora disso ainda caem: o
   que está em modal, a busca de talentos, a lista de dívidas (o dock CONTA dívidas) e os campos
   que comitam em Enter/botão. na dúvida sobre um campo, ele fica de fora.
   A ESCRITA é o caminho normal de qualquer tecla sua: .value do campo focado + um evento input
   (que é o que o oninput da ficha ouve para salvar). nunca S direto, nunca eval, nunca
   innerHTML, nunca um segundo campo.
   E FORA DA JANELA ATIVA nenhuma tecla é interceptada: preventDefault só existe dentro do
   if(PACH.el), e o listener só está no documento na banda 5. */
const PAC_FRAS="eu aceito ";                        /* o espaço faz a frase reiniciar legível */
const PAC_NOHIJ={snIn:1,slotName:1,pieceName:1};    /* comitam em Enter/botão: fora */
let PACH={bound:false,last:-1e9,cd:70000,el:null,i:0,max:0,end:0,t:null,hand:null,pan:null};
function pacHijOK(el){
 if(!el||!el.isConnected||el.disabled||el.readOnly)return false;
 const tg=el.tagName;
 if(tg!=="TEXTAREA"&&!(tg==="INPUT"&&el.type==="text"))return false;
 if(el.inputMode&&/num|dec|tel/i.test(el.inputMode))return false;
 if(el.id&&PAC_NOHIJ[el.id])return false;
 if(el.closest("#modal,.tbar,#divlist"))return false;
 if(!el.closest(".wrap .panel")&&el.id!=="pac-in")return false;   /* a janelinha do contato também */
 const r=el.getBoundingClientRect();
 return r.width>60&&r.height>12&&r.bottom>20&&r.top<innerHeight-20;}
/* escreve UMA letra, no lugar da que você digitou, no campo que já estava focado */
function pacHijEscreve(){const el=PACH.el;
 if(!el||!el.isConnected)return void pacHijEnd();
 const ch=PAC_FRAS[PACH.i%PAC_FRAS.length];PACH.i++;
 const v=el.value||"";
 let s=el.selectionStart,e=el.selectionEnd;
 if(typeof s!=="number"||s<0||s>v.length)s=v.length;
 if(typeof e!=="number"||e<s||e>v.length)e=s;
 el.value=v.slice(0,s)+ch+v.slice(e);
 try{el.selectionStart=el.selectionEnd=s+1;}catch(_){}
 try{el.dispatchEvent(new Event("input",{bubbles:true}));}catch(_){}}
function pacHijStart(el){const now=performance.now();
 PACH.el=el;PACH.i=0;PACH.max=8+Math.floor(Math.random()*5);
 PACH.end=now+3000+Math.random()*2000;
 PACH.last=now;PACH.cd=60000+Math.random()*30000;   /* a carência do próximo já é sorteada aqui */
 PACH.pan=el.closest(".wrap .panel");
 clearTimeout(PACH.t);PACH.t=setTimeout(()=>pacHijEnd(),PACH.end-now+40);
 if(el.id==="pac-in")PCT.seq=true;   /* o "eu aceito" que sair daqui recebe "ótimo." */
 pacPena();}
function pacHijTenta(el){
 if(!pacOn(5)||pacModal())return;
 const now=performance.now();
 if(now-PACH.last<PACH.cd)return;      /* nunca dois seguidos: 60-90s de silêncio entre eles */
 if(!pacHijOK(el))return;
 if(Math.random()>=.3)return;          /* nem toda tecla elegível: ele escolhe o momento */
 pacHijStart(el);}
/* o fim da janela: o controle volta na hora, e o que ficou escrito fica (forçar sempre mancha:
   apagar é trabalho seu) */
function pacHijEnd(duro){clearTimeout(PACH.t);PACH.t=null;
 PACH.el=null;PACH.pan=null;PACH.hand=null;PACH.i=0;PACH.max=0;PACH.end=0;}
/* a única tecla que ele pega é a IMPRESSA (key de 1 caractere, sem ctrl/alt/meta). Backspace,
   Tab, Enter, setas, atalhos e IME passam intactos: dá para corrigir e sair a qualquer momento */
function pacHijKey(e){
 if(PACH.el){
  if(e.target!==PACH.el)return void pacHijEnd();       /* mudou de campo: acabou, sem prender nada */
  if(e.ctrlKey||e.metaKey||e.altKey||!e.key||e.key.length!==1)return;
  if(performance.now()>=PACH.end||PACH.i>=PACH.max)return void pacHijEnd();
  e.preventDefault();
  pacHijEscreve();
  if(PACH.i>=PACH.max)pacHijEnd();
  return;}
 if(e.ctrlKey||e.metaKey||e.altKey||!e.key||e.key.length!==1)return;
 pacHijTenta(e.target);}
function pacHijOut(e){if(PACH.el&&e.target===PACH.el)pacHijEnd();}
function pacHijDown(e){if(PACH.el&&e.target!==PACH.el)pacHijEnd();}
function pacHijBind(on){if(on===PACH.bound)return;PACH.bound=on;
 const m=on?"addEventListener":"removeEventListener";
 /* o único listener não-passivo do arquivo: é o que permite o preventDefault da janela ativa */
 document[m]("keydown",pacHijKey,true);
 document[m]("focusout",pacHijOut,{capture:true,passive:true});
 document[m]("pointerdown",pacHijDown,{capture:true,passive:true});
 /* chegar no topo não é o mesmo que agir: ele espera meia dúzia de dezenas de segundos antes
    da primeira vez (o Math.max preserva a carência de um sequestro recente) */
 if(on)PACH.last=Math.max(PACH.last,performance.now()-PACH.cd+22000+Math.random()*12000);
 else pacHijEnd(true);}

/* sair do Pacto (ou calmar, ou reduzir movimento) desliga listeners, timers, som e TODOS os
   overlays: nenhum caret preso na tela, nenhum número congelado por cima de um campo, nenhuma
   mão no canvas e nenhuma tecla interceptada */
function pacSync(){const b=bandOf(S.ruido||0),on=pacOn(1),base=pacBase(1);
 pacBind(on&&b>=2&&!S.ui.mute);
 if(!(on&&b>=2)||S.ui.mute){clearTimeout(PACR.t);PACR.t=null;}
 pacTypeBind(on&&b>=3);
 if(on&&b>=4){if(!_autoT)autoSched();}else{clearTimeout(_autoT);_autoT=null;pacAutoClear();}
 pacHijBind(on&&b>=5);   /* fora do topo o listener não está nem no documento */
 pacAudSync(on&&b>=4&&!S.ui.mute,b);
 /* o contato e a secretária: na mesa, enquanto o Pacto estiver aqui */
 if(base){pacChatEl();if(!PCT.idleT)PCT.idleT=performance.now()+20000;}
 else{clearTimeout(PCT.digT);pacDigita(false);PCT.ocupado=false;PCT.idleDig=false;pacClausVolta();pacGarVolta();}
 if(!on){pacClausVolta();pacGarVolta();}
 if(PCT.el)pacLayout();
 pacSlowSync(on,b);}
addEventListener("resize",()=>{if(PCT.el)pacLayout();},{passive:true});

/* ============ NOJO / BODY-HORROR — Risco Germe ============
   o coração daqui é O JARDIM (VIN, mais abaixo): vinhas de geometria viva que crescem das
   bordas para dentro em canvas próprio, com folhas, flores que abrem e coisas que espreitam
   entre a folhagem. o musgo, a membrana e a respiração mole continuam em CSS puro — são o
   que dá textura aos painéis, por onde as vinhas passam por trás.
   e o que é REATIVO fica aqui: a cicatriz de quando você arranca texto, o broto que nasce
   dela, o surto de crescimento do ócio, o recuo diante do cursor e o som úmido.
   mesma regra de sempre: overlay pointer-events:none e classe efêmera. nada toca S nem campo. */
/* o gate do Risco é a regra 4 da base, sem cópia local: VIN é o ClimateEffect do Germe */
const gerOn=min=>VIN.active(min);
const gerModal=()=>$("modal").classList.contains("on");

/* --- a cicatriz: você arrancou, e a aresta de baixo do campo abre e fecha por cima disso.
   fica na borda inferior de propósito: o campo em edição nunca é encoberto --- */
let _scEl=null,_scRm=null;
function gerScarClear(){clearTimeout(_scRm);_scRm=null;
 if(_scEl&&_scEl.parentNode)_scEl.parentNode.removeChild(_scEl);_scEl=null;}
function gerScar(d){gerScarClear();
 if(!gerOn(3)||gerModal())return;
 const t=d&&d.el;if(!t||!t.isConnected)return;
 const r=t.getBoundingClientRect();
 if(r.width<60||r.height<12||r.bottom<20||r.top>innerHeight-20)return;
 const h=7,el=document.createElement("div");el.className="ger-scar";
 el.style.cssText=`left:${Math.round(r.left+3)}px;top:${Math.round(r.bottom-h-3)}px;`+
  `width:${Math.round(r.width-6)}px;height:${h}px`;
 document.body.appendChild(el);_scEl=el;
 _scRm=setTimeout(gerScarClear,1300);}

/* ================= O JARDIM: vinhas procedurais no #fx-vines =================
   geometria viva, não CSS nem imagem. cada vinha é uma curva que AVANÇA ponto a ponto de
   uma borda da tela para dentro, virando sozinha por ruído senoidal, ramificando, soltando
   folha e abrindo flor na ponta madura.

   o que faz isto rodar liso é o CICLO DE VIDA. uma vinha nasce CRESCENDO (recalcula a ponta,
   refaz o Path2D); ao chegar no fim vira MADURA e a geometria congela num Path2D cacheado —
   dali em diante ela custa um fill(). e o canvas inteiro só é repintado quando VIN.dirty:
   com tudo maduro e o cursor parado, o jardim custa ZERO por frame.

   REGRA SAGRADA: onde você está, nada cresce. a zona proibida (um raio em volta do cursor +
   o retângulo do campo em foco) é desviada pela ponta que cresce e faz murchar a vinha que
   já estava lá. a ficha continua 100% usável — e o canvas é pointer-events:none. */
const VCAP=[0,3,6,11,17,24];            /* vinhas simultâneas (galhos inclusos) por banda */
const VGRW=[0,2,2,3,4,5];               /* quantas podem estar CRESCENDO ao mesmo tempo */
/* teto duro de pontos: é o custo de uma repintura. está ~25% acima do que o jardim cheio
   de cada banda realmente usa — é rede de segurança, não régua: se ele encostasse toda hora,
   as vinhas amadureceriam cortadas no meio em vez de terminarem onde deviam */
const VPTS=[0,500,900,1500,2100,2800];
/* o jardim É um ClimateEffect: canvas, cursor, zona proibida, gate, loop, teardown e áudio
   vêm da base; o que está declarado aqui embaixo (state e ganchos) é só o que é do Germe.
   os campos compartilhados (cv/cx/W/H/on/dirty/mx/my/mt/zr/fz/fzt/lt) moram no mesmo objeto,
   então todo `VIN.x` do jardim continua sendo o mesmo `VIN.x` de antes */
const VIN=new ClimateEffect({id:"ger",cv:"fx-vines",zr:118,pad:26,
 timers:["budT","lkT"],
 state:{vs:[],budT:null,lkT:null,lk:null,boost:0,pts:0,cull:false,spr:-1e9,blm:-1e9},
 /* já entrou com algo no canto: o jardim nunca começa vazio */
 mount(){vinBudSched();vinLurkSched();vinBud();vinBud();},
 tear(){VIN.vs=[];VIN.lk=null;VIN.pts=0;VIN.boost=0;VIN.cull=false;},
 /* a banda caiu: o que passa do teto vai embora, e abaixo de 3 nada espreita */
 band(b){
  while(VIN.vs.length>VCAP[b]){const v=VIN.vs.shift();VIN.pts-=v.pts.length;VIN.dirty=true;}
  if(VIN.pts<0)VIN.pts=0;
  if(b<3&&VIN.lk){VIN.lk=null;VIN.dirty=true;}},
 step:vinStep,draw:vinDraw,
 /* TERRA MOLHADA + VENTO: o grafo é do audBuild, o nível e a cadência são do Germe */
 aud:{gain:"ggn",flag:"gon",timer:"gtimer",fade:.8,tc:2.2,
  lvl:b=>gerLvl(b),tick:()=>gerAudTick(),first:()=>(6+Math.random()*8)*1000}});
/* Perlin de pobre: três senos de frequências incomensuráveis. o bastante para a ponta virar
   de um jeito que não parece nem reta nem sorteada — parece que ela está PROCURANDO */
const vnz=(s,i)=>Math.sin(s+i*.131)*.54+Math.sin(s*1.73+i*.049)*.33+Math.sin(s*2.91+i*.283)*.13;

/* --- a zona proibida: regra 3 da base --- */
function vinForb(x,y){return VIN.forb(x,y);}

/* --- nascer --- */
function vinPush(o){const b=bandOf(S.ruido||0);
 if(VIN.vs.length>=VCAP[b]||VIN.pts>=VPTS[b])return null;
 /* verdes com variação de matiz E de claridade: chapar tudo numa cor só mataria o volume */
 const hue=o.hue!=null?o.hue+(Math.random()-.5)*10:86+Math.random()*30,lig=24+Math.random()*15;
 const v={pts:[{x:o.x,y:o.y,w:o.w}],a0:o.a,w0:o.w,max:o.max,spd:o.spd||18,dep:o.dep||0,
  seed:Math.random()*97,acc:0,ph:0,lv:[],fl:[],rt:0,side:1,hue,
  lstep:4+Math.floor(Math.random()*3),
  stem:`hsl(${hue.toFixed(0)},32%,${(lig*.72).toFixed(1)}%)`,
  leaf:`hsl(${hue.toFixed(0)},${(30+Math.random()*16).toFixed(0)}%,${lig.toFixed(1)}%)`,
  bx0:o.x,bx1:o.x,by0:o.y,by1:o.y,path:null,lpath:null,ck:-1};
 VIN.vs.push(v);VIN.pts++;VIN.dirty=true;return v;}
/* madura: a geometria congela. daqui em diante o Path2D é reaproveitado a cada repintura.
   e o toco que não vingou (a ponta nasceu em cima de você e parou no primeiro passo) é
   separado para varrer — senão ele ocuparia uma vaga do teto para sempre, sem desenhar nada */
function vinMature(v){v.ph=1;const b=bandOf(S.ruido||0);
 if(v.pts.length<3){v.dead=1;VIN.cull=true;return false;}
 if(v.pts.length>8&&Math.random()<.2+b*.07)vinFlor(v,v.pts[v.pts.length-1],1.1+Math.random()*.9);
 return false;}
function vinFlor(v,p,dur){if(v.fl.length>2)return;
 v.fl.push({x:p.x,y:p.y,i:v.pts.length-1,t:0,dur,n:5+(Math.random()<.35?1:0),r:3.6+Math.random()*3.4,
  a0:Math.random()*6.2832,
  pc:`hsl(${(v.hue-14).toFixed(0)},${(26+Math.random()*16).toFixed(0)}%,${(54+Math.random()*14).toFixed(0)}%)`,
  cc:`hsl(${(v.hue-24).toFixed(0)},34%,13%)`});
 VIN.dirty=true;}

/* --- crescer: um passo --- */
function vinGrow(v){const P=v.pts,i=P.length,p=P[i-1],b=bandOf(S.ruido||0);
 if(i>=v.max||VIN.pts>=VPTS[b])return vinMature(v);
 let a=v.a0+vnz(v.seed,i)*.86;
 const st=4+Math.random()*1.8;
 let nx=p.x+Math.cos(a)*st,ny=p.y+Math.sin(a)*st;
 /* bateu na sua zona: vira para longe do cursor. três tentativas e, se ainda for em cima de
    você, amadurece ali mesmo. nunca força passagem — este é o contrato da regra sagrada */
 for(let k=0;k<3&&vinForb(nx,ny);k++){
  const fora=Math.atan2(ny-VIN.my,nx-VIN.mx);
  a=a*.32+fora*.68+(Math.random()-.5)*.3;
  nx=p.x+Math.cos(a)*st;ny=p.y+Math.sin(a)*st;}
 if(vinForb(nx,ny))return vinMature(v);
 if(nx<-40||nx>VIN.W+40||ny<-40||ny>VIN.H+40)return vinMature(v);
 const w=Math.max(.5,v.w0*Math.pow(1-i/v.max,.82));
 P.push({x:nx,y:ny,w});VIN.pts++;
 if(nx<v.bx0)v.bx0=nx;if(nx>v.bx1)v.bx1=nx;
 if(ny<v.by0)v.by0=ny;if(ny>v.by1)v.by1=ny;
 if(i>3&&i%v.lstep===0){v.side=-v.side; /* folha, alternando de lado como planta de verdade */
  v.lv.push({i,x:nx,y:ny,a:a+v.side*(.62+Math.random()*.55),s:3.4+Math.random()*4.6+v.w0});}
 /* galho: raro por passo, e no máximo 3 níveis abaixo do tronco — senão isto explode */
 if(v.dep<3&&i>7&&i<v.max*.82&&Math.random()<.03)
  vinPush({x:nx,y:ny,a:a+(Math.random()<.5?-1:1)*(.5+Math.random()*.5),
   max:Math.max(9,Math.round(v.max*(.34+Math.random()*.3))),w:w*.72,spd:v.spd*1.15,
   dep:v.dep+1,hue:v.hue});
 return true;}

/* --- brotar de uma borda: cantos e laterais, que é de onde uma trepadeira sobe --- */
function vinBud(){const b=bandOf(S.ruido||0),W=VIN.W,H=VIN.H,r=Math.random;
 if(VIN.vs.length>=VCAP[b])return;
 let g=0;for(const v of VIN.vs)if(v.ph===0)g++;
 if(g>=VGRW[b])return;
 let o;const e=r();
 if(e<.33)      o={x:-8,    y:H*(.08+r()*.9), a:(r()-.5)*1.15};
 else if(e<.66) o={x:W+8,   y:H*(.08+r()*.9), a:Math.PI+(r()-.5)*1.15};
 else if(e<.92) o={x:W*r(), y:H+8,            a:-Math.PI/2+(r()-.5)*1.2};
 else           o={x:W*r(), y:-8,             a:Math.PI/2+(r()-.5)};
 /* o comprimento é o que faz a invasão: na banda 1 ela morre perto do canto (~130px), na 5
    ela chega ao miolo da tela (~270px de média, e as maiores cruzam metade dela) */
 o.max=Math.round((20+b*15)*(.6+r()*.85));o.w=1.5+b*.3+r()*.5;o.spd=15+r()*11;
 vinPush(o);}
function vinBudSched(){clearTimeout(VIN.budT);VIN.budT=null;
 if(!VIN.on)return;
 const iv=([0,11000,8000,5200,3300,2100][bandOf(S.ruido||0)]||8000)*(.6+Math.random()*.9);
 VIN.budT=setTimeout(()=>{VIN.budT=null;vinBud();vinBudSched();},iv);}

/* --- o recuo: o que está perto do cursor murcha (encolhe da ponta para a base) e rebrota
   quando você para. murcha depressa, volta devagar — reconquistar tem que custar tempo --- */
function vinRecuo(dt){const viva=performance.now()-VIN.mt<3500,R=VIN.zr,R2=R*R;
 for(const v of VIN.vs){let tgt=0;
  if(viva&&v.bx1>VIN.mx-R&&v.bx0<VIN.mx+R&&v.by1>VIN.my-R&&v.by0<VIN.my+R){
   let d2=1e9;const P=v.pts;
   for(let i=P.length-1;i>=0;i-=2){const dx=P[i].x-VIN.mx,dy=P[i].y-VIN.my,q=dx*dx+dy*dy;
    if(q<d2)d2=q;}
   if(d2<R2)tgt=Math.min(1,1.18-Math.sqrt(d2)/R);}
  if(tgt===0&&v.rt===0)continue;
  const k=Math.min(1,(tgt>v.rt?.09:.018)*(dt/16.7));
  let nv=v.rt+(tgt-v.rt)*k;
  if(tgt===0&&nv<.006)nv=0;              /* encosta no zero em vez de rastejar para sempre */
  if(nv===v.rt)continue;
  if(nv!==0&&Math.abs(nv-v.rt)<.0012)continue; /* variação invisível não paga uma repintura */
  v.rt=nv;VIN.dirty=true;}}

/* --- desenho: o caule é um POLÍGONO preenchido, não um traço. é o que permite a espessura
   afinar da base à ponta dentro de UM Path2D — e Path2D cacheado é o barato da vinha madura */
function vinNorm(P,i,n){const a=P[i>0?i-1:0],b=P[i<n-1?i+1:n-1];
 const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;return [-dy/l,dx/l];}
function vinRibbon(v,n){const p=new Path2D(),P=v.pts;
 for(let i=0;i<n;i++){const N=vinNorm(P,i,n),w=P[i].w,x=P[i].x+N[0]*w,y=P[i].y+N[1]*w;
  i?p.lineTo(x,y):p.moveTo(x,y);}
 for(let i=n-1;i>=0;i--){const N=vinNorm(P,i,n),w=P[i].w;
  p.lineTo(P[i].x-N[0]*w,P[i].y-N[1]*w);}
 p.closePath();return p;}
function vinFolhas(v,n){const p=new Path2D();
 for(const L of v.lv){if(L.i>=n)continue;
  const c=Math.cos(L.a),s=Math.sin(L.a),ln=L.s,wd=L.s*.44;
  const mx=L.x+c*ln*.45,my=L.y+s*ln*.45,px=-s*wd,py=c*wd;
  p.moveTo(L.x,L.y);
  p.quadraticCurveTo(mx+px,my+py,L.x+c*ln,L.y+s*ln);
  p.quadraticCurveTo(mx-px,my-py,L.x,L.y);}
 return p;}
function vinPaint(c,v){const n=v.pts.length;
 const use=v.rt>0?Math.floor(n*(1-.62*v.rt)):n;
 /* o cache: enquanto use não muda, os dois Path2D valem. vinha madura com o cursor longe
    nunca muda use — é aí que ela passa a custar dois fill() e mais nada */
 if(v.ck!==use){v.ck=use;
  if(use>=2){v.path=vinRibbon(v,use);v.lpath=vinFolhas(v,use);}else{v.path=v.lpath=null;}}
 if(!v.path)return;
 const al=1-.55*v.rt;
 c.globalAlpha=al;c.fillStyle=v.stem;c.fill(v.path);
 c.globalAlpha=al*.88;c.fillStyle=v.leaf;c.fill(v.lpath);
 c.globalAlpha=1;}
/* a flor abre: as pétalas se AFASTAM do centro por interpolação, e o miolo escuro fica */
function vinFlorDraw(c,v,f){const t=f.t<0?0:(f.t>1?1:f.t);
 const e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,R=f.r*(.18+e*.82);
 c.save();c.translate(f.x,f.y);
 c.globalAlpha=Math.min(1,t*3)*(1-.6*v.rt);
 c.fillStyle=f.pc;
 for(let i=0;i<f.n;i++){c.save();c.rotate(f.a0+i*6.2832/f.n+e*.55);
  c.beginPath();c.ellipse(R*.72,0,R*.8,R*.4,0,0,6.2832);c.fill();c.restore();}
 c.fillStyle=f.cc;c.beginPath();c.arc(0,0,Math.max(.7,R*.3),0,6.2832);c.fill();
 c.restore();c.globalAlpha=1;}

/* --- AS COISAS QUE ESPREITAM: no meio de uma moita fechada, uma forma que NÃO é planta se
   insinua por 1-2s e some. desenhada ANTES das vinhas, então a folhagem passa POR CIMA —
   meio escondida é o que a torna pior do que à mostra. nunca sobre a sua zona. --- */
function vinDenso(){const cand=[];
 for(const v of VIN.vs){if(v.ph!==1)continue;
  for(let i=0;i<v.lv.length;i+=2)cand.push(v.lv[i]);}
 if(cand.length<6)return null;
 let best=null,bn=-1;
 for(let k=0;k<9;k++){const L=cand[Math.floor(Math.random()*cand.length)];
  if(L.x<70||L.x>VIN.W-70||L.y<70||L.y>VIN.H-70||vinForb(L.x,L.y))continue;
  let n=0;for(const o of cand){const dx=o.x-L.x,dy=o.y-L.y;if(dx*dx+dy*dy<11000)n++;}
  if(n>bn){bn=n;best=L;}}
 return bn>=3?best:null;}
function vinLurk(){const b=bandOf(S.ruido||0);
 if(!VIN.on||b<3||VIN.lk)return;
 const L=vinDenso();if(!L)return;
 const olho=Math.random()<(b>=5?.66:.55);
 VIN.lk={k:olho?"o":"v",x:L.x,y:L.y,t:0,dur:1.5+Math.random()*.9,
  r:olho?(22+Math.random()*16+b*2):(52+Math.random()*40),rot:(Math.random()-.5)*.5,
  encara:olho&&b>=5&&Math.random()<.5, /* banda 5: ele para de procurar e ENCARA */
  vx:olho?0:(Math.random()-.5)*.22,vy:olho?0:-.05-Math.random()*.12};
 VIN.dirty=true;}
function vinLurkSched(){clearTimeout(VIN.lkT);VIN.lkT=null;
 if(!VIN.on)return;
 const b=bandOf(S.ruido||0),iv=b>=5?(10+Math.random()*12):(15+Math.random()*25);
 VIN.lkT=setTimeout(()=>{VIN.lkT=null;vinLurk();vinLurkSched();},iv*1000);}
function vinLurkDraw(c,L){const al=Math.sin(Math.PI*Math.min(1,Math.max(0,L.t)));
 if(al<=.01)return;
 if(L.k==="v"){ /* o vulto: silhueta sem forma definida, atrás das vinhas, andando devagar */
  const g=c.createRadialGradient(L.x,L.y,0,L.x,L.y,L.r);
  g.addColorStop(0,`rgba(2,5,2,${(al*.9).toFixed(3)})`);
  g.addColorStop(.42,`rgba(3,8,3,${(al*.62).toFixed(3)})`);
  g.addColorStop(.76,`rgba(5,11,4,${(al*.24).toFixed(3)})`);
  g.addColorStop(1,"rgba(5,11,4,0)");
  c.fillStyle=g;c.beginPath();c.ellipse(L.x,L.y,L.r*.62,L.r,0,0,6.2832);c.fill();
  const hy=L.y-L.r*.78,hr=L.r*.3; /* a cabeça: só o bastante para insinuar alguém ali */
  const g2=c.createRadialGradient(L.x,hy,0,L.x,hy,hr);
  g2.addColorStop(0,`rgba(2,5,2,${(al*.85).toFixed(3)})`);
  g2.addColorStop(.7,`rgba(3,8,3,${(al*.4).toFixed(3)})`);
  g2.addColorStop(1,"rgba(3,8,3,0)");
  c.fillStyle=g2;c.beginPath();c.arc(L.x,hy,hr,0,6.2832);c.fill();
  return;}
 /* o olho: mesma anatomia do olho do Observação (íris em gradiente radial + pupila preta),
    só que ele ABRE entre as folhas — a pálpebra é o recorte, e a altura dela é a abertura */
 const ab=Math.min(1,al*1.5),R=L.r,h=R*.6*ab;
 if(h<.6)return;
 c.save();c.translate(L.x,L.y);c.rotate(L.rot);c.globalAlpha=al;
 c.beginPath();c.ellipse(0,0,R*1.14,h*1.35,0,0,6.2832);c.fillStyle="rgba(5,9,4,.9)";c.fill();
 c.save();c.beginPath();c.ellipse(0,0,R,h,0,0,6.2832);c.clip();
 c.fillStyle="#c7d2b2";c.fillRect(-R,-h,R*2,h*2);
 const seg=L.encara?0:1,ir=R*.36;
 const px=seg?Math.max(-R*.42,Math.min(R*.42,(VIN.mx-L.x)*.14)):0;
 const py=seg?Math.max(-h*.35,Math.min(h*.35,(VIN.my-L.y)*.1)):0;
 const g=c.createRadialGradient(px,py,ir*.05,px,py,ir);
 g.addColorStop(0,"#000");g.addColorStop(.42,"#000");g.addColorStop(.5,"#3d5a2a");
 g.addColorStop(.84,"#8dbb62");g.addColorStop(1,"rgba(18,30,10,.9)");
 c.fillStyle=g;c.beginPath();c.arc(px,py,ir,0,6.2832);c.fill();
 c.restore();
 c.globalAlpha=al*.8;c.lineWidth=Math.max(1,R*.07);c.strokeStyle="rgba(6,12,5,.95)";
 c.beginPath();c.ellipse(0,0,R,h,0,0,6.2832);c.stroke();
 c.restore();c.globalAlpha=1;}

/* --- a repintura: só acontece com VIN.dirty. ordem = espreito, folhagem, flores --- */
function vinDraw(){const c=VIN.cx;if(!c)return;
 c.clearRect(0,0,VIN.W,VIN.H);
 if(VIN.lk)vinLurkDraw(c,VIN.lk);
 for(const v of VIN.vs)vinPaint(c,v);
 /* a flor vive na ponta: se o recuo já comeu o ponto dela (v.ck = quanto sobrou da vinha),
    ela some junto. flor solta boiando no ar entregaria o truque na hora */
 for(const v of VIN.vs)for(const f of v.fl)if(f.i<v.ck)vinFlorDraw(c,v,f);}

/* --- o passo por frame. o gate, o resize, o dt, a zona de foco e a repintura por dirty são
   da base (ClimateEffect.tick); daqui para baixo é só o jardim. só pontas ativas, flores
   abrindo, recuo e espreito custam alguma coisa; o resto está congelado em Path2D --- */
function vinStep(dt){
 if(VIN.boost>0)VIN.boost=Math.max(0,VIN.boost-dt);
 const mul=VIN.boost>0?2.7:1;
 for(let i=0;i<VIN.vs.length;i++){const v=VIN.vs[i];
  if(v.ph===0){v.acc+=dt*.001*v.spd*mul;
   let k=0;while(v.acc>=1&&k<7){v.acc-=1;k++;if(!vinGrow(v))break;}
   if(k)VIN.dirty=true;}
  const F=v.fl;for(let j=0;j<F.length;j++)if(F[j].t<1){F[j].t+=dt/(F[j].dur*1000);VIN.dirty=true;}}
 if(VIN.cull){VIN.cull=false;
  VIN.vs=VIN.vs.filter(v=>{if(!v.dead)return true;VIN.pts-=v.pts.length;return false;});}
 vinRecuo(dt);
 if(VIN.lk){const L=VIN.lk;L.t+=dt/(L.dur*1000);L.x+=L.vx*dt*.06;L.y+=L.vy*dt*.06;
  if(L.t>=1)VIN.lk=null;
  VIN.dirty=true;}}

/* montar / desmontar saiu daqui: quem monta o canvas, limpa os timers budT/lkT, esvazia o
   jardim e apaga o canvas ao sair do Germe é ClimateEffect.mount/tear, com os ganchos
   declarados lá em cima no `new ClimateEffect` */

/* --- o inchaço: algo se remexe sob o painel e assenta. banda 5, raro, nunca sob edição --- */
let _swT=null,_swEl=null,_swRm=null;
function gerSwellClear(){clearTimeout(_swRm);_swRm=null;
 if(_swEl){_swEl.classList.remove("ger-swell");_swEl=null;}}
function gerSwell(){gerSwellClear();
 if(!gerOn(5)||gerModal())return;
 const out=[];document.querySelectorAll(".panel").forEach(p=>{
  if(p.matches(":hover"))return;
  if(document.activeElement&&p.contains(document.activeElement))return;
  const r=p.getBoundingClientRect();
  if(r.width<130||r.bottom<40||r.top>innerHeight-30)return;out.push(p);});
 if(!out.length)return;
 _swEl=out[Math.floor(Math.random()*out.length)];_swEl.classList.add("ger-swell");
 _swRm=setTimeout(gerSwellClear,2700);}
function swellSched(){clearTimeout(_swT);_swT=setTimeout(()=>{gerSwell();swellSched();},28000+Math.random()*24000);}

/* --- o som: TERRA MOLHADA + VENTO vivem no grafo (audBuild); aqui ficam o nível e os
   eventos. NADA percussivo: sem estalo, sem batida. só coisas úmidas e folhagem --- */
const gerLvl=b=>b>=5?.030:(b>=4?.021:.013);
/* bolha: a terra soltando ar. o ataque é MOLE de propósito (42% da duração subindo) —
   se atacasse rápido viraria percussão, e é justamente isso que saiu daqui */
function gerBolha(){if(!AUD.ctx||S.ui.mute||!gerOn(3))return;
 const c=AUD.ctx,b=bandOf(S.ruido||0),t=c.currentTime+.02,dur=.3+Math.random()*.24;
 try{const n=Math.floor(c.sampleRate*.7),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  let last=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;last=(last+.05*w)/1.05;ch[i]=last*4;}
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="lowpass";f.Q.value=11;
  f.frequency.setValueAtTime(80,t);
  f.frequency.linearRampToValueAtTime(190+Math.random()*160,t+dur*.55);
  f.frequency.linearRampToValueAtTime(70,t+dur);
  const g=c.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(b>=5?.05:.032,t+dur*.42);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+dur+.05);}catch(e){}}
/* farfalhar: a folhagem se mexendo toda de uma vez. ruído branco num passa-banda que DESCE */
function gerRustle(dur,lvl){if(!AUD.ctx||S.ui.mute||!gerOn(2))return;
 const c=AUD.ctx,t=c.currentTime+.02,D=dur||1.2;
 try{const n=Math.floor(c.sampleRate*(D+.3)),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*.6;
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="bandpass";f.Q.value=1.1;
  f.frequency.setValueAtTime(1500+Math.random()*700,t);
  f.frequency.exponentialRampToValueAtTime(430,t+D);
  const g=c.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.026*(lvl||1),t+D*.3);
  g.gain.linearRampToValueAtTime(.0001,t+D);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+D+.1);}catch(e){}}
/* descolar: a flor abrindo de repente. passa-banda ressonante SUBINDO sobre ruído — é o som
   de duas superfícies molhadas se separando, e não tem transiente seco nenhum */
function gerDescolar(){if(!AUD.ctx||S.ui.mute||!gerOn(2))return;
 const c=AUD.ctx,t=c.currentTime+.02,D=.42+Math.random()*.2;
 try{const n=Math.floor(c.sampleRate*.8),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  let last=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;last=(last+.3*w)/1.3;ch[i]=last*1.6;}
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="bandpass";f.Q.value=8;
  f.frequency.setValueAtTime(220,t);
  f.frequency.exponentialRampToValueAtTime(1250+Math.random()*500,t+D);
  const g=c.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+D*.35);
  g.gain.exponentialRampToValueAtTime(.0001,t+D+.1);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+D+.2);}catch(e){}}
/* úmido curto: o broto rompendo onde você apagou. mesma família, mais grave e mais rápido */
function gerWet(){if(!AUD.ctx||S.ui.mute||!gerOn(2))return;
 const c=AUD.ctx,t=c.currentTime+.02,D=.26+Math.random()*.12;
 try{const n=Math.floor(c.sampleRate*.5),bf=c.createBuffer(1,n,c.sampleRate),ch=bf.getChannelData(0);
  let last=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;last=(last+.16*w)/1.16;ch[i]=last*2.4;}
  const s=c.createBufferSource();s.buffer=bf;
  const f=c.createBiquadFilter();f.type="lowpass";f.Q.value=7;
  f.frequency.setValueAtTime(160,t);
  f.frequency.linearRampToValueAtTime(760+Math.random()*300,t+D*.6);
  f.frequency.linearRampToValueAtTime(180,t+D);
  const g=c.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.042,t+D*.3);
  g.gain.exponentialRampToValueAtTime(.0001,t+D);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+D+.1);}catch(e){}}
/* subir e decair o ganho é a regra 6 da base (VIN.audSync/audOff, configurados no `aud:`) */
function gerAudTick(){if(!AUD.gon)return;const b=bandOf(S.ruido||0);
 gerBolha();
 AUD.gtimer=setTimeout(gerAudTick,(b>=5?9+Math.random()*9:14+Math.random()*13)*1000);}
/* o surto do noiseup: o ambiente inteiro sobe e volta sozinho em ~5s */
function gerAudPush(){if(!AUD.ctx||!AUD.gon||S.ui.mute)return;
 try{const t=AUD.ctx.currentTime,l=gerLvl(bandOf(S.ruido||0));
  AUD.ggn.gain.cancelScheduledValues(t);
  AUD.ggn.gain.setTargetAtTime(l*2.1,t,.7);
  AUD.ggn.gain.setTargetAtTime(l,t+5,2.4);}catch(e){}}
/* --- as reações às SUAS ações: agora VISUAL + SOM, não só a frase. o motor de gatilhos
   cuida da carência da frase; cada efeito guarda a sua para não virar spam --- */
/* parou: o jardim ACELERA e a folhagem farfalha. o silêncio é o que deixa ele tomar a tela */
function gerIdle(){if(!VIN.on)return;
 VIN.boost=Math.max(VIN.boost,9000);
 vinBud();if(bandOf(S.ruido||0)>=4)vinBud();
 gerRustle(1.1+Math.random()*.6,1);}
/* voltou a mexer: o surto morre na hora (o recuo em si é contínuo, em vinRecuo) */
function gerAct(){if(VIN.boost>0)VIN.boost=0;}
/* apagou texto: uma vinha nova BROTA do ponto onde estava o que você arrancou.
   nasce logo ABAIXO do campo, fora da zona proibida dele — o campo está em foco (você
   acabou de escrever nele), e a regra sagrada não abre exceção nem para o próprio gatilho */
function gerSprout(d){if(!VIN.on)return;
 const now=performance.now();if(now-VIN.spr<7000)return;
 const t=d&&d.el;if(!t||!t.isConnected||!t.getBoundingClientRect)return;
 const r=t.getBoundingClientRect();
 if(r.width<40||r.bottom<8||r.top>innerHeight-8)return;
 const x=r.left+r.width*(.15+Math.random()*.7),y=r.bottom+30;
 if(y>innerHeight-6||vinForb(x,y))return;
 const b=bandOf(S.ruido||0);
 const v=vinPush({x,y,a:Math.PI/2+(Math.random()-.5)*1.1,
  max:Math.round(20+b*9+Math.random()*14),w:1.6+b*.22,spd:30});
 if(v){VIN.spr=now;gerWet();}}
/* tirou recurso: sangue é adubo. uma flor perto ABRE de repente, com o som de descolar */
function gerBloom(d){if(!VIN.on||!(d&&d.dir<0))return;
 const now=performance.now();if(now-VIN.blm<9000)return;
 const cand=[];
 for(const v of VIN.vs){if(v.ph!==1||v.fl.length>2||v.pts.length<6)continue;
  const p=v.pts[v.pts.length-1];
  if(p.x<10||p.x>VIN.W-10||p.y<10||p.y>VIN.H-10||vinForb(p.x,p.y))continue;
  cand.push([v,p]);}
 if(!cand.length)return;
 VIN.blm=now;
 const par=cand[Math.floor(Math.random()*cand.length)];
 vinFlor(par[0],par[1],.5); /* DE REPENTE: meio segundo, não o 1-2s de quem abre sozinha */
 gerDescolar();}
/* o Ruído subiu: surto geral de crescimento e o ambiente sobe junto por alguns segundos */
function gerSurto(){if(!VIN.on)return;
 VIN.boost=Math.max(VIN.boost,12000);
 vinBud();vinBud();vinBud();
 gerRustle(1.6,1.4);gerAudPush();}

/* as reações do Germe às suas ações — o motor da Parte A cuida de cooldown e de {nome}/{apagado} */
TRIG.ger={
 erase:["não adianta arrancar","cresce de novo","isso vai cicatrizar torto","você tirou, mas a raiz ficou",
  "{apagado}… ainda está aí, por baixo"],
 idle:["parou? é agora que cresce","enquanto você descansa, nós trabalhamos","não se mexer só ajuda a pegar",
  "sente criando casca?"],
 resource:["essa ferida é uma porta","sangue é adubo","cada corte nosso agradece","abre. deixa entrar."],
 tabopen:["levou junto para esta página","espalhou para cá também","não tem parte limpa"],
 noiseup:["está florescendo mais rápido agora","você chamou e nós crescemos"]};
/* e os efeitos dos mesmos gatilhos: act = "o usuário voltou a mexer" */
TRIGFX.ger={erase:d=>{gerScar(d);gerSprout(d);},idle:gerIdle,act:gerAct,
 resource:gerBloom,noiseup:gerSurto};

/* sair do Germe (ou calmar) apaga timers, o canvas de vinhas, overlays, classes e o som —
   a textura restante é CSS por data-el, então a superfície seca sozinha */
function gerSync(){const b=bandOf(S.ruido||0),on=gerOn(1);
 if(!on||b<3)gerScarClear();
 if(on&&b>=5){if(!_swT)swellSched();}else{clearTimeout(_swT);_swT=null;gerSwellClear();}
 VIN.sync();
 VIN.audSync(on&&b>=3&&!S.ui.mute,b);}


/* ===== Protocolo 2.0 · NÚCLEO =====
   o estado S, guardar e abrir, as contas, a rolagem e cada aba. depende de data.js. chama
   applyTheme()/whisperLoop()/syncFX() de climate.js, sempre em tempo de execução (o boot roda
   no DOMContentLoaded).
   a ficha faz só contas básicas: soma atributo e Treino, aplica as fórmulas de Vida, Lucidez e
   Fôlego, conta o Ruído e rola os dados. ela não trava escolha nenhuma e não avisa regra. */
const $=id=>document.getElementById(id);
const esc=s=>(s==null?"":String(s)).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const rAF=window.requestAnimationFrame?window.requestAnimationFrame.bind(window):(f=>setTimeout(()=>f(performance.now()),40));
const sg=n=>(n>0?"+":n<0?"−":"")+Math.abs(n);
const jsq=s=>String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'");
function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2600);}
function hhmm(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");}
function rw(){return `<span class="rw" aria-label="${NOMES.ruido}">${W_RUIDO}</span>`;}
/* o link para o lugar da regra no livro */
const lk=(k,tx)=>`<a class="lk" href="${LIVRO}${LK[k]||k}" target="_blank" rel="noopener" title="no livro">${tx||"↗"}</a>`;
/* texto do livro na ficha: escapado, e as remissões (⟦texto|#lugar⟧) viram link para o livro */
const T=s=>esc(s).replace(/⟦([^|⟧]+)\|(#[\w-]+)⟧/g,(m,t,h)=>`<a class="lk rem" href="${LIVRO}${h}" target="_blank" rel="noopener" title="no livro">${t}</a>`);

/* ---------- o estado ---------- */
const VERSAO=20;
const ancNova=(tipo,pesa)=>({tipo:tipo||"Pessoa",nome:"",pesa:!!pesa,estado:"Firme",prazo:"",uso:false});
const DEF=()=>({v:VERSAO,nome:"",jogador:"",raiz:"",fardo:"",fardo2:"",nivel:1,
 attrs:{car:0,ner:0,jui:0,tem:0,lab:0},
 treino:{},                 /* perícia → 1 treinado, 2 especialista (regra 5) */
 defT:{res:0,esq:0,von:0},  /* as defesas se treinam do mesmo jeito */
 cur:{vida:null,luc:null,fol:null,sin:null},   /* null = cheio: acompanha o máximo */
 bonus:{vida:0,luc:0,fol:0,sin:0},             /* o que uma regra manda somar ao máximo (Sequela, talento) */
 absorcao:0,
 ferida:{i:-1,n:"",comp:"",preco:"",sust:"",linha:""},  /* i = qual das três do Fardo; -1 = escrita com o mestre */
 maest:[],                  /* {f, n, st}: Fardo, maestria, estágio 0-3 */
 lista:[],                  /* habilidades da lista do Fardo: "Fardo|Nome" */
 base2:"",                  /* a habilidade de base que o segundo Fardo dá */
 tal:[],                    /* talentos: "Categoria|Nome" */
 calos:[],auge:"",
 ancoras:[ancNova("Pessoa",true),ancNova("Lugar"),ancNova("Coisa")],
 desejo:"",
 ruido:0,marca:["","",""],relogio:[],
 cond:{},efr:{},            /* efr: efeito de Risco → o que vem junto (o X, de quê, o nível) */
 risco:"",senha:"",recusas:[],herege:false,
 perf:0,maldicao:0,         /* 0 a 10 */
 dist:[],arvore:[],         /* as Distorções conhecidas e os nós da árvore */
 pacto:{fechadas:0,divida:""},
 manejo:"",dinheiro:0,
 inv:{pieces:[],bag:[],seq:1},
 notas:"",hist:"",
 sess:{notes:[],log:[]},
 ui:{tab:"ficha",mute:false,calm:false,sess:false,limiar:8,vd:0}});
var S=DEF();
function fixS(){const d=DEF();
 for(const k of["attrs","defT","cur","bonus","ferida","pacto","inv","sess","ui"])S[k]=Object.assign({},d[k],S[k]||{});
 for(const k of["maest","lista","tal","calos","ancoras","marca","relogio","recusas","dist","arvore"])if(!Array.isArray(S[k]))S[k]=d[k];
 for(const k of["treino","cond","efr"])if(!S[k]||typeof S[k]!=="object")S[k]={};
 while(S.marca.length<3)S.marca.push("");
 S.ancoras=S.ancoras.map(a=>Object.assign(ancNova(),a||{}));
 if(!Array.isArray(S.sess.notes))S.sess.notes=[];if(!Array.isArray(S.sess.log))S.sess.log=[];
 if(!S.inv.pieces)S.inv.pieces=[];if(!S.inv.bag)S.inv.bag=[];if(!S.inv.seq)S.inv.seq=1;
 S.nivel=Math.max(1,Math.min(12,parseInt(S.nivel,10)||1));
 S.ruido=Math.max(0,Math.min(20,parseInt(S.ruido,10)||0));
 S.perf=clamp10(S.perf);S.maldicao=clamp10(S.maldicao);
 for(const m of S.maest)m.st=Math.max(0,Math.min(3,parseInt(m.st,10)||0));
 clampCur();}
const clamp10=v=>{const n=parseInt(v,10);return isNaN(n)?0:Math.max(0,Math.min(10,n));};

/* ---------- guardar e abrir ----------
   p20auto: a ficha aberta; p20slots + p20slot_<id>: os personagens guardados. a 4ª edição
   (p4auto) nunca é apagada: na primeira abertura, a ficha nova avisa e oferece o JSON dela. */
const K_AUTO="p20auto",K_SLOTS="p20slots",K_SLOT="p20slot_",K_AVISO="p20aviso4";
let _st=null;
function save(){clearTimeout(_st);_st=setTimeout(()=>{try{localStorage.setItem(K_AUTO,JSON.stringify(S));}catch(e){toast("Não deu para guardar neste navegador.");}},300);}
function abrir(j){const o=JSON.parse(j);if(!o||o.v!==VERSAO)throw new Error("versao");S=Object.assign(DEF(),o);fixS();}
function loadAuto(){try{const j=localStorage.getItem(K_AUTO);if(j)abrir(j);}catch(e){}}
function slots(){try{return JSON.parse(localStorage.getItem(K_SLOTS)||"[]");}catch(e){return[];}}
function saveSlot(id,name){try{const L=slots().filter(s=>s.id!==id);L.unshift({id,name,ts:Date.now()});localStorage.setItem(K_SLOTS,JSON.stringify(L.slice(0,24)));localStorage.setItem(K_SLOT+id,JSON.stringify(S));toast("Personagem guardado: "+name);charsModal();}catch(e){toast("Não deu para guardar neste navegador.");}}
function loadSlot(id){try{const j=localStorage.getItem(K_SLOT+id);if(!j)return toast("Nada guardado aqui.");abrir(j);save();closeModal();riscoAbrir(true);render();toast("Personagem aberto.");}catch(e){toast("Não deu para abrir.");}}
function delSlot(id){try{localStorage.setItem(K_SLOTS,JSON.stringify(slots().filter(s=>s.id!==id)));localStorage.removeItem(K_SLOT+id);}catch(e){}charsModal();}
function novoPersonagem(){if(!confirm("Começar uma ficha em branco? A atual continua guardada se você a salvou em Personagens."))return;
 const ui=S.ui;S=DEF();S.ui=Object.assign(S.ui,{mute:ui.mute,calm:ui.calm});RISCO_TX=null;save();closeModal();render();}
function charsModal(){const L=slots();
 modal(`<h3>Personagens</h3>
 <div class="row"><div><label for="slotName">guardar a ficha aberta como</label><input type="text" id="slotName" value="${esc(S.nome||"Sem nome")}"></div>
 <div class="row-btn"><button class="btn gold" onclick="saveSlot(Date.now().toString(36),$('slotName').value||'Sem nome')">Guardar</button></div></div>
 ${L.length?L.map(s=>`<div class="slot"><b>${esc(s.name)}</b><span>${new Date(s.ts).toLocaleDateString("pt-BR")}</span>
 <div class="slot-b"><button class="btn mini" onclick="loadSlot('${s.id}')">abrir</button>
 <button class="btn mini" onclick="if(confirm('Guardar por cima de ${esc(jsq(s.name))}?'))saveSlot('${s.id}','${esc(jsq(s.name))}')">guardar aqui</button>
 <button class="btn mini del" onclick="if(confirm('Apagar ${esc(jsq(s.name))}?'))delSlot('${s.id}')">apagar</button></div></div>`).join(""):`<p class="hint">Nenhum personagem guardado ainda. A ficha aberta também fica guardada sozinha neste navegador.</p>`}
 <p class="hint">Os documentos da Biblioteca ficam à parte, neste navegador, e não entram aqui nem no JSON.</p>
 <div class="modal-pe"><button class="btn" onclick="novoPersonagem()">ficha em branco</button><button class="btn" onclick="closeModal()">fechar</button></div>`);}
function baixar(nome,txt){const blob=new Blob([txt],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
function exportJSON(){baixar((S.nome||"personagem").replace(/\s+/g,"_")+"_protocolo20.json",JSON.stringify(S,null,1));toast("Exportado. A Biblioteca não vai no JSON.");}
function importJSON(file){const r=new FileReader();r.onload=()=>{let o=null;try{o=JSON.parse(r.result);}catch(e){return toast("Esse arquivo não é uma ficha.");}
 if(!o||typeof o!=="object")return toast("Esse arquivo não é uma ficha.");
 if(o.v!==VERSAO){return modal(`<h3>Ficha antiga</h3><p>Essa ficha é da 4ª edição. A ficha 2.0 não a converte: crie o personagem de novo aqui, com o mestre.</p><div class="modal-pe"><button class="btn" onclick="closeModal()">entendi</button></div>`);}
 S=Object.assign(DEF(),o);fixS();save();RISCO_TX=null;riscoAbrir(true);render();toast("Ficha importada.");};r.readAsText(file);}
/* a ficha da 4ª edição deste navegador: oferecida uma vez, e nunca apagada */
function avisoAntiga(){let j=null;try{j=localStorage.getItem("p4auto");if(!j||localStorage.getItem(K_AVISO))return;}catch(e){return;}
 let nome="";try{nome=JSON.parse(j).nome||"";}catch(e){}
 modal(`<h3>Uma ficha antiga</h3><p>Este navegador tem uma ficha da 4ª edição${nome?`, de <b>${esc(nome)}</b>`:""}. A ficha 2.0 não a abre nem a converte, e ela continua guardada aqui.</p>
 <p>Se quiser, baixe uma cópia dela em JSON.</p>
 <div class="modal-pe"><button class="btn gold" onclick="baixarAntiga()">baixar a ficha antiga</button><button class="btn" onclick="closeModal()">agora não</button></div>`);
 try{localStorage.setItem(K_AVISO,"1");}catch(e){}}
function baixarAntiga(){try{const j=localStorage.getItem("p4auto");if(j){let n="personagem";try{n=JSON.parse(j).nome||n;}catch(e){}baixar(n.replace(/\s+/g,"_")+"_protocolo4.json",j);}}catch(e){}closeModal();}

/* ---------- as contas (capítulo 5) ---------- */
const A=k=>{const v=parseInt(S.attrs[k],10);return isNaN(v)?0:v;};
const FD=()=>FARDOS[S.fardo]||null;
const marcos=()=>(S.nivel>=4?1:0)+(S.nivel>=8?1:0)+(S.nivel>=12?1:0);
const robustez=()=>{const f=FD();return f?f.robustez:0;};
const riscoSint=()=>{const r=RSC(S.risco);return !!(r&&r.sint);};
/* o atributo do Risco; o Afinado do Sintonizador o conta como pelo menos +2 (capítulo 8) */
const atRisco=()=>{const r=RSC(S.risco);if(!r)return 0;const v=A(r.at);return S.fardo==="Sintonizador"?Math.max(2,v):v;};
function baseMax(k){
 if(k==="vida"){const r=robustez();return 6+A("car")+r+Math.ceil(r/2)*marcos();}
 if(k==="luc")return 6+A("tem");
 if(k==="fol")return 3+marcos();
 if(k==="sin")return riscoSint()?3+atRisco()+marcos():0;
 return 0;}
const bonusOf=k=>{const v=parseInt(S.bonus[k],10);return isNaN(v)?0:v;};
const maxOf=k=>Math.max(0,baseMax(k)+bonusOf(k));
function maxVida(){return maxOf("vida");}
function maxLuc(){return maxOf("luc");}
function maxFol(){return maxOf("fol");}
function curOf(k){const v=S.cur[k];if(v==null||v==="")return maxOf(k);const n=parseInt(v,10);return isNaN(n)?0:n;}
/* o atual nunca passa do máximo (capítulo 5). passa por aqui em todo fixS */
function clampCur(){for(const k of["vida","luc","fol","sin"]){const v=S.cur[k];if(v==null||v==="")continue;
 const n=parseInt(v,10),m=maxOf(k);if(isNaN(n))S.cur[k]=null;else if(n>m)S.cur[k]=m;else if(n<0)S.cur[k]=0;}}
/* Treino: o da criação e o especialista; mais o que um talento der, anotado à mão */
const treinoP=p=>{const t=parseInt(S.treino[p],10);return t>0?Math.min(2,t):0;};
const treinoD=d=>{const t=parseInt(S.defT[d],10);return t>0?Math.min(2,t):0;};
const bonusPer=p=>{const P=PERICIAS.find(x=>x[0]===p);return(P?A(P[1]):0)+treinoP(p);};
const bonusDef=d=>{const D=DEFESAS.find(x=>x[0]===d);return(D?A(D[2]):0)+treinoD(d);};
/* as Âncoras: só as Firmes contam nos talentos que contam Âncoras Firmes */
const firmes=()=>S.ancoras.filter(a=>a.estado==="Firme").length;
const temTal=(cat,n)=>S.tal.includes(cat+"|"+n);
const ancTeto=()=>temTal("Heresia","Razão Para Ficar")?6:5;
const fmtRS=v=>{v=parseFloat(v)||0;try{return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});}catch(e){return "R$ "+v;}};

/* ---------- a rolagem (capítulo 1) ----------
   dois dados, mais o atributo e o Treino, contra o Limiar (8, a não ser que você mude).
   Falha abaixo; Parcial do Limiar até 3 acima; Total 4 ou mais acima. 1-1 Desastre, 2-2 Morde,
   6-6 Limite, seja qual for a soma. Vantagem e Desvantagem: três dados, ficam dois. */
let _rt=null;
const d6=()=>1+Math.floor(Math.random()*6);
function resultado(a,b,soma,lim){
 if(a===b&&a===1)return "Desastre";if(a===b&&a===2)return "Morde";if(a===b&&a===6)return "Limite";
 if(soma<lim)return "Falha";if(soma<=lim+3)return "Parcial";return "Total";}
function doRoll(label,mod,o){o=o||{};mod=parseInt(mod,10)||0;
 const lim=parseInt(o.lim!=null?o.lim:S.ui.limiar,10)||8,vd=o.vd!=null?o.vd:(S.ui.vd||0);
 const ds=vd?[d6(),d6(),d6()]:[d6(),d6()];
 let fica=ds.slice(),fora=null;
 if(vd){const ord=ds.map((v,i)=>({v,i})).sort((x,y)=>y.v-x.v);const sai=vd>0?ord[2]:ord[0];fora=sai.i;fica=ds.filter((_,i)=>i!==sai.i);}
 const [a,b]=fica,soma=a+b+mod,g=resultado(a,b,soma,lim);
 const c=$("rollcard");$("rc_l").textContent=label;
 $("rc_g").textContent=g;$("rc_g").className="rg g-"+g.toLowerCase();
 $("rc_t").innerHTML=`<span class="rc-ds">${ds.map((v,i)=>`<i class="${i===fora?"fora":""}">${v}</i>`).join("")}</span> ${mod?`${mod<0?"−":"+"} ${Math.abs(mod)} `:""}= <b>${soma}</b> <small>Limiar ${lim}${vd>0?" · Vantagem":vd<0?" · Desvantagem":""}</small>`;
 c.classList.remove("on");void c.offsetWidth;c.classList.add("on");clearTimeout(_rt);_rt=setTimeout(()=>c.classList.remove("on"),4200);
 S.sess.log.unshift({t:hhmm(),x:`${label} → ${fica.join("+")}${mod?(mod>0?"+"+mod:mod):""} = ${soma} contra ${lim}${vd>0?" (Vantagem)":vd<0?" (Desvantagem)":""} · ${g}`});
 S.sess.log=S.sess.log.slice(0,40);
 if(vd&&o.vd==null){S.ui.vd=0;rollBarSync();}   /* a Vantagem vale para um teste */
 save();const sl=$("slog");if(sl)sl.innerHTML=logHTML();
 return {ds,fica,soma,g,lim};}
function logHTML(){return S.sess.log.slice(0,14).map(l=>`<div><b>${l.t}</b> ${esc(l.x)}</div>`).join("")||`<p class="hint">nenhuma rolagem ainda</p>`;}
/* a barra do teste: o Limiar e a Vantagem, à mão */
function rollBar(){return `<div class="rollbar" id="rollbar"><label for="limiar">Limiar</label>
 <input type="number" id="limiar" min="2" max="20" value="${S.ui.limiar}" onchange="S.ui.limiar=parseInt(this.value,10)||8;save()">
 <span class="vd" role="group" aria-label="Vantagem">${[[1,"Vantagem"],[0,"normal"],[-1,"Desvantagem"]].map(([v,t])=>`<button type="button" class="${(S.ui.vd||0)===v?"on":""}" onclick="S.ui.vd=${v};save();rollBarSync()">${t}</button>`).join("")}</span>
 ${lk("teste","as regras do teste")}</div>`;}
function rollBarSync(){document.querySelectorAll(".rollbar").forEach(r=>{const n=document.createElement("div");n.innerHTML=rollBar();r.replaceWith(n.firstElementChild);});}

/* ---------- abas e navegação ---------- */
const TABS=[["ficha","Ficha"],["fardo","Fardo"],["risco","Risco"],["tal","Talentos"],["inv","Inventário"],["bib","Biblioteca"],["notas","Notas"]];
function go(t){S.ui.tab=t;save();render();if(window.ascLand)ascLand();window.scrollTo(0,0);}
function render(){fixS();
 $("tabsrow").innerHTML=TABS.map(([id,lb])=>{let l=esc(lb);
  if(id==="risco"&&S.risco&&RSC(S.risco))l=`<span class="g" aria-hidden="true">${RSC(S.risco).g}</span>${l}`;
  return `<button type="button" class="${S.ui.tab===id?"active":""}" ${S.ui.tab===id?'aria-current="page"':""} onclick="go('${id}')">${l}</button>`;}).join("");
 const R={ficha:rFicha,fardo:rFardo,risco:rRisco,tal:rTal,inv:rInv,bib:rBib,notas:rNotas};
 (R[S.ui.tab]||rFicha)();
 if(S.ui.sess)rSess();
 perfDOM();applyTheme();whisperLoop();
 $("foot").textContent=alien("O QUE OLHA DEMAIS E OLHADO DE VOLTA")+"  ·  protocolo 2.0 · porto alegre, 2002";}
function toggleSess(){S.ui.sess=!S.ui.sess;save();
 $("btnSess").textContent=S.ui.sess?"◼ Encerrar sessão":"▶ Sessão";
 render();if(window.ascLand)ascLand();window.scrollTo(0,0);}

/* modal */
function modal(html){$("modalbox").innerHTML=html;$("modal").classList.add("on");const f=$("modalbox").querySelector("input,button");if(f)f.focus();}
function closeModal(){$("modal").classList.remove("on");}

/* ---------- a Perfeição chega ao clima ----------
   ela vai de 0 a 10 na ficha e chega ao clima multiplicada por 10 (data-perf), como antes. só
   existe para quem é Riscado pela Ascensão; nas outras fichas o clima recebe 0, e o número
   guardado fica intacto. */
const perfOn=()=>S.risco==="asc";
function perfDOM(){const v=perfOn()?clamp10(S.perf)*10:0;
 document.body.dataset.perf=v;document.body.dataset.perfband=Math.min(4,Math.floor(v/20));}

/* ---------- boot ---------- */
function botoesSync(){
 const m=$("btnMute");m.classList.toggle("on",!S.ui.mute);m.setAttribute("aria-pressed",String(!S.ui.mute));
 const c=$("btnCalm");c.classList.toggle("on",!!S.ui.calm);c.setAttribute("aria-pressed",String(!!S.ui.calm));
 $("btnSess").textContent=S.ui.sess?"◼ Encerrar sessão":"▶ Sessão";}
function boot(){loadAuto();
 $("modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("modal").classList.contains("on"))closeModal();});
 $("btnChars").onclick=charsModal;
 $("btnExp").onclick=exportJSON;
 $("btnImp").onclick=()=>$("impFile").click();
 $("impFile").addEventListener("change",e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value="";});
 $("btnMute").onclick=()=>{S.ui.mute=!S.ui.mute;save();botoesSync();toast(S.ui.mute?"Som desligado.":"Som ligado.");whisperLoop();scopoSync();vazSync();ecoSync();ascSync();pacSync();gerSync();};
 $("btnCalm").onclick=()=>{S.ui.calm=!S.ui.calm;save();botoesSync();applyTheme();whisperLoop();toast(S.ui.calm?"Menos movimento.":"Movimento completo.");};
 $("btnSess").onclick=toggleSess;
 botoesSync();
 render();
 riscoAbrir(true);
 avisoAntiga();}
window.addEventListener("DOMContentLoaded",boot);

/* ============ AS ABAS ============ */
/* ---------- setters ---------- */
function setF(k,v){S[k]=v;save();}
function setNum(k,v){S[k]=parseInt(v,10)||0;save();}
function setNivel(v){S.nivel=Math.max(1,Math.min(12,parseInt(v,10)||1));save();render();}
function setAttr(k,v){S.attrs[k]=Math.max(-2,Math.min(4,parseInt(v,10)||0));save();render();}
function setCur(k,v){S.cur[k]=(v===""?null:parseInt(v,10)||0);clampCur();save();recSync();applyTheme();}
function stepRec(k,d){S.cur[k]=Math.max(0,Math.min(maxOf(k),curOf(k)+d));save();recSync();applyTheme();}
/* o campo do máximo recebe o TOTAL e guarda a diferença para a fórmula: subir de nível continua subindo */
function setMax(k,v){if(v===""||v==null)S.bonus[k]=0;else{const n=parseInt(v,10);S.bonus[k]=isNaN(n)?0:Math.max(0,n)-baseMax(k);}
 clampCur();save();render();}
function setAbs(v){S.absorcao=Math.max(0,parseInt(v,10)||0);save();const i=$("cur_abs");if(i&&document.activeElement!==i)i.value=S.absorcao;}
function recSync(){for(const k of["vida","luc","fol","sin"]){const m=maxOf(k),v=curOf(k);
 for(const p of["","s"]){const i=$(p+"cur_"+k);if(i&&document.activeElement!==i)i.value=v;
  const t=$(p+"tr_"+k);if(t)t.querySelectorAll("i").forEach((x,j)=>x.classList.toggle("ch",j<v));}}}
function setRuido(n){S.ruido=Math.max(0,Math.min(20,n));save();render();}
function clickSeg(i){setRuido(S.ruido===i+1?i:i+1);}
/* o Treino: nada → treinado → especialista → nada */
function cicloTreino(p){S.treino[p]=(treinoP(p)+1)%3;if(!S.treino[p])delete S.treino[p];save();render();}
function cicloDef(d){S.defT[d]=(treinoD(d)+1)%3;save();render();}
function toggleCond(n){S.cond[n]=!S.cond[n];if(!S.cond[n])delete S.cond[n];save();render();}
function toggleEfr(n){if(S.efr[n]!=null)delete S.efr[n];else S.efr[n]="";save();render();}
/* o Relógio: a cada martelo, o jogador acrescenta um glifo. ele só anda para frente; o último
   pode ser desfeito, para o engano de clique */
function relogioMais(){const usados=new Set(S.relogio),livres=GLIFOS.filter(g=>!usados.has(g));
 const pool=livres.length?livres:GLIFOS;S.relogio.push(pool[Math.floor(Math.random()*pool.length)]);save();render();}
function relogioDesfaz(){if(!S.relogio.length)return;if(!confirm("Tirar o último glifo?"))return;S.relogio.pop();save();render();}
/* as Âncoras */
function ancSet(i,k,v){const a=S.ancoras[i];if(!a)return;a[k]=v;
 if(k==="pesa"&&v)S.ancoras.forEach((b,j)=>{if(j!==i)b.pesa=false;});
 save();if(k!=="nome"&&k!=="prazo")render();}
function ancEstado(i){const a=S.ancoras[i];if(!a)return;a.estado=ANC_ESTADOS[(ANC_ESTADOS.indexOf(a.estado)+1)%ANC_ESTADOS.length];save();render();}
function ancMais(){if(S.ancoras.length>=ancTeto())return;S.ancoras.push(ancNova("Pessoa"));save();render();}
function ancTira(i){const a=S.ancoras[i];if(!a)return;if(!confirm(`Tirar ${a.nome?"“"+a.nome+"”":"esta Âncora"} da ficha?`))return;S.ancoras.splice(i,1);save();render();}

/* ---------- FICHA ---------- */
function linhaTopo(){const out=[];
 if(S.raiz)out.push(`<span><b>${esc(S.raiz)}</b> · ${NOMES.raiz}</span>`);
 if(S.fardo)out.push(`<span><b>${esc(S.fardo)}</b> · ${NOMES.fardo}</span>`);
 if(S.fardo2)out.push(`<span><b>${esc(S.fardo2)}</b> · segundo ${NOMES.fardo}</span>`);
 for(const m of S.maest)out.push(`<span><b>${esc(m.n)}</b> · ${ESTAGIOS[m.st]}</span>`);
 return out.join("")||`<span class="vazio">escolha a ${NOMES.raiz} e o ${NOMES.fardo} na aba ${NOMES.fardo}</span>`;}
function feridaTx(){const f=S.ferida,F=FD();
 if(f.i>=0&&F&&F.feridas[f.i]){const w=F.feridas[f.i];return {n:w.n,comp:w.comp,preco:w.preco,sust:w.sust,linha:w.linha};}
 if(f.n||f.comp)return f;return null;}
/* a Ferida como o livro a escreve: a tabela, com as colunas do livro e o texto de cada parte
   como está lá. a ficha não monta frase com as partes */
function feridaTab(ws){return `<div class="fer-tab" role="table">
 <div class="fer-r fer-h" role="row"><span role="columnheader">${NOMES.ferida} ${lk("ferida")}</span>${FERIDA_COLS.map(c=>`<span role="columnheader">${esc(c)}</span>`).join("")}</div>
 ${ws.map(w=>`<div class="fer-r" role="row"><span role="cell" class="fer-n" data-c="${NOMES.ferida}">${w.n?`“${T(w.n)}”`:""}</span>${["comp","preco","sust","linha"].map((k,i)=>`<span role="cell" data-c="${esc(FERIDA_COLS[i])}">${T(w[k])}</span>`).join("")}</div>`).join("")}</div>`;}
function feridaLinha(){const w=feridaTx();if(!w)return "";
 return `<div class="ferida">${feridaTab([w])}</div>`;}
function recCard(k,nome,conta){const m=maxOf(k),v=curOf(k);
 return `<div class="rec"><div class="rn"><label for="cur_${k}">${nome}</label></div>
 <div class="rv"><input type="number" class="num" id="cur_${k}" min="0" max="${m}" value="${v}" onchange="setCur('${k}',this.value)" aria-label="${nome} atual">
  <span class="mx">/ <input type="number" class="num" id="max_${k}" min="0" value="${m}" onchange="setMax('${k}',this.value)" aria-label="${nome} máxima" title="o máximo. Mude só quando uma regra mandar: a ficha guarda a diferença para a conta."></span></div>
 <div class="pm"><button type="button" class="stp" onclick="stepRec('${k}',1)" aria-label="${nome} +1">+</button><button type="button" class="stp" onclick="stepRec('${k}',-1)" aria-label="${nome} −1">−</button></div>
 <div class="trilho" id="tr_${k}" aria-hidden="true">${Array.from({length:Math.min(m,30)},(_,i)=>`<i class="${i<v?"ch":""}"></i>`).join("")}</div>
 <div class="conta">${conta}${bonusOf(k)?` ${bonusOf(k)>0?"+":"−"} ${Math.abs(bonusOf(k))} à mão`:""}</div></div>`;}
function rFicha(){const f=FD(),r=robustez(),mc=marcos();
 const contaVida=`6 + Carne ${sg(A("car"))} + Robustez ${r}${mc&&r?` + ${Math.ceil(r/2)*mc} dos marcos`:""}`;
 const contaLuc=`6 + Têmpera ${sg(A("tem"))}`;
 const contaFol=`3${mc?` + ${mc} dos marcos`:""}`;
 const fx=marcaFaixa(S.ruido);
 $("mainview").innerHTML=`
<div class="topo">
 <div class="topo-nome"><label for="f_nome" class="sr">Nome</label><input type="text" id="f_nome" class="nome" value="${esc(S.nome)}" placeholder="NOME" oninput="setF('nome',this.value)" autocomplete="off" spellcheck="false">
  <div class="linha">${linhaTopo()}</div></div>
 <div class="topo-nivel"><span class="carimbo"><label for="f_nivel">Nível</label> <input type="number" id="f_nivel" min="1" max="12" value="${S.nivel}" onchange="setNivel(this.value)"></span></div>
 ${feridaLinha()}
</div>
<div class="grade">
 <section class="panel c5"><h2>Atributos ${lk("atributos")}</h2>
  <div class="attrs">${ATTRS.map(([k,n])=>`<div class="attr"><label class="an" for="at_${k}">${n}</label><div class="av">${A(k)>0?`<span class="sinal" aria-hidden="true">+</span>`:""}<input type="number" class="num" id="at_${k}" min="-2" max="4" value="${A(k)}" onchange="setAttr('${k}',this.value)"></div></div>`).join("")}</div></section>
 <section class="panel c7"><h2>Recursos <small>Robustez ${r}</small> ${lk("contas")}</h2>
  <div class="recs">${recCard("vida","Vida",contaVida)}${recCard("luc","Lucidez",contaLuc)}${recCard("fol","Fôlego",contaFol)}
   <div class="rec"><div class="rn"><label for="cur_abs">Absorção</label></div>
    <div class="rv"><input type="number" class="num" id="cur_abs" min="0" value="${S.absorcao}" onchange="setAbs(this.value)"></div>
    <div class="pm"><button type="button" class="stp" onclick="setAbs(S.absorcao+1)" aria-label="Absorção +1">+</button><button type="button" class="stp" onclick="setAbs(S.absorcao-1)" aria-label="Absorção −1">−</button></div>
    <div class="conta">o que a proteção tira de cada golpe</div></div></div></section>
 <section class="panel c8"><h2>Perícias <small>atributo + Treino</small> ${lk("pericias")}</h2>
  ${rollBar()}
  <div class="pers">${PERICIAS.map(([p,k])=>{const t=treinoP(p),b=bonusPer(p);
   return `<div class="per${t?" t":""}${t>1?" esp":""}"><button type="button" class="tr" onclick="cicloTreino('${jsq(p)}')" title="${t===2?"especialista":t===1?"treinada":"sem Treino"}" aria-label="Treino em ${p}: ${t===2?"especialista":t===1?"treinada":"nenhum"}">${t===2?"■■":t===1?"■":"□"}</button><button type="button" class="pn" onclick="doRoll('${jsq(p)}',${b})">${p}</button><span class="pa">${ATTRS.find(a=>a[0]===k)[1]}</span><b class="pb">${sg(b)}</b></div>`;}).join("")}</div></section>
 <section class="panel c4"><h2>Defesas ${lk("defesas")}</h2>
  <div class="defs">${DEFESAS.map(([d,n,k,tx])=>{const t=treinoD(d),b=bonusDef(d);
   return `<div class="def${t?" t":""}"><button type="button" class="tr" onclick="cicloDef('${d}')" aria-label="Treino em ${n}: ${t===2?"especialista":t===1?"treinada":"nenhum"}">${t===2?"■■":t===1?"■":"□"}</button><button type="button" class="dn" onclick="doRoll('${n}',${b})"><label>${n}</label><b>${sg(b)}</b></button></div>`;}).join("")}</div>
  <div class="relogio" aria-label="glifos">${S.relogio.map((g,i)=>`<i${i===S.relogio.length-1?` onclick="relogioDesfaz()"`:""}>${g}</i>`).join("")}<button type="button" class="rel-mais" onclick="relogioMais()" aria-label="acrescentar um glifo">+</button></div></section>
 <section class="panel c12"><h2>${NOMES.ancoras} <small>${firmes()} Firme${firmes()===1?"":"s"}</small> ${lk("ancoras")}</h2>
  <div class="ancs">${S.ancoras.map((a,i)=>ancCard(a,i)).join("")}
   ${S.ancoras.length<ancTeto()?`<button type="button" class="anc anc-mais" onclick="ancMais()">+ ${NOMES.ancora}</button>`:""}</div>
  <div class="desejo"><label for="f_desejo">${NOMES.desejo}</label><textarea id="f_desejo" rows="1" oninput="setF('desejo',this.value)" placeholder="o que você faria durar para sempre">${esc(S.desejo)}</textarea></div></section>
 <section class="panel c12"><h2>${NOMES.ruido} ${lk("ruido")}</h2>
  <div class="ruido">${rw()}
   <div class="caixas">${Array.from({length:20},(_,i)=>`<button type="button" class="rseg ${i<S.ruido?"on":""}${i>0&&i%4===0?" sep":""}" onclick="clickSeg(${i})" aria-label="${NOMES.ruido} ${i+1}">${i<S.ruido?"✕":""}</button>`).join("")}</div>
   <div class="num-ruido">${S.ruido}<small>${fx===0?"sem "+NOMES.marca:fx===4?"acima de 6":"faixa "+["1–2","3–4","5–6"][fx-1]}</small></div>
   <div class="marca">${["1–2","3–4","5–6"].map((t,i)=>`<div class="${fx===i+1||(fx===4&&i===2)?"on":""}"><label for="mc_${i}">${NOMES.marca} · ${NOMES.ruido} ${t}</label><textarea id="mc_${i}" rows="2" placeholder="o que o mestre descreveu" oninput="S.marca[${i}]=this.value;save()">${esc(S.marca[i])}</textarea></div>`).join("")}
    ${fx===4?`<p class="acima">Acima de 6, as regras param de descrever, e só a ficha continua piorando. ${lk("marca")}</p>`:""}</div></div></section>
 <section class="panel c12"><h2>Condições <small>e ${NOMES.efeitosRisco}, tracejados</small> ${lk("condicoes")}</h2>
  <div class="conds">${CONDICOES.map(c=>`<button type="button" class="chip ${S.cond[c[0]]?"on":""}" aria-pressed="${!!S.cond[c[0]]}" onclick="toggleCond('${jsq(c[0])}')">${c[0]}</button>`).join("")}
   ${EFEITOS.map(c=>{const n=c[0].replace(/ \(.*\)$/,"");return `<button type="button" class="chip risco ${S.efr[n]!=null?"on":""}" aria-pressed="${S.efr[n]!=null}" onclick="toggleEfr('${jsq(n)}')">${n}</button>`;}).join("")}</div>
  ${condAtivas()}</section>
</div>`;}
function ancCard(a,i){const per=a.estado==="Em perigo";
 return `<div class="anc">
 <select class="tipo" aria-label="tipo da Âncora" onchange="ancSet(${i},'tipo',this.value)">${ANC_TIPOS.map(t=>`<option ${a.tipo===t?"selected":""}>${t}</option>`).join("")}</select>
 <input type="text" class="q" value="${esc(a.nome)}" placeholder="quem, onde, o quê" aria-label="${NOMES.ancora}" oninput="ancSet(${i},'nome',this.value)">
 <div class="anc-pe"><button type="button" class="est est-${a.estado.replace(/\s/g,"").toLowerCase()}" onclick="ancEstado(${i})" title="mudar o estado">${a.estado}</button>
  <button type="button" class="peso ${a.pesa?"on":""}" onclick="ancSet(${i},'pesa',${!a.pesa})" aria-pressed="${a.pesa}">pesa mais</button>
  <label class="uso"><input type="checkbox" ${a.uso?"checked":""} onchange="ancSet(${i},'uso',this.checked)"> usada na sessão</label>
  <button type="button" class="anc-x" onclick="ancTira(${i})" aria-label="tirar a Âncora">×</button></div>
 ${per?`<div class="prazo"><label for="pz_${i}">prazo</label><input type="text" id="pz_${i}" value="${esc(a.prazo)}" placeholder="até quando" oninput="ancSet(${i},'prazo',this.value)"></div>`:""}</div>`;}
function condAtivas(){const out=[];
 for(const c of CONDICOES)if(S.cond[c[0]])out.push(`<div class="cond-tx"><b>${c[0]}</b> ${esc(c[1])} <i>Sai:</i> ${esc(c[2])}</div>`);
 for(const c of EFEITOS){const n=c[0].replace(/ \(.*\)$/,"");if(S.efr[n]==null)continue;
  const campo=/\(X\)/.test(c[0])?"X":/\(de algo\)/.test(c[0])?"de quê":n==="Vigiado"?"nível":"";
  out.push(`<div class="cond-tx risco"><b>${n}</b>${campo?` <input type="text" class="efr-in" value="${esc(S.efr[n])}" placeholder="${campo}" aria-label="${n}: ${campo}" oninput="S.efr['${jsq(n)}']=this.value;save()">`:""} ${esc(c[2])} <i>Sai:</i> ${esc(c[3])}</div>`);}
 return out.length?`<div class="conds-tx">${out.join("")}</div>`:"";}

/* ---------- FARDO (a aba inteira vem na etapa 3) ---------- */
function rFardo(){const f=FD();
 $("mainview").innerHTML=`<div class="grade">
 <section class="panel c6"><h2>${NOMES.raiz} ${lk("raiz")}</h2>
  <select aria-label="${NOMES.raiz}" onchange="setF('raiz',this.value);render()"><option value="">—</option>${RAIZES.map(x=>`<option ${S.raiz===x.n?"selected":""}>${esc(x.n)}</option>`).join("")}</select></section>
 <section class="panel c6"><h2>${NOMES.fardo} ${lk("fardo")}</h2>
  <select aria-label="${NOMES.fardo}" onchange="setF('fardo',this.value);render()"><option value="">—</option>${Object.keys(FARDOS).map(k=>`<option ${S.fardo===k?"selected":""}>${k}</option>`).join("")}</select>
  ${f?`<label>${NOMES.ferida}</label><select onchange="S.ferida.i=parseInt(this.value,10);save();render()"><option value="-1">—</option>${f.feridas.map((w,i)=>`<option value="${i}" ${S.ferida.i===i?"selected":""}>“${esc(w.n)}”</option>`).join("")}</select>
  ${feridaTab(f.feridas)}<p class="fer-nota">${esc(FERIDA_NOTA)}</p>
  <label>${NOMES.maestria}</label><select onchange="if(this.value){S.maest=[{f:S.fardo,n:this.value,st:0}];save();render()}"><option value="">—</option>${f.mae.map(m=>`<option ${S.maest[0]&&S.maest[0].n===m.n?"selected":""}>${esc(m.n)}</option>`).join("")}</select>`:""}</section>
 </div>`;}
/* ---------- RISCO, TALENTOS e NOTAS: etapa 3 ---------- */
let RISCO_TX=null;
function riscoAbrir(){}
function rRisco(){$("mainview").innerHTML=`<div class="grade"><section class="panel c12"><h2>${NOMES.risco}</h2><p class="hint">em obra</p></section></div>`;}
function rTal(){$("mainview").innerHTML=`<div class="grade"><section class="panel c12"><h2>Talentos</h2><p class="hint">em obra</p></section></div>`;}
function rNotas(){$("mainview").innerHTML=`<div class="grade"><section class="panel c12"><h2>Notas</h2>
 <textarea style="min-height:220px" oninput="setF('notas',this.value)">${esc(S.notas)}</textarea></section></div>`;}

/* ---------- MODO SESSÃO ---------- */
function rSess(){const r=RSC(S.risco);
 $("sessview").innerHTML=`<div class="grade">
 <section class="panel c12"><h2>Sessão <small>${esc(S.nome||"sem nome")} · nível ${S.nivel}${S.fardo?" · "+esc(S.fardo):""}${r?" · "+r.g+" "+r.n:""}</small></h2>
  <div class="recs">${["vida","luc","fol"].map(k=>{const nm={vida:"Vida",luc:"Lucidez",fol:"Fôlego"}[k],m=maxOf(k),v=curOf(k);
   return `<div class="rec"><div class="rn"><label for="scur_${k}">${nm}</label></div><div class="rv"><input type="number" class="num" id="scur_${k}" value="${v}" onchange="setCur('${k}',this.value)"><span class="mx">/ ${m}</span></div>
   <div class="pm"><button type="button" class="stp" onclick="stepRec('${k}',1)">+</button><button type="button" class="stp" onclick="stepRec('${k}',-1)">−</button></div>
   <div class="trilho" id="str_${k}">${Array.from({length:Math.min(m,30)},(_,i)=>`<i class="${i<v?"ch":""}"></i>`).join("")}</div></div>`;}).join("")}
   <div class="rec"><div class="rn"><label>${NOMES.ruido}</label></div><div class="rv"><span class="num">${S.ruido}</span></div>
   <div class="pm"><button type="button" class="stp" onclick="setRuido(S.ruido+1)">+</button><button type="button" class="stp" onclick="setRuido(S.ruido-1)">−</button></div></div></div></section>
 <section class="panel c7"><h2>Perícias</h2>${rollBar()}<div class="pers">${PERICIAS.map(([p,k])=>{const t=treinoP(p),b=bonusPer(p);
   return `<div class="per${t?" t":""}"><span class="tr">${t===2?"■■":t===1?"■":""}</span><button type="button" class="pn" onclick="doRoll('${jsq(p)}',${b})">${p}</button><span class="pa">${ATTRS.find(a=>a[0]===k)[1]}</span><b class="pb">${sg(b)}</b></div>`;}).join("")}</div></section>
 <section class="panel c5"><h2>Notas rápidas</h2>
  <div class="snote"><input type="text" id="snIn" placeholder="pista, nome, endereço…" onkeydown="if(event.key==='Enter')addSN()"><button type="button" class="btn mini gold" onclick="addSN()">+</button></div>
  <div class="snlist">${S.sess.notes.map((n,i)=>`<div class="sn"><b>${esc(n.t)}</b>${esc(n.x)} <button type="button" class="sn-x" onclick="S.sess.notes.splice(${i},1);save();rSess()" aria-label="apagar">×</button></div>`).join("")||`<p class="hint">nada anotado nesta sessão.</p>`}</div>
  <div class="row-b"><button type="button" class="btn mini" onclick="arqSN()">guardar nas Notas</button>
  <button type="button" class="btn mini del" onclick="if(confirm('Limpar as notas da sessão?')){S.sess.notes=[];save();rSess()}">limpar</button></div>
  <h2 class="sub-h">Rolagens</h2><div class="slog" id="slog">${logHTML()}</div></section>
 </div>`;}
function addSN(){const i=$("snIn");if(!i.value.trim())return;S.sess.notes.unshift({t:hhmm(),x:i.value.trim()});i.value="";save();rSess();$("snIn").focus();}
function arqSN(){if(!S.sess.notes.length)return toast("Nada para guardar.");
 const d=new Date().toLocaleDateString("pt-BR");
 S.notas=("— sessão "+d+" —\n"+S.sess.notes.slice().reverse().map(n=>n.t+" · "+n.x).join("\n")+"\n\n")+(S.notas||"");
 S.sess.notes=[];save();rSess();toast("Notas guardadas na aba Notas.");}

/* ---------- BIBLIOTECA (IndexedDB) ---------- */
let _db=null,_urls={};
function idb(){return new Promise((res,rej)=>{if(!window.indexedDB)return rej("no-idb");if(_db)return res(_db);
 const rq=indexedDB.open("prot4db",1);
 rq.onupgradeneeded=e=>{e.target.result.createObjectStore("docs",{keyPath:"id",autoIncrement:true});};
 rq.onsuccess=e=>{_db=e.target.result;res(_db);};rq.onerror=()=>rej(rq.error);});}
function dbAll(){return idb().then(db=>new Promise((res,rej)=>{const r=db.transaction("docs").objectStore("docs").getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error);}));}
function dbAdd(rec){return idb().then(db=>new Promise((res,rej)=>{const r=db.transaction("docs","readwrite").objectStore("docs").add(rec);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));}
function dbPut(rec){return idb().then(db=>new Promise((res,rej)=>{const r=db.transaction("docs","readwrite").objectStore("docs").put(rec);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);}));}
function dbDel(id){return idb().then(db=>new Promise((res,rej)=>{const r=db.transaction("docs","readwrite").objectStore("docs").delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);}));}
function rBib(){$("mainview").innerHTML=`<div class="grade"><section class="panel c12"><h2>Biblioteca do caso <small>PDFs e imagens: mapas, retratos, recortes de jornal</small></h2>
 <div class="dropzone" id="dz" role="button" tabindex="0" onclick="$('bibFile').click()" onkeydown="if(event.key==='Enter')$('bibFile').click()">arraste PDFs ou imagens aqui, ou clique para escolher</div>
 <p class="hint">Os arquivos ficam guardados neste navegador e não entram no JSON nem em Personagens.</p>
 <div class="docgrid" id="docgrid"></div></section></div>`;
 const dz=$("dz");
 dz.addEventListener("dragover",e=>{e.preventDefault();dz.classList.add("over");});
 dz.addEventListener("dragleave",()=>dz.classList.remove("over"));
 dz.addEventListener("drop",e=>{e.preventDefault();dz.classList.remove("over");bibAdd(e.dataTransfer.files);});
 bibRefresh();}
function bibAdd(files){const fl=Array.from(files||[]).filter(f=>/pdf|image/.test(f.type));
 if(!fl.length)return toast("Só PDFs e imagens.");
 Promise.all(fl.map(f=>dbAdd({name:f.name.replace(/\.[^.]+$/,""),type:f.type,blob:f,note:"",ts:Date.now()})))
 .then(()=>{toast(fl.length+" documento(s) arquivado(s).");bibRefresh();})
 .catch(()=>toast("Este navegador recusou o arquivo."));}
function bibURL(r){if(!_urls[r.id])try{_urls[r.id]=URL.createObjectURL(r.blob);}catch(e){_urls[r.id]="";}return _urls[r.id];}
function bibRefresh(){const g=$("docgrid");if(!g)return;
 dbAll().then(list=>{list.sort((a,b)=>b.ts-a.ts);
  g.innerHTML=list.map(r=>`<div class="doc">
  <button type="button" class="dth" onclick="bibView(${r.id})" aria-label="abrir ${esc(r.name)}">${/image/.test(r.type)?`<img src="${bibURL(r)}" alt="">`:"⌸"}</button>
  <input type="text" value="${esc(r.name)}" aria-label="nome" onchange="bibRen(${r.id},this.value)">
  <input type="text" placeholder="nota…" value="${esc(r.note||"")}" aria-label="nota" onchange="bibNote(${r.id},this.value)">
  <div class="dbtns"><button type="button" class="btn mini" onclick="bibView(${r.id})">abrir</button>
  <button type="button" class="btn mini del" onclick="bibDel(${r.id})">excluir</button></div></div>`).join("")
  ||`<p class="hint">O arquivo do caso está vazio. Por enquanto.</p>`;})
 .catch(()=>{g.innerHTML=`<p class="hint">A Biblioteca não funciona neste navegador.</p>`;});}
function bibFind(id,cb){dbAll().then(l=>{const r=l.find(x=>x.id===id);if(r)cb(r);});}
function bibRen(id,v){bibFind(id,r=>{r.name=v;dbPut(r);});}
function bibNote(id,v){bibFind(id,r=>{r.note=v;dbPut(r);});}
function bibDel(id){if(!confirm("Excluir este documento do arquivo?"))return;dbDel(id).then(bibRefresh);}
function bibView(id){bibFind(id,r=>{const u=bibURL(r);
 modal(`<h3>${esc(r.name)}</h3>
 ${/image/.test(r.type)?`<img src="${u}" class="bib-img" alt="">`:`<iframe src="${u}" class="bib-pdf" title="${esc(r.name)}"></iframe>`}
 <div class="modal-pe"><a class="btn" href="${u}" download="${esc(r.name)}">baixar</a>
 <button type="button" class="btn" onclick="closeModal()">fechar</button></div>`);});}

/* ============ INVENTÁRIO (como estava, com a cara nova) ============ */
const GRID_COLS=6,GAP=2,CSZ=38;
const PIECE_COLORS=["#c9a227","#8dbb62","#7fb8a8","#c15a45","#7c8fb5","#c13a52","#b8b0a0","#8a7a5a"];
let editorColor=PIECE_COLORS[0],editorShape=[],selectedPiece=null,dragInfo=null,_invKey=false;
function gridRows(){return Math.max(4,Math.min(10,6+A("car")));}
function rInv(){
 $("mainview").innerHTML=`<div class="grade"><section class="panel c12"><h2>Mochila <small>arraste para posicionar · clique numa peça e tecle R para girar</small></h2>
 <div class="row"><div><label for="inv_rs">Dinheiro (R$)</label><input type="number" id="inv_rs" step="50" value="${S.dinheiro}" onchange="setNum('dinheiro',this.value);toast(fmtRS(S.dinheiro))"></div>
 <div><label for="inv_mj">Manejo</label><input type="text" id="inv_mj" value="${esc(S.manejo)}" placeholder="o que você sabe operar" oninput="setF('manejo',this.value)"></div></div>
 <div class="inv-top">
  <div class="inv-left">
   <p class="hint">Capacidade pela Carne: grade <b id="gi">${GRID_COLS} × ${gridRows()}</b>.</p>
   <div id="invGrid"></div>
   <div class="bagw"><label>Bolsa de espera (o que não cabe ou está fora da grade)</label><div class="bag" id="bag"></div></div>
  </div>
  <div class="inv-right"><div class="inv-novo">
   <h3>Criar item</h3>
   <label for="pieceName">Nome</label><input type="text" id="pieceName" placeholder="ex.: espingarda">
   <label>Cor</label><div class="swatches" id="swatches"></div>
   <label>Formato (clique nas células)</label><div class="shape-editor" id="shapeEd"></div>
   <button type="button" class="btn mini" onclick="clearShape()">limpar formato</button>
   <div class="row-b"><button type="button" class="btn gold" onclick="addPiece()">+ pôr na bolsa</button></div>
   <p class="hint">Formato livre: L, T, linha, quadrado. Cada célula ocupa 1 espaço da mochila. Depois arraste da bolsa para a grade.</p>
  </div></div>
 </div></section></div>`;
 buildSwatches();buildShapeEditor();renderGrid();renderBag();
 if(!_invKey){_invKey=true;document.addEventListener("keydown",e=>{
  if((e.key==="r"||e.key==="R")&&selectedPiece&&S.ui.tab==="inv"&&!/input|textarea/i.test(document.activeElement.tagName)){
   const p=selectedPiece,old=p.rot;p.rot=((p.rot||0)+1)%4;
   if(p._loc==="grid"&&!canPlace(p,p.row,p.col,p.id)){p.rot=old;toast("Não cabe girado aqui.");}
   save();renderGrid();renderBag();}});}}
function buildSwatches(){const b=$("swatches");if(!b)return;
 b.innerHTML=PIECE_COLORS.map(c=>`<button type="button" class="sw ${c===editorColor?"sel":""}" style="background:${c}" onclick="pickColor('${c}')" aria-label="cor ${c}"></button>`).join("");}
function pickColor(c){editorColor=c;buildSwatches();}
function buildShapeEditor(){if(!editorShape.length)editorShape=Array.from({length:5},()=>Array(5).fill(false));
 const ed=$("shapeEd");if(!ed)return;ed.innerHTML="";
 for(let r=0;r<5;r++)for(let c=0;c<5;c++){const d=document.createElement("div");
  d.className="sc"+(editorShape[r][c]?" on":"");
  d.onclick=()=>{editorShape[r][c]=!editorShape[r][c];buildShapeEditor();};ed.appendChild(d);}}
function clearShape(){editorShape=Array.from({length:5},()=>Array(5).fill(false));buildShapeEditor();}
function shapeCells(){const cells=[];
 for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(editorShape[r][c])cells.push([r,c]);
 if(!cells.length)return null;
 const mR=Math.min(...cells.map(x=>x[0])),mC=Math.min(...cells.map(x=>x[1]));
 return cells.map(([r,c])=>[r-mR,c-mC]);}
function addPiece(){const name=$("pieceName").value.trim()||"Item";const cells=shapeCells();
 if(!cells){toast("Desenhe um formato primeiro.");return;}
 S.inv.bag.push({id:S.inv.seq++,name,color:editorColor,shape:cells,rot:0});
 $("pieceName").value="";clearShape();save();renderBag();toast("Item criado na bolsa.");}
function rotateShape(cells){const mR=Math.max(...cells.map(x=>x[0]));
 const rot=cells.map(([r,c])=>[c,mR-r]);
 const nR=Math.min(...rot.map(x=>x[0])),nC=Math.min(...rot.map(x=>x[1]));
 return rot.map(([r,c])=>[r-nR,c-nC]);}
function shapeDims(cells){return[Math.max(...cells.map(x=>x[0]))+1,Math.max(...cells.map(x=>x[1]))+1];}
function effShape(p){let s=p.shape;for(let i=0;i<(((p.rot||0)%4)+4)%4;i++)s=rotateShape(s);return s;}
function renderGrid(){const rows=gridRows(),grid=$("invGrid");if(!grid)return;
 const gi=$("gi");if(gi)gi.textContent=GRID_COLS+" × "+rows;
 grid.style.gridTemplateColumns=`repeat(${GRID_COLS}, ${CSZ}px)`;grid.innerHTML="";
 for(let i=0;i<rows*GRID_COLS;i++){const c=document.createElement("div");c.className="cell";grid.appendChild(c);}
 const step=CSZ+GAP;
 S.inv.pieces.forEach(p=>{const s=effShape(p),[h,w]=shapeDims(s);
  const cont=document.createElement("div");cont.className="piece";
  cont.style.left=(2+p.col*step)+"px";cont.style.top=(2+p.row*step)+"px";
  cont.style.width=(w*CSZ+(w-1)*GAP)+"px";cont.style.height=(h*CSZ+(h-1)*GAP)+"px";
  cont.title=p.name+" (clique e tecle R para girar)";cont.dataset.id=p.id;
  s.forEach(([r,c])=>{const cd=document.createElement("div");
   cd.style.cssText=`position:absolute;left:${c*step}px;top:${r*step}px;width:${CSZ}px;height:${CSZ}px;background:${p.color};border:1px solid rgba(0,0,0,.45)`;
   cont.appendChild(cd);});
  const lbl=document.createElement("div");lbl.textContent=p.name;lbl.className="piece-n";
  cont.appendChild(lbl);
  makeDraggable(cont,p,"grid");cont.onclick=()=>{selectedPiece=p;};
  grid.appendChild(cont);});}
function makeDraggable(dom,p,loc){p._loc=loc;
 dom.addEventListener("pointerdown",ev=>{ev.preventDefault();selectedPiece=p;
  const grid=$("invGrid");if(!grid)return;const rect=grid.getBoundingClientRect();
  const cell=grid.querySelector(".cell");const cs=cell?cell.getBoundingClientRect().width:CSZ;
  dragInfo={p,dom,rect,step:cs+GAP};dom.classList.add("dragging");
  document.addEventListener("pointermove",onDrag);document.addEventListener("pointerup",endDrag);});}
function onDrag(ev){if(!dragInfo)return;const{dom}=dragInfo;
 dom.style.position="fixed";dom.style.left=(ev.clientX-15)+"px";dom.style.top=(ev.clientY-15)+"px";dom.style.zIndex=999;}
function endDrag(ev){document.removeEventListener("pointermove",onDrag);document.removeEventListener("pointerup",endDrag);
 if(!dragInfo)return;const{p,rect,step}=dragInfo;
 const col=Math.round((ev.clientX-rect.left-2)/step),row=Math.round((ev.clientY-rect.top-2)/step);
 dragInfo.dom.classList.remove("dragging");dragInfo=null;
 if(ev.clientX>=rect.left&&ev.clientX<=rect.right&&ev.clientY>=rect.top&&ev.clientY<=rect.bottom){
  if(canPlace(p,row,col,p.id)){S.inv.bag=S.inv.bag.filter(x=>x.id!==p.id);
   if(!S.inv.pieces.find(x=>x.id===p.id))S.inv.pieces.push(p);
   p.row=row;p.col=col;}else toast("Não cabe aí.");}
 else{S.inv.pieces=S.inv.pieces.filter(x=>x.id!==p.id);
  if(!S.inv.bag.find(x=>x.id===p.id))S.inv.bag.push(p);}
 save();renderGrid();renderBag();}
function canPlace(p,row,col,ignoreId){const rows=gridRows(),s=effShape(p),occ={};
 S.inv.pieces.forEach(o=>{if(o.id===ignoreId)return;effShape(o).forEach(([r,c])=>occ[(o.row+r)+","+(o.col+c)]=1);});
 for(const[r,c]of s){const rr=row+r,cc=col+c;
  if(rr<0||cc<0||rr>=rows||cc>=GRID_COLS)return false;
  if(occ[rr+","+cc])return false;}
 return true;}
function renderBag(){const bag=$("bag");if(!bag)return;bag.innerHTML="";
 S.inv.bag.forEach(p=>{const s=effShape(p),[h,w]=shapeDims(s);
  const d=document.createElement("div");d.className="bagpiece";
  d.style.width=Math.max(34,w*16)+"px";d.style.height=Math.max(20,h*16)+"px";
  d.style.background=p.color;d.textContent=p.name;d.title=p.name;
  makeDraggable(d,p,"bag");d.onclick=()=>{selectedPiece=p;};
  const wrap=document.createElement("div");wrap.className="bagw1";
  wrap.appendChild(d);
  const del=document.createElement("button");del.className="btn mini del";del.textContent="×";del.type="button";del.setAttribute("aria-label","apagar "+p.name);
  del.onclick=()=>{S.inv.bag=S.inv.bag.filter(x=>x.id!==p.id);save();renderBag();};
  wrap.appendChild(del);bag.appendChild(wrap);});}

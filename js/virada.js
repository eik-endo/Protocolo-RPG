/* Livro de Regras · a virada da página (StPageFlip 2.0.7, em js/biblioteca/page-flip.js).
   Partiu do ponto de partida testado de 12/11/2026: o filtro da borda, a folha que trava e a troca sem animação.
   Acrescenta: o clique na faixa da borda, a capa e a contracapa mais lentas, a página de início, o som e o destroi.

   Uso:
     var v = Virada.cria(elementoDescartavel, { largura, altura, paginas, paginaUnica, inicio,
                                                aoVirar: function (indice) {}, antesDeVirar: function (destino) {} });
     v.frente(); v.tras(); v.vaPara(12); v.frenteTravando(500); v.som(false); v.destroi();
   Com a capa (showCover), a página 0 fica sozinha à direita, e daí em diante as de índice ímpar ficam à esquerda.
   O elemento passado é removido pelo destroi (é o que a biblioteca faz): passe um elemento só para ela. */
(function (global) {
  'use strict';

  var FAIXA = 0.12;           // a faixa de fora de cada página onde o arrasto e o clique viram
  var TEMPO = 650;            // a virada, em milissegundos
  var TEMPO_CAPA = 1100;      // a capa e a contracapa, duras, viram mais devagar

  function menosMovimento() {
    return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* O som de papel usa um AudioContext só, para o livro todo. Criar um leva uns 100 ms, e na primeira virada
     isso virava um quadro longo. Ele nasce no primeiro toque ou tecla da pessoa (o navegador só deixa o som
     começar depois de um gesto): no clique, no pointerdown, antes do click que vira a folha. */
  var audio = null;
  function criaAudio() {
    if (!audio) audio = new (global.AudioContext || global.webkitAudioContext)();
    return audio;
  }
  function primeiroGesto() {
    global.removeEventListener('pointerdown', primeiroGesto, true);
    global.removeEventListener('keydown', primeiroGesto, true);
    if (menosMovimento()) return;
    try { criaAudio(); } catch (e) { /* sem áudio, o livro segue igual */ }
  }
  global.addEventListener('pointerdown', primeiroGesto, true);
  global.addEventListener('keydown', primeiroGesto, true);

  /* o estilo de cada página passa por aqui (ver "O estilo das páginas", em cria) */
  var descCss = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'cssText');
  var ESCONDIDA = 'display: none';
  var AQUECIDA = 'position: absolute; display: block; left: 0px; top: 0px; z-index: 0; visibility: hidden; pointer-events: none;';
  function vigia(pagina) {
    if (!pagina || pagina.__vigiada) return;
    pagina.__vigiada = true;
    var st = pagina.style, escrito = null, serial = null;
    Object.defineProperty(st, 'cssText', {
      configurable: true,
      get: function () { return descCss.get.call(st); },
      set: function (v) {
        if (v === ESCONDIDA && pagina.__aquecida) v = AQUECIDA;
        if (v === escrito && descCss.get.call(st) === serial) return;      // igual ao que já está: não escreve
        descCss.set.call(st, v); escrito = v; serial = descCss.get.call(st);
      }
    });
  }

  function cria(el, op) {
    var unica = !!op.paginaUnica;
    var pf = new global.St.PageFlip(el, {
      width: op.largura, height: op.altura, size: 'fixed',
      showCover: true, usePortrait: unica, startPage: op.inicio || 0,
      flippingTime: TEMPO, maxShadowOpacity: 0.5, drawShadow: true,
      showPageCorners: !unica && !menosMovimento(), mobileScrollSupport: false, useMouseEvents: true,
      disableFlipByClick: true, clickEventForward: true, swipeDistance: 30
    });
    pf.loadFromHTML(op.paginas);
    var ajustes = pf.getSettings();
    var total = op.paginas.length;

    /* O estilo das páginas. A cada quadro (parada ou virando), a biblioteca escreve style.cssText em todas as
       páginas: nas que não estão à vista, "display: none", de novo. Cada escrita obriga o navegador a
       recalcular o estilo da página, e eram 180 por quadro. Aqui:
       - a escrita igual à que já está na página é pulada;
       - as páginas das duplas vizinhas ficam montadas de antemão (aquecidas): no lugar de "display: none"
         elas ficam escondidas com visibility, e com o layout feito. Assim, quando a folha começa a virar,
         a página que aparece já está pronta, e o quadro não tem de montar duas páginas grandes de uma vez.
       O aquecimento é uma página por quadro, só com a folha parada. */
    var aquecidas = new Set();
    function registra(lista) {
      aquecidas.forEach(function (p) { p.__aquecida = false; }); aquecidas = new Set();
      // a página nova entra escondida: sem isso, ela ficava à mostra (e era montada) até a biblioteca escondê-la
      // no quadro seguinte; as da dupla à vista a própria biblioteca desenha nesse quadro, antes de pintar
      lista.forEach(function (p) { var nova = !p.__vigiada; vigia(p); p.__aquecida = false; if (nova) p.style.cssText = ESCONDIDA; });
    }
    registra(op.paginas);
    /* as páginas que ficam aquecidas: a dupla à vista, a anterior e a seguinte */
    function vizinhas() {
      var i = pf.getCurrentPageIndex(), de, ate;
      if (unica) { de = i - 2; ate = i + 2; }
      else { var e = i === 0 ? 0 : (i % 2 === 1 ? i : i - 1); de = e - 2; ate = e + 3; }
      var l = []; for (var k = Math.max(0, de); k <= Math.min(total - 1, ate); k++) l.push(k);
      return l;
    }
    var aquecendo = false;
    function aquece() {
      if (aquecendo) return;
      aquecendo = true;
      global.requestAnimationFrame(function passo() {
        aquecendo = false;
        if (pf.getState && pf.getState() !== 'read') return;              // virando: espera a folha parar (o flip avisa)
        var lista = op.paginasAtuais || [], quer = new Set(vizinhas().map(function (k) { return lista[k]; }));
        // a que saiu de perto volta a display:none (barato); a que chegou perto é montada, uma por quadro
        aquecidas.forEach(function (p) { if (!quer.has(p)) { aquecidas.delete(p); p.__aquecida = false; if (descCss.get.call(p.style).indexOf('visibility: hidden') >= 0) p.style.cssText = ESCONDIDA; } });
        var nova = null;
        quer.forEach(function (p) { if (!nova && p && !aquecidas.has(p)) nova = p; });
        if (!nova) return;
        aquecidas.add(nova); nova.__aquecida = true;
        if (descCss.get.call(nova.style).indexOf('display: none') >= 0) nova.style.cssText = ESCONDIDA;   // vira AQUECIDA
        aquece();
      });
    }
    op.paginasAtuais = op.paginas;

    /* em que página caiu o ponteiro: devolve 'esq', 'dir' ou null (fora da faixa) */
    function faixaDo(e) {
      var q = el.getBoundingClientRect();
      var r = pf.getBoundsRect();
      var x = e.clientX - q.left - r.left;
      var borda = r.pageWidth * FAIXA;
      if (x < borda && x >= -4) return 'esq';
      if (x > r.width - borda && x <= r.width + 4) return 'dir';
      return null;
    }

    /* O filtro da borda. Sem ele, apertar o mouse em qualquer ponto da página começa uma virada e impede
       selecionar texto. O mousedown nunca chega direto à biblioteca (fase de captura): fora da faixa, e num link,
       ele é só do texto; na faixa, ele espera. Se o mouse andar, é um arrasto, e o mousedown é repassado à
       biblioteca no ponto onde começou, para a folha seguir o mouse. Se não andar, é um clique, e quem vira é
       frente() ou tras(): assim o clique no canto também respeita o menos movimento, a capa lenta e o efeito 2. */
    var apertou = null, repassando = false, travando = false;
    el.addEventListener('mousedown', function (e) {
      if (repassando) return;                                    // o mousedown repassado vai para a biblioteca
      e.stopPropagation();
      apertou = null;
      if (travando || e.button !== 0) return;
      var alvo = e.target;
      if (alvo.closest && alvo.closest('a, button, input')) return;
      var lado = faixaDo(e);
      if (!lado) return;
      apertou = { x: e.clientX, y: e.clientY, lado: lado, alvo: alvo, arrasto: false };
      e.preventDefault();                                        // na faixa, o arrasto vira a folha, não seleciona
    }, true);
    function aoMover(e) {
      if (travando) { e.stopPropagation(); return; }             // a folha que trava não segue o mouse
      var a = apertou;
      if (!a || a.arrasto || !(e.buttons & 1)) return;
      if (Math.abs(e.clientX - a.x) < 6 && Math.abs(e.clientY - a.y) < 6) return;
      if (pf.getState && ['read', 'fold_corner'].indexOf(pf.getState()) < 0) { apertou = null; return; }
      a.arrasto = true;
      repassando = true;
      try { a.alvo.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: a.x, clientY: a.y, button: 0, buttons: 1 })); }
      finally { repassando = false; }
    }
    function aoSoltar(e) { if (travando) e.stopPropagation(); }
    global.addEventListener('mousemove', aoMover, true);
    global.addEventListener('mouseup', aoSoltar, true);
    /* o clique na faixa vira (a biblioteca não vira no clique), e a seleção de texto não */
    el.addEventListener('click', function (e) {
      var a = apertou; apertou = null;
      if (!a || a.arrasto || travando) return;
      if (Math.abs(e.clientX - a.x) > 5 || Math.abs(e.clientY - a.y) > 5) return;
      var sel = global.getSelection && global.getSelection();
      if (sel && !sel.isCollapsed) return;
      if (e.target.closest && e.target.closest('a, button, input')) return;
      if (unica) { if (a.lado === 'dir') frente(); else tras(); return; }
      if (a.lado === 'dir') frente(); else tras();
    });

    /* Na página única, o deslizar do dedo é tratado aqui: a biblioteca, nesse modo, lê o lado do toque
       como se a página estivesse na metade direita do bloco, e vira para trás quando devia ir para a frente. */
    if (unica) {
      var toque = null;
      el.addEventListener('touchstart', function (e) {
        e.stopPropagation();
        var t = e.changedTouches[0]; toque = { x: t.clientX, y: t.clientY, t: Date.now() };
      }, true);
      el.addEventListener('touchmove', function (e) { e.stopPropagation(); }, true);
      el.addEventListener('touchend', function (e) {
        e.stopPropagation();
        if (!toque) return;
        var t = e.changedTouches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y;
        toque = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (dx < 0) frente(); else tras(); }
      }, true);
    }

    var somLigado = true, arrastando = false;
    function tocaPapel() {
      if (!somLigado || menosMovimento()) return;
      try {
        var ctx = criaAudio();
        if (ctx.state === 'suspended') ctx.resume();
        var dur = 0.18, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) { var t = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) * (1 - t); }
        var src = ctx.createBufferSource(); src.buffer = buf;
        var filtro = ctx.createBiquadFilter(); filtro.type = 'bandpass'; filtro.frequency.value = 3200; filtro.Q.value = 0.7;
        var ganho = ctx.createGain(); ganho.gain.value = 0.06;
        src.connect(filtro); filtro.connect(ganho); ganho.connect(ctx.destination); src.start();
      } catch (erro) { /* sem áudio, o livro segue igual */ }
    }

    pf.on('flip', function (e) { ajustes.flippingTime = TEMPO; if (op.aoVirar) op.aoVirar(e.data); });
    pf.on('changeState', function (e) {
      if (e.data === 'user_fold' || e.data === 'fold_corner') arrastando = true;
      if (e.data === 'flipping') tocaPapel();
      if (e.data === 'read') { arrastando = false; ajustes.flippingTime = TEMPO; aquece(); }
    });

    function atual() { return pf.getCurrentPageIndex(); }
    /* a troca sem animação nem sempre avisa: avisa aqui (aoVirar pode ser chamado duas vezes) */
    function avisa() { aquece(); if (op.aoVirar) global.setTimeout(function () { op.aoVirar(atual()); }, 0); }
    function totalAgora() { return pf.getPageCount(); }
    /* a capa e a contracapa: a folha dura que vira é a primeira ou a última */
    function tempoPara(paraFrente) {
      var i = atual();
      var capa = paraFrente ? i === 0 || (!unica && i >= total - 3 && total % 2 === 0 && destinoFrente() === total - 1)
                            : i === total - 1 || (!unica && i <= 2);
      ajustes.flippingTime = capa ? TEMPO_CAPA : TEMPO;
    }
    function destinoFrente() {
      var i = atual();
      if (unica) return Math.min(total - 1, i + 1);
      if (i === 0) return 1;
      var e = i % 2 === 1 ? i : i - 1;
      return Math.min(total - 1, e + 2);
    }
    function destinoTras() {
      var i = atual();
      if (unica) return Math.max(0, i - 1);
      var e = i % 2 === 1 ? i : i - 1;
      return Math.max(0, e - 2);
    }

    function livre() { return !travando && (!pf.getState || ['read', 'fold_corner'].indexOf(pf.getState()) >= 0); }
    function frente() {
      if (!livre()) return;
      if (destinoFrente() === atual()) return;
      if (menosMovimento()) { pf.turnToNextPage(); avisa(); return; }
      var trava = op.antesDeVirar && op.antesDeVirar(destinoFrente());
      if (trava && trava.espera && !unica) { frenteTravando(trava.espera); return; }
      tempoPara(true);
      pf.flipNext();
    }
    function tras() {
      if (!livre()) return;
      if (atual() === 0) return;
      // na página única, a biblioteca não vira para trás com animação (flipPrev não faz nada): troca direto,
      // e sem som, que é só da virada animada
      if (menosMovimento() || unica) { pf.turnToPrevPage(); avisa(); return; }
      tempoPara(false);
      pf.flipPrev();
    }

    /* A folha que trava: começa a virar para a frente, para no meio por "espera" milissegundos e termina.
       Devolve uma Promise que resolve quando a virada acaba. Só no livro aberto, e só com movimento. */
    function frenteTravando(espera) {
      if (menosMovimento() || pf.getOrientation() !== 'landscape') { pf.flipNext(); return Promise.resolve(); }
      var q = el.getBoundingClientRect(), r = pf.getBoundsRect();
      var X = function (f) { return q.left + r.left + r.pageWidth * f; };
      var y = q.top + r.top + r.height * 0.8;
      var quadro = function () { return new Promise(function (ok) { global.requestAnimationFrame(ok); }); };
      var anda = function (de, ate, passos) {
        var p = Promise.resolve();
        for (var i = 1; i <= passos; i++) (function (i) {
          p = p.then(function () { pf.userMove({ x: X(de + (ate - de) * i / passos), y: y - 10 }, false); return quadro(); });
        })(i);
        return p;
      };
      // enquanto trava, nada do mouse nem das teclas chega à folha (um clique no meio a deixava presa)
      travando = true; apertou = null;
      pf.startUserTouch({ x: X(1.99), y: y });
      tocaPapel();
      return anda(1.99, 1.05, 18)
        .then(function () { return new Promise(function (ok) { global.setTimeout(ok, espera || 500); }); })
        .then(function () { return anda(1.05, 0.3, 14); })
        .then(function () { pf.userStop({ x: X(0.3), y: y - 10 }); return new Promise(function (ok) { global.setTimeout(ok, TEMPO + 100); }); })
        .then(function () { travando = false; }, function () { travando = false; });
    }

    aquece();
    return {
      biblioteca: pf,
      frente: frente,
      tras: tras,
      frenteTravando: frenteTravando,
      vaPara: function (indice) { pf.turnToPage(Math.max(0, Math.min(total - 1, indice))); aquece(); },   // sem animação: links, sumário, abas, busca
      troca: function (paginas) {
        var i = pf.getCurrentPageIndex();
        registra(paginas); op.paginasAtuais = paginas;
        pf.updateFromHtml(paginas); total = paginas.length;
        if (pf.getCurrentPageIndex() !== i) pf.turnToPage(i);
        aquece();
      },
      pagina: function () { return pf.getCurrentPageIndex(); },
      total: function () { return pf.getPageCount(); },
      arrastando: function () { return arrastando; },
      ocupada: function () { return travando || ['read', 'fold_corner'].indexOf(pf.getState()) < 0; },
      som: function (ligado) { if (typeof ligado === 'boolean') somLigado = ligado; return somLigado; },
      destroi: function () {
        global.removeEventListener('mousemove', aoMover, true); global.removeEventListener('mouseup', aoSoltar, true);
        try { pf.destroy(); } catch (e) { if (el.parentNode) el.parentNode.removeChild(el); } }
    };
  }

  global.Virada = { cria: cria, FAIXA: FAIXA, TEMPO: TEMPO };
})(window);

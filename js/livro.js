/* Livro de Regras · as páginas, o sumário, a busca e a navegação (passada da cara nova).
   O HTML traz o livro inteiro, em ordem, dentro de #caixa-livro: sem JavaScript, ele se lê corrido.
   Este arquivo divide esse texto em páginas, medindo os blocos em ordem, e entrega as páginas à virada (virada.js).
   As páginas são cópias: o texto de origem fica onde está, escondido no modo de páginas, e é ele que se imprime.
   Nas cópias, os id viram data-id, para não repetir os id do texto de origem. */
(function livroDeRegras() {
  'use strict';

  /* As fotos que ocupam o espaço que sobra no fim de uma página. Vazia hoje: quando houver arquivos em
     imagens/livro/fotos/, ponha aqui os caminhos ('../imagens/livro/fotos/nome.webp'), na ordem do livro. */
  var FOTOS_DE_RESPIRO = [];

  var CHAVE = 'protocolo-livro-de-regras-v2';
  var BARRA = 46, FOLGA = 34;

  var raiz = document.documentElement;
  var fonte = document.getElementById('caixa-livro');
  var corrido = document.getElementById('corrido');
  var mesa = document.getElementById('mesa');
  var livroEl = document.getElementById('livro');
  var bloco = document.getElementById('bloco');
  var folhas = document.getElementById('folhas');
  var barra = document.getElementById('barra');
  var folio = document.getElementById('folio-barra');
  var painel = document.getElementById('painel');
  var busca = document.getElementById('busca');
  var resultados = document.getElementById('resultados');
  var painelSum = document.getElementById('painel-sumario');
  var btVoltar = document.getElementById('bt-voltar');
  var btModo = document.getElementById('bt-modo');
  var btSom = document.getElementById('bt-som');
  var btAnt = document.getElementById('ant');
  var btProx = document.getElementById('prox');

  function guarda(fn) { try { return fn(); } catch (e) { return null; } }
  function le() { return guarda(function () { return JSON.parse(localStorage.getItem(CHAVE)) || {}; }) || {}; }
  function grava(o) { guarda(function () { var v = le(); for (var k in o) v[k] = o[k]; localStorage.setItem(CHAVE, JSON.stringify(v)); }); }
  function menosMovimento() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }

  /* ================================================================== */
  /* a geometria                                                        */
  /* ================================================================== */
  var geo = null;
  function geometria() {
    var W = window.innerWidth, H = window.innerHeight;
    var unica = W < 1000;
    var h, w, f;
    if (unica) {
      // página única: uma página do tamanho da tela; os pôsteres encolhem para caber na largura
      w = W; h = Math.max(300, H - BARRA);
      f = Math.min(w / 820, h / 1080);
    } else {
      h = Math.min(1080, H - BARRA - FOLGA);
      w = Math.floor(h * 820 / 1080);
      var maxW = Math.floor((W - 110 - 120) / 2);
      if (w > maxW) { w = maxW; h = Math.floor(w * 1080 / 820); }
      h = Math.max(h, 300); w = Math.max(w, 228);
      f = h / 1080;
    }
    var mx = Math.max(28, Math.round(56 * f));
    if (unica) mx = Math.max(28, Math.min(mx, Math.round(w * 0.06)));   // os lados nunca abaixo de 28px
    if (unica && w - 2 * mx > 640) mx = Math.floor((w - 640) / 2);      // a página única larga: o texto em uns 640px, como no corrido
    var tarja = Math.max(20, Math.round(26 * f));
    var mt = Math.max(Math.round(76 * f), Math.round(30 * f) + tarja + 14);
    var mb = Math.max(Math.round(62 * f), 44);
    var g = { W: W, H: H, unica: unica, w: w, h: h, f: f, mx: mx, mt: mt, mb: mb, ch: h - mt - mb, cw: w - 2 * mx };
    g.colunas = !unica && g.cw >= 480;
    g.chave = [w, h, unica, g.colunas].join('x');
    return g;
  }
  function aplicaGeometria(alvo, g) {
    var s = alvo.style;
    s.setProperty('--f', g.f.toFixed(5));
    s.setProperty('--pw', g.w + 'px');
    s.setProperty('--ph', g.h + 'px');
    s.setProperty('--mx', g.mx + 'px');
    s.setProperty('--mt', g.mt + 'px');
    s.setProperty('--ch', g.ch + 'px');
    alvo.classList.toggle('unica', g.unica);
    alvo.classList.toggle('uma-coluna', !g.colunas);
    alvo.classList.toggle('estreita', g.cw / (g.colunas ? 2 : 1) < 360);   // coluna estreita: o selo encolhe para 96px
  }

  /* ================================================================== */
  /* os blocos do texto                                                 */
  /* ================================================================== */
  function ehTituloP(el) {
    if (el.tagName !== 'P') return false;
    if (el.classList.contains('rotulo-linha') || el.classList.contains('sum-parte') || el.classList.contains('sum-cap')) return true;
    // o parágrafo que é só o rótulo ("Na mesa.") também conta como título
    var rot = el.querySelector(':scope > .rotulo');
    if (rot && el.textContent.trim() === rot.textContent.trim()) return true;
    if (el.className && !/^\s*$/.test(el.className)) return false;
    var els = el.children;
    if (els.length !== 1 || els[0].tagName !== 'STRONG') return false;
    return el.textContent.trim() === els[0].textContent.trim();
  }
  function ehTitulo(el) { return /^H[2-5]$/.test(el.tagName) || ehTituloP(el); }
  function ehApoio(el) { return el.tagName === 'P' && (el.classList.contains('epigrafe') || el.classList.contains('origem')); }
  function ehLargo(el) {
    if (/^H[23]$/.test(el.tagName)) return true;
    if (el.classList.contains('regra') || el.classList.contains('tabela') || el.classList.contains('caixa-sintonizador') || el.classList.contains('selos-fila')) return true;
    return false;
  }

  /* a lista de itens, em ordem: páginas especiais, manchetes e unidades (um título anda com o primeiro bloco dele) */
  var itens = null;
  function montaItens() {
    var crus = [];
    var filhos = fonte.children, i, j;
    var capAtual = '', numCap = 0, emCombate = false, limpa = false;
    var nb = 0;
    for (i = 0; i < filhos.length; i++) {
      var el = filhos[i];
      if (el.classList.contains('sumario') && el.tagName === 'DIV') {
        for (j = 0; j < el.children.length; j++) crus.push({ el: el.children[j], sumario: true });
        continue;
      }
      crus.push({ el: el });
    }
    var lista = [];
    for (i = 0; i < crus.length; i++) {
      var c = crus[i], e = c.el;
      e.setAttribute('data-b', String(nb++));
      if (e.id === 'regra-12') emCombate = true;
      if (e.id === 'condicoes') emCombate = false;
      if (e.tagName === 'SECTION') {
        if (e.classList.contains('abertura')) { capAtual = e.getAttribute('data-cap'); numCap = +e.getAttribute('data-capitulo'); limpa = false; }
        else if (e.classList.contains('folha-parte')) { numCap = 0; }
        lista.push({ tipo: 'especial', el: e, sub: e.classList.contains('capa') ? 'capa' : e.classList.contains('contracapa') ? 'contracapa' : e.classList.contains('folha-parte') ? 'parte' : (e.classList.contains('esq') ? 'abertura-esq' : 'abertura-dir'), cap: capAtual, num: numCap });
        continue;
      }
      if (e.tagName === 'H2') {
        capAtual = e.getAttribute('data-cap') || e.textContent.trim();
        if (e.id === 'glossario' || e.id === 'tabelas') limpa = true;
        if (e.id === 'sumario' || e.id === 'abertura') { limpa = false; numCap = 0; }
      }
      c.largo = ehLargo(e) || (ehApoio(e) && lista.length && lista[lista.length - 1].largoFim);
      c.titulo = ehTitulo(e);
      c.apoio = ehApoio(e);
      c.combate = emCombate;
      var it = { tipo: e.tagName === 'H2' ? 'manchete' : 'unidade', blocos: [c], cap: capAtual, num: numCap, limpa: limpa, largoFim: c.largo };
      // o título junta os apoios (epígrafe, origem), os títulos seguidos e o primeiro bloco
      if (c.titulo) {
        while (i + 1 < crus.length && crus[i + 1].el.tagName !== 'SECTION' && crus[i + 1].el.tagName !== 'H2') {
          var p = crus[i + 1], pe = p.el;
          pe.setAttribute('data-b', String(nb++));
          if (pe.id === 'regra-12') emCombate = true;
          if (pe.id === 'condicoes') emCombate = false;
          p.apoio = ehApoio(pe);
          p.largo = ehLargo(pe) || (p.apoio && it.blocos[it.blocos.length - 1].largo);
          p.titulo = ehTitulo(pe);
          p.combate = emCombate;
          it.blocos.push(p); i++;
          if (p.apoio || p.titulo) continue;
          break;
        }
      }
      if (it.blocos.some(function (x) { return x.el.classList.contains('regra-titulo'); })) it.regra = true;
      lista.push(it);
    }
    // onde acaba cada regra: até o próximo título de matéria (h2, h3, página especial)
    for (i = 0; i < lista.length; i++) {
      if (!lista[i].regra) continue;
      for (j = i + 1; j < lista.length; j++) {
        var x = lista[j];
        if (x.tipo !== 'unidade') break;
        var t = x.blocos[0].el.tagName;
        if (t === 'H3') break;
      }
      lista[i].fimRegra = j - 1;
    }
    return lista;
  }

  /* ================================================================== */
  /* a divisão em páginas                                               */
  /* ================================================================== */
  var estudio = null;
  var est = null;

  function criaEstudio() {
    if (estudio) estudio.remove();
    estudio = document.createElement('div');
    estudio.id = 'estudio';
    estudio.setAttribute('aria-hidden', 'true');
    estudio.style.cssText = 'position:absolute;left:-20000px;top:0;visibility:hidden;pointer-events:none';
    aplicaGeometria(estudio, geo);
    document.body.appendChild(estudio);
  }

  /* ---------- as alturas, lidas de uma vez ----------
     Antes de dividir, todos os blocos são postos de uma vez no estúdio, cada um na largura em que vai ficar
     (a da coluna ou a da página), e as alturas são lidas numa passada só: um layout para o livro inteiro.
     Com elas, poe() sabe quando um bloco cabe com certeza: o que já estava medido na página, mais tudo o que
     entrou depois, mais o bloco novo (com as margens inteiras e uma folga), ainda abaixo da altura da página.
     Aí o bloco entra sem medir; perto do pé da página, mede de verdade, como antes, e as decisões de corte
     são as mesmas. As medidas ficam guardadas por geometria (o tamanho da página e as colunas). */
  var FOLGA_BLOCO = 6, LOTE = 120;
  var medidas = {}, alturas = null;
  function medidasDe(chave) { return medidas[chave] || (medidas[chave] = { limite: {}, caixa: {}, ate: -1 }); }
  function medeAlturas() { alturas = medidasDe(geo.chave); validaGuardadas(); }
  /* mede os blocos dos itens seguintes, até o item "ate" e uns LOTE blocos, num layout só (uma tarefa curta) */
  function medeLote(ate) {
    var a = alturas.ate + 1;
    if (a > ate || a >= itens.length) return;
    var pg = document.createElement('section'); pg.className = 'pagina comum dir';
    var c = document.createElement('div'); c.className = 'conteudo'; c.style.height = 'auto';
    var larga = document.createElement('div');
    var fx = document.createElement('div'); fx.className = 'faixa';
    var col = document.createElement('div'); col.className = 'colunas';
    col.style.columnCount = '1'; col.style.width = (geo.colunas ? (geo.cw - 26) / 2 : geo.cw) + 'px';
    fx.appendChild(col); c.appendChild(larga); c.appendChild(fx); pg.appendChild(c);
    var lista = [], k = a, n = 0;
    for (; k < itens.length && (k <= ate || n < LOTE); k++) {
      var it = itens[k];
      if (it.tipo === 'especial') continue;
      for (var j = 0; j < it.blocos.length; j++) {
        var bl = it.blocos[j], cp = copia(bl.el);
        (bl.largo ? larga : col).appendChild(cp);
        lista.push(bl.el.getAttribute('data-b'), cp); n++;
      }
    }
    estudio.appendChild(pg);
    for (var i = 0; i < lista.length; i += 2) {          // só leitura: um layout para o lote inteiro
      var e = lista[i + 1], r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      alturas.caixa[lista[i]] = Math.round(r.height * 100) / 100;
      alturas.limite[lista[i]] = Math.ceil(r.height + Math.max(0, parseFloat(cs.marginTop) || 0) + Math.max(0, parseFloat(cs.marginBottom) || 0)) + FOLGA_BLOCO;
      if (e.classList.contains('tabela')) {
        var cab = e.querySelector('thead'), trs = e.querySelectorAll('tbody > tr'), hs = [];
        for (var q = 0; q < trs.length; q++) hs.push(Math.round(trs[q].getBoundingClientRect().height * 10) / 10);
        (alturas.linhas || (alturas.linhas = {}))[lista[i]] = { cab: cab ? cab.getBoundingClientRect().height : 0, l: hs };
      }
    }
    pg.remove();
    alturas.ate = k - 1;
  }
  /* As medidas ficam guardadas no navegador, por geometria, para a próxima visita e para a volta a um tamanho
     já visto. Valem só para o mesmo livro (a assinatura do texto) e só se uma amostra medida de novo bater:
     um CSS ou uma letra diferente muda as alturas, e aí o livro mede tudo outra vez. */
  var CHAVE_MEDIDAS = 'protocolo-livro-de-regras-medidas-v1', assinatura = null, guardadasLidas = false, validadas = {};
  function assinaLivro() {
    if (assinatura) return assinatura;
    var t = fonte.innerHTML, h = 2166136261;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    // o código deste arquivo entra na assinatura: mudou o jeito de paginar, nada guardado vale
    var c = livroDeRegras.toString();
    for (i = 0; i < c.length; i++) { h ^= c.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (assinatura = (h >>> 0).toString(36) + '.' + t.length + '.' + c.length);
  }
  function leGuardadas() {
    if (guardadasLidas) return;
    guardadasLidas = true;
    var g = guarda(function () { return JSON.parse(localStorage.getItem(CHAVE_MEDIDAS)); });
    if (!g || g.assinatura !== assinaLivro() || !g.porChave) return;
    for (var ch in g.porChave) if (!medidas[ch]) { medidas[ch] = g.porChave[ch]; medidas[ch].guardada = true; }
  }
  function validaGuardadas() {
    if (!alturas.guardada || validadas[geo.chave]) return;
    validadas[geo.chave] = true;
    // a amostra: um bloco de cada vinte e poucos itens, medidos de novo num layout só
    var amostra = [], pg = document.createElement('section'); pg.className = 'pagina comum dir';
    var c = document.createElement('div'); c.className = 'conteudo'; c.style.height = 'auto';
    var larga = document.createElement('div'), fx = document.createElement('div'), col = document.createElement('div');
    fx.className = 'faixa'; col.className = 'colunas'; col.style.columnCount = '1'; col.style.width = (geo.colunas ? (geo.cw - 26) / 2 : geo.cw) + 'px';
    fx.appendChild(col); c.appendChild(larga); c.appendChild(fx); pg.appendChild(c);
    for (var k = 3; k < itens.length; k += 23) {
      var it = itens[k]; if (it.tipo === 'especial') continue;
      var bl = it.blocos[0], cp = copia(bl.el); (bl.largo ? larga : col).appendChild(cp);
      amostra.push(bl.el.getAttribute('data-b'), cp);
    }
    estudio.appendChild(pg);
    var bate = true;
    for (var i = 0; i < amostra.length && bate; i += 2) {
      // a caixa e a altura com as margens (uma margem mudada no CSS não muda a caixa)
      var e = amostra[i + 1], r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      var lim = Math.ceil(r.height + Math.max(0, parseFloat(cs.marginTop) || 0) + Math.max(0, parseFloat(cs.marginBottom) || 0)) + FOLGA_BLOCO;
      if (alturas.caixa[amostra[i]] == null || Math.abs(alturas.caixa[amostra[i]] - r.height) > 0.6 || alturas.limite[amostra[i]] !== lim) bate = false;
    }
    pg.remove();
    if (!bate) { delete medidas[geo.chave]; alturas = medidasDe(geo.chave); }
    else alturas.guardada = false;
  }
  function gravaMedidas() {
    if (!alturas || alturas.ate < itens.length - 1) return;
    guarda(function () {
      var g = JSON.parse(localStorage.getItem(CHAVE_MEDIDAS) || 'null');
      if (!g || g.assinatura !== assinaLivro()) g = { assinatura: assinaLivro(), porChave: {}, ordem: [] };
      g.ordem = (g.ordem || []).filter(function (x) { return x !== geo.chave; }).concat(geo.chave).slice(-3);
      var pc = {}; g.ordem.forEach(function (x) { var m = x === geo.chave ? alturas : (g.porChave[x] || medidas[x]); if (m) pc[x] = { limite: m.limite, caixa: m.caixa, linhas: m.linhas, ate: m.ate }; });
      g.porChave = pc;
      localStorage.setItem(CHAVE_MEDIDAS, JSON.stringify(g));
    });
  }
  /* a altura estimada de uma tabela ou de um pedaço dela: o cabeçalho mais as linhas que ele tem
     (__linhaIni guarda onde o pedaço começa na tabela inteira) */
  function estimaTabela(no) {
    if (!alturas || !alturas.linhas || !no.classList || !no.classList.contains('tabela')) return null;
    var info = alturas.linhas[no.getAttribute('data-b')];
    if (!info) return null;
    var ini = no.__linhaIni || 0, n = no.querySelectorAll('tbody > tr').length, h = info.cab;
    for (var k = ini; k < ini + n && k < info.l.length; k++) h += info.l[k];
    return h;
  }
  /* ---------- as páginas prontas, guardadas para a próxima visita ----------
     Depois de dividir o livro, as páginas do tamanho em uso ficam guardadas (comprimidas) no navegador. Na
     visita seguinte, com a janela do mesmo tamanho, o livro abre com elas, sem medir nem dividir. Só valem
     com a mesma assinatura (o texto do livro e o código deste arquivo) e se a amostra de alturas medida de
     novo bater (validaGuardadas): um CSS ou uma letra diferente, e o livro divide tudo outra vez. */
  var CHAVE_PAGINAS = 'protocolo-livro-de-regras-paginas-v1';
  var podeComprimir = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  function limpaParaGuardar(p) {
    var c = p.cloneNode(true);
    c.removeAttribute('style');
    c.querySelectorAll('.efeito-escuro, .efeito-isqueiro, .efeito-flash').forEach(function (x) { x.remove(); });
    c.querySelectorAll('mark.busca').forEach(function (m) { m.replaceWith(document.createTextNode(m.textContent)); });
    c.querySelectorAll('.pisca, .descendo, .borrado, .nitido').forEach(function (x) { x.classList.remove('pisca', 'descendo', 'borrado', 'nitido'); });
    c.querySelectorAll('img[src]').forEach(function (im) { im.setAttribute('data-src', im.getAttribute('src')); im.removeAttribute('src'); });
    return c.outerHTML;
  }
  function gravaPaginas(chave, lista) {
    if (!podeComprimir) return;
    var html;
    try { html = lista.map(limpaParaGuardar).join(''); } catch (e) { return; }
    new Response(new Blob([html]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf), bin = '';
      for (var i = 0; i < b.length; i += 8192) bin += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      guarda(function () { localStorage.setItem(CHAVE_PAGINAS, JSON.stringify({ assinatura: assinaLivro(), chave: chave, z: btoa(bin) })); });
    }, function () {});
  }
  /* devolve uma promessa com as páginas guardadas deste tamanho, ou null */
  function leGuardadasPaginas() {
    if (!podeComprimir) return null;
    var g = guarda(function () { return JSON.parse(localStorage.getItem(CHAVE_PAGINAS)); });
    if (!g || g.chave !== geo.chave || g.assinatura !== assinaLivro() || !g.z) return null;
    leGuardadas(); medeAlturas();                       // a amostra de alturas confere o CSS e as letras
    if (!medidas[geo.chave] || medidas[geo.chave].ate < itens.length - 1) return null;
    var bin = guarda(function () { return atob(g.z); });
    if (!bin) return null;
    var b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function (html) {
      var t = document.createElement('template'); t.innerHTML = html;
      var l = [].slice.call(t.content.children);
      return l.length > 2 && l[l.length - 1].getAttribute('data-especial') === 'contracapa' ? l : null;
    }, function () { return null; });
  }

  function alturaLimite(no) { return no.__inteiro && alturas ? alturas.limite[no.getAttribute('data-b')] : null; }

  function ladoDe(i) { return geo.unica ? (i % 2 === 0 ? 'dir' : 'esq') : (i % 2 === 1 ? 'esq' : 'dir'); }

  function semIds(el) {
    if (el.id) { el.setAttribute('data-id', el.id); el.removeAttribute('id'); }
    var l = el.querySelectorAll('[id]');
    for (var i = 0; i < l.length; i++) { var x = l[i]; if (x.closest('svg')) continue; x.setAttribute('data-id', x.id); x.removeAttribute('id'); }
    // os id de dentro dos SVG em linha ganham um sufixo, e as referências também
    var svgs = el.querySelectorAll('svg [id]');
    if (svgs.length) {
      var mapa = {};
      for (i = 0; i < svgs.length; i++) { mapa[svgs[i].id] = svgs[i].id + '-p'; svgs[i].id = mapa[svgs[i].id]; }
      var todos = el.querySelectorAll('svg *');
      for (i = 0; i < todos.length; i++) {
        var at = todos[i].attributes;
        for (var k = 0; k < at.length; k++) {
          var v = at[k].value;
          if (v.indexOf('url(#') >= 0 || (at[k].name === 'href' || at[k].name === 'xlink:href') && v.charAt(0) === '#') {
            var nv = v.replace(/url\(#([^)]+)\)/g, function (m, id) { return mapa[id] ? 'url(#' + mapa[id] + ')' : m; });
            if (v.charAt(0) === '#' && mapa[v.slice(1)]) nv = '#' + mapa[v.slice(1)];
            if (nv !== v) todos[i].setAttribute(at[k].name, nv);
          }
        }
      }
    }
    return el;
  }
  function copia(el) {
    var c = semIds(el.cloneNode(true));
    if (c.tagName === 'P' && ehTituloP(el)) c.classList.add('titulo-p');
    c.__inteiro = true;          // a cópia do bloco inteiro (os pedaços de um bloco partido não têm a marca)
    return c;
  }
  /* As imagens só carregam perto da vista. Com o JavaScript, o src de cada imagem do texto de origem vai para
     data-src antes de qualquer cópia (clonar uma imagem com src já começa a carregar, mesmo fora do documento).
     Nas páginas, o src volta quando a página chega perto da vista (preCarrega); no corrido, volta com o
     loading="lazy" do HTML. Sem isso, medir as páginas puxava a arte de todos os capítulos na primeira carga.
     As medidas não dependem da imagem: selos, papéis e artes têm o tamanho no CSS. */
  function adiaImagens(c) {
    var l = c.querySelectorAll('img[src]');
    for (var i = 0; i < l.length; i++) { l[i].setAttribute('data-src', l[i].getAttribute('src')); l[i].removeAttribute('src'); }
  }
  function soltaImagens(p, preguica) {
    var l = p.querySelectorAll('img[data-src]');
    for (var i = 0; i < l.length; i++) {
      if (!preguica) l[i].removeAttribute('loading');
      l[i].setAttribute('src', l[i].getAttribute('data-src')); l[i].removeAttribute('data-src');
    }
  }

  function novaPagina(classe) {
    fechaPagina();
    var i = est.pags.length;
    var p = document.createElement('section');
    p.className = 'pagina ' + (classe || 'comum') + ' ' + ladoDe(i);
    p.setAttribute('data-i', String(i));
    est.pag = p; est.faixa = null; est.cont = null; est.junto = null;
    if (!classe || classe === 'comum') {
      var c = document.createElement('div');
      c.className = 'conteudo';
      p.appendChild(c);
      est.cont = c;
      est.base = 0; est.extra = 0; est.faixaSuja = false;
      p.setAttribute('data-cap', est.cap || '');
      p.setAttribute('data-capitulo', String(est.num || 0));
      if (est.limpa) p.setAttribute('data-limpa', '1');
    }
    estudio.appendChild(p);
    return p;
  }
  function fechaPagina() {
    if (!est.pag) return;
    var p = est.pag;
    if (est.cont) {
      if (est.faixa) est.faixa = null;
      arrumaColunas();
      // o espaço que sobra embaixo: as marcas de papel só vão onde não há texto
      p.setAttribute('data-sobra', String(Math.max(0, Math.floor(geo.ch - usado()))));
      respiro(p);
    } else if (p.getAttribute('data-branca')) respiro(p);
    if (p.parentNode === estudio) estudio.removeChild(p);
    est.pags.push(p);
    est.pag = null; est.cont = null; est.faixa = null;
  }
  /* Entre as duas colunas, quem parte o parágrafo é o navegador, e o equilíbrio das colunas às vezes deixa
     uma linha só de um lado. O parágrafo ou item assim vai inteiro (break-inside:avoid), se a página continuar
     cabendo e nenhum título ficar no pé da coluna. Repete até assentar: mudar um bloco muda o equilíbrio dos outros. */
  function linhasPorColuna(el, esq, larguraCol) {
    var linhas = {}, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    var r = faixaRange || (faixaRange = document.createRange());
    while ((n = w.nextNode())) {
      if (blocoDe(n) !== el || n.parentNode.closest('.selo')) continue;
      var v = n.nodeValue, re = /\S+/g, m;
      while ((m = re.exec(v))) {
        r.setStart(n, m.index); r.setEnd(n, m.index + 1);
        var q = r.getClientRects()[0]; if (!q) continue;
        var c = Math.floor((q.left - esq + 13) / (larguraCol + 26));
        linhas[c + ':' + Math.round(q.top)] = c;
      }
    }
    soltaRange();
    var porCol = {};
    for (var k in linhas) porCol[linhas[k]] = (porCol[linhas[k]] || 0) + 1;
    return porCol;
  }
  function partidoRuim(el, esq, larguraCol) {
    var pc = linhasPorColuna(el, esq, larguraCol), ks = Object.keys(pc);
    return ks.length > 1 && ks.some(function (k) { return pc[k] < 2; });
  }
  /* Acerta a faixa: todo parágrafo partido com uma linha só de um lado ganha break-inside:avoid.
     Devolve a lista do que mudou (para desfazer), ou null se não assentou: aí quem pôs o bloco
     o tira, e o bloco é cortado em outro ponto ou vai para a página seguinte. */
  function assentaColuna(col) {
    var mudados = [];
    if (!geo.colunas || !col) return mudados;
    var esq = col.getBoundingClientRect().left, larguraCol = (geo.cw - 26) / 2;
    for (var volta = 0; volta < 5; volta++) {
      var ruins = [], els = col.querySelectorAll('p, li');
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el.getClientRects().length < 2) continue;
        if (partidoRuim(el, esq, larguraCol)) ruins.push(el);
      }
      if (!ruins.length) return mudados;
      var novos = ruins.filter(function (e) { return e.style.breakInside !== 'avoid'; });
      if (!novos.length) break;
      novos.forEach(function (e) { e.style.breakInside = 'avoid'; mudados.push(e); });
    }
    desfazAssento(mudados);
    return null;
  }
  function desfazAssento(l) { if (l) l.forEach(function (e) { e.style.breakInside = ''; }); }
  /* no fim da página, uma última passada (o corte entre páginas pode ter mudado as colunas de cima) */
  function arrumaColunas() {
    if (!geo.colunas || !est.cont) return;
    var cols = est.cont.querySelectorAll('.colunas');
    for (var i = 0; i < cols.length; i++) {
      var m = assentaColuna(cols[i]);
      if (m && !(cabe() && cols[i].scrollWidth <= cols[i].clientWidth + 1 && !tituloSozinho(cols[i]))) desfazAssento(m);
    }
  }
  function limpaFaixas() {
    if (!est.cont) return;
    var fs = est.cont.querySelectorAll(':scope > .faixa');
    for (var i = 0; i < fs.length; i++) {
      var col = fs[i].firstElementChild;
      col.querySelectorAll(':scope > .junto').forEach(function (j) { if (!j.firstChild) j.remove(); });
      if (!col.firstChild) fs[i].remove();
    }
    if (est.faixa && !est.faixa.isConnected) est.faixa = null;
  }
  function paginaVazia() { limpaFaixas(); return !est.cont || !est.cont.firstChild; }
  function indiceAtual() { return est.pags.length; }

  function usado() {
    var c = est.cont, u = c.lastElementChild;
    if (!u) return 0;
    var r = u.getBoundingClientRect(), q = c.getBoundingClientRect();
    return r.bottom - q.top;
  }
  function cabe() { return usado() <= geo.ch + 0.5; }

  function abreFaixa() {
    if (est.faixa) return est.faixa;
    var f = document.createElement('div'); f.className = 'faixa';
    var col = document.createElement('div'); col.className = 'colunas';
    f.appendChild(col);
    est.cont.appendChild(f);
    est.faixa = col;
    return col;
  }
  function tiraFaixaVazia() {
    if (est.faixa && !est.faixa.firstChild) { est.faixa.parentNode.remove(); est.faixa = null; }
  }

  /* onde vai um bloco de coluna: na faixa, ou no invólucro que segura um título com o primeiro bloco dele */
  function destinoColuna() {
    var col = abreFaixa();
    if (!est.querJunto) return col;
    if (!est.junto || est.junto.parentNode !== col) {
      est.junto = document.createElement('div'); est.junto.className = 'junto';
      col.appendChild(est.junto);
    }
    return est.junto;
  }
  function tiraJuntoVazio() {
    if (est.junto && !est.junto.firstChild) { est.junto.remove(); est.junto = null; }
  }

  /* põe um bloco; devolve true se coube */
  function poe(b, no) {
    var hb = alturaLimite(no);
    if (b.largo) {
      // o bloco largo começa depois de tudo o que já está na página: se só a caixa dele (medida de antemão)
      // já passa do pé, ele não cabe com certeza, e nem é posto (a tabela do glossário inteira era posta e
      // medida para isso)
      var cx = no.__inteiro && alturas ? alturas.caixa[no.getAttribute('data-b')] : null;
      var naoCabe = cx != null && est.base != null && est.base + cx > geo.ch + 0.5;
      // a faixa que fecha aqui ainda não foi conferida (entrou sem medir): confere antes
      if (est.faixa && est.faixaSuja) { assentaColuna(est.faixa); est.faixaSuja = false; est.base = null; }
      est.faixa = null; est.junto = null;
      if (naoCabe) { est.base = null; return false; }
      est.cont.appendChild(no);
      if (cabeCerto(hb)) return true;
      if (cabe()) { anotaUso(); return true; }
      est.cont.removeChild(no);
      est.base = null;
      return false;
    }
    var alvo = destinoColuna();
    alvo.appendChild(no);
    if (cabeCerto(hb)) { est.faixaSuja = true; return true; }
    if (cabe()) {
      var m = assentaColuna(est.faixa);
      if (m && cabe()) { anotaUso(); est.faixaSuja = false; return true; }
      desfazAssento(m);
    }
    alvo.removeChild(no);
    tiraJuntoVazio();
    tiraFaixaVazia();
    est.base = null;
    return false;
  }
  /* cabe com certeza pela conta, sem medir? (então soma o bloco à conta) */
  function cabeCerto(hb) {
    if (hb == null || est.base == null || est.base + est.extra + hb > geo.ch - 1) return false;
    est.extra += hb;
    return true;
  }
  /* o uso medido conta até o pé da caixa do último bloco; o bloco seguinte começa depois da margem de baixo
     dele (um bloco largo, como a tabela, tem 12px): a conta guarda também essa margem */
  function anotaUso() {
    var u = est.cont.lastElementChild;
    est.base = usado() + (u ? Math.max(0, parseFloat(getComputedStyle(u).marginBottom) || 0) : 0);
    est.extra = 0;
  }
  function marcaPagina(b) {
    if (b.combate) est.pag.setAttribute('data-combate', '1');
  }

  /* ---------- cortar ---------- */
  function palavras(el) {
    var out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.parentNode.closest('.selo, .lembrar, svg')) continue;
      var v = n.nodeValue, re = /\S+/g, m;
      while ((m = re.exec(v))) out.push({ n: n, o: m.index });
    }
    return out;
  }
  /* um Range só, reaproveitado: Range vivo no documento deixa cada mudança no DOM mais lenta */
  var faixaRange = null;
  function retDe(p) {
    var r = faixaRange || (faixaRange = document.createRange());
    r.setStart(p.n, p.o); r.setEnd(p.n, Math.min(p.o + 1, p.n.nodeValue.length));
    var l = r.getClientRects();
    var q = l.length ? l[0] : r.getBoundingClientRect();
    return { left: q.left, top: q.top };
  }
  function soltaRange() { if (faixaRange) { faixaRange.setStart(document.body, 0); faixaRange.collapse(true); } }
  function blocoDe(n) {
    var e = n.nodeType === 3 ? n.parentNode : n;
    return e.closest('li, p, h4, h5, td, dd, dt') || e;
  }

  /* corta o pedaço "no" (já posto, transbordando) no ponto em que ele passa da página.
     Devolve [primeiro, resto] ou null quando não dá para cortar com duas linhas de cada lado. */
  /* algum título ficou no pé de uma coluna, com o bloco dele na outra? */
  var SEL_TITULO = 'h3, h4, h5, p.titulo-p, p.rotulo-linha, p.sum-parte, p.sum-cap';
  function tituloSozinho(col) {
    var ts = col.querySelectorAll(SEL_TITULO);
    for (var i = 0; i < ts.length; i++) {
      var t = ts[i], prox = t.nextElementSibling, par = t.parentElement;
      while (!prox && par && par !== col) { prox = par.nextElementSibling; par = par.parentElement; }
      if (!prox) continue;
      var a = t.getBoundingClientRect(), r = prox.getClientRects()[0];
      if (r && (r.left > a.right - 5 || r.top < a.top - 5)) return true;
    }
    return false;
  }
  function cortaNaColuna(no) {
    var col = est.faixa;
    var faixa = col.parentNode;
    var junto = no.parentNode && no.parentNode.classList.contains('junto') ? no.parentNode : null;
    var topo = faixa.getBoundingClientRect().top - est.cont.getBoundingClientRect().top;
    var altura = Math.floor(geo.ch - topo);
    if (altura < 30) return null;
    col.classList.add('enchendo');
    col.style.height = altura + 'px';
    if (junto) junto.classList.add('solto');
    function desfaz() { col.classList.remove('enchendo'); col.style.height = ''; if (junto) junto.classList.remove('solto'); soltaRange(); }
    var esqCol = col.getBoundingClientRect().left;
    var lim = esqCol + geo.cw + 2;
    var nCol = geo.colunas ? 2 : 1, larguraCol = (geo.cw - (nCol - 1) * 26) / nCol;
    function colunaDe(x) { return Math.floor((x - esqCol + 13) / (larguraCol + 26)); }
    var ps = palavras(no);
    if (!ps.length) { desfaz(); return null; }
    // as linhas: guarda o começo de cada linha e o bloco dela
    var linhas = [], ant = null, i;
    for (i = 0; i < ps.length; i++) {
      var r = retDe(ps[i]);
      ps[i].x = r.left; ps[i].y = r.top;
      ps[i].b = blocoDe(ps[i].n);
      ps[i].c = colunaDe(r.left);
      if (!ant || ps[i].b !== ant.b || ps[i].c !== ant.c || Math.abs(r.top - ant.y) > 2 || r.left < ant.x - 40) { linhas.push(i); ps[i].ini = true; }
      ant = ps[i];
    }
    soltaRange();
    // a primeira linha que passa da página
    var k = -1;
    for (i = 0; i < linhas.length; i++) if (ps[linhas[i]].x >= lim || ps[linhas[i]].c >= nCol) { k = i; break; }
    if (k === -1) {
      // cabe inteiro com a faixa enchendo: fica, e a página acaba aqui (se não ficar uma linha só num lado)
      if (col.scrollWidth <= col.clientWidth + 1) {
        var ass = assentaColuna(col);
        if (ass && col.scrollWidth <= col.clientWidth + 1 && !tituloSozinho(col)) { soltaRange(); return [no, null]; }
        desfazAssento(ass);
      }
      desfaz(); return null;
    }
    if (k <= 0) { desfaz(); return null; }
    function linhasDoBloco(b) { var l = []; for (var j = 0; j < linhas.length; j++) if (ps[linhas[j]].b === b) l.push(j); return l; }
    var tentativas = 0;
    while (k > 0 && tentativas++ < 400) {
      var p = ps[linhas[k]];
      var lb = linhasDoBloco(p.b), pos = lb.indexOf(k);
      var antes = pos, depois = lb.length - pos;
      // regra das duas linhas, no bloco (parágrafo ou item) em que cai o corte
      if (pos > 0 && (antes < 2 || depois < 2)) {
        if (antes >= 2 && depois < 2 && lb.length >= 4) { k = lb[lb.length - 2]; }
        else { k = lb[0]; }
        continue;
      }
      // um título não fica no pé: se o que vem antes do corte é um título, corta antes dele
      var ultimo = p.b.previousElementSibling;
      if (pos === 0 && ultimo && ehTitulo(ultimo)) { var lt = linhasDoBloco(ultimo); if (lt.length) { k = lt[0]; continue; } }
      var partes = divide(no, p.n, p.o);
      if (!partes) { desfaz(); return null; }
      // confere que o primeiro pedaço cabe de verdade nas duas colunas (a última linha pode mudar ao cortar)
      no.parentNode.replaceChild(partes[0], no);
      var ok = col.scrollWidth <= col.clientWidth + 1 && !tituloSozinho(col);
      if (ok) { var ass = assentaColuna(col); ok = !!ass && col.scrollWidth <= col.clientWidth + 1 && !tituloSozinho(col); if (!ok) desfazAssento(ass); }
      partes[0].parentNode.replaceChild(no, partes[0]);
      if (ok) return partes;   // a faixa fica enchendo, e o invólucro solto, até o fim da página
      k--;
    }
    desfaz();
    return null;
  }

  /* divide "el" no ponto (n, o): dois pedaços, cada um com a estrutura de cima.
     O id fica só no primeiro; o segundo não ganha marcador novo. */
  function divide(el, n, o) {
    // sobe o ponto quando nada vem antes dele no item ou parágrafo: o corte fica entre blocos
    var pai = n, off = o;
    if (pai.nodeType === 3 && !/\S/.test(pai.nodeValue.slice(0, off)) && !textoAntes(pai)) { off = indice(pai); pai = pai.parentNode; }
    while (pai.nodeType === 1 && pai !== el && !textoAntesDe(pai, off)) { off = indice(pai); pai = pai.parentNode; }
    if (pai === el && !textoAntesDe(el, off)) return null;
    var dentroTexto = pai.nodeType === 3 ? blocoDe(pai) : null;
    if (dentroTexto) dentroTexto.setAttribute('data-texto', '1');
    var anc = [], a = pai;
    while (a && a !== el) { if (a.nodeType === 1) anc.push(a); a = a.parentNode; }
    anc.push(el);
    for (var i = 0; i < anc.length; i++) anc[i].setAttribute('data-corte', '1');
    var r1 = document.createRange(); r1.setStart(el, 0); r1.setEnd(pai, off);
    var r2 = document.createRange(); r2.setStart(pai, off); r2.setEnd(el, el.childNodes.length);
    var p1 = el.cloneNode(false), p2 = el.cloneNode(false);
    p1.appendChild(r1.cloneContents()); p2.appendChild(r2.cloneContents());
    r1.detach(); r2.detach(); r1.setStart(document.body, 0); r1.collapse(true); r2.setStart(document.body, 0); r2.collapse(true);
    for (i = 0; i < anc.length; i++) anc[i].removeAttribute('data-corte');
    if (dentroTexto) dentroTexto.removeAttribute('data-texto');
    arruma(p1, true); arruma(p2, false);
    [p1, p2].forEach(function (pp, k) {
      var t = pp.hasAttribute('data-texto') ? pp : pp.querySelector('[data-texto]');
      if (t) { t.removeAttribute('data-texto'); t.classList.add(k === 0 ? 'corta-fim' : 'continua-texto'); }
    });
    if (!temTexto(p1) || !temTexto(p2)) return null;
    return [p1, p2];
  }
  function indice(n) { var i = 0; while ((n = n.previousSibling)) i++; return i; }
  function textoAntesDe(pai, off) {
    for (var i = 0; i < off && i < pai.childNodes.length; i++) if (/\S/.test(pai.childNodes[i].textContent)) return true;
    return false;
  }
  function textoAntes(t) {
    for (var s = t.previousSibling; s; s = s.previousSibling) if (/\S/.test(s.textContent)) return true;
    return false;
  }
  function textoAntesNo(e) {
    for (var s = e.previousSibling; s; s = s.previousSibling) if (/\S/.test(s.textContent)) return true;
    return false;
  }
  function temTexto(e) { return /\S/.test(e.textContent); }
  function arruma(p, primeiro) {
    var ms = [p].concat([].slice.call(p.querySelectorAll('[data-corte]')));
    var lista = ms.filter(function (m) { return m.hasAttribute('data-corte'); });
    lista.forEach(function (m) { m.removeAttribute('data-corte'); });
    if (primeiro) {
      // a última linha do primeiro pedaço vai justificada até o fim, no bloco mais de dentro que foi cortado
      // tira o espaço do fim, para a justificação não deixar buraco
      aparaFim(p);
    } else {
      lista.forEach(function (m) {
        if (m.id) m.removeAttribute('id');
        if (m.hasAttribute('data-id')) m.removeAttribute('data-id');
        if (m.tagName === 'LI') m.classList.add('continua');
        if (m.tagName === 'P') m.classList.add('continua-p');
      });
      p.classList.remove('exemplo-inicio');
      aparaComeco(p);
    }
  }
  function temTextoProprioNoFim(m) {
    var u = m.lastChild;
    while (u && u.nodeType === 3 && !/\S/.test(u.nodeValue)) u = u.previousSibling;
    return u && !(u.nodeType === 1 && /^(UL|OL)$/.test(u.tagName));
  }
  function aparaFim(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n, ult = null;
    while ((n = w.nextNode())) if (/\S/.test(n.nodeValue)) ult = n;
    if (ult) ult.nodeValue = ult.nodeValue.replace(/\s+$/, '');
  }
  function aparaComeco(e) {
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (/\S/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/^\s+/, ''); return; } }
  }

  /* a tabela maior que o espaço: parte entre linhas e repete o cabeçalho */
  function cortaTabela(no) {
    var tb = no.querySelector('tbody'), linhas = tb ? [].slice.call(tb.children) : [];
    if (linhas.length < 2) return null;
    est.faixa = null;
    /* Quantas linhas cabem: a busca binária de sempre, que clona a tabela com m linhas e mede. Na tabela muito
       maior que a página (o glossário), cada passo clonava e media a tabela inteira que faltava; agora o clone
       sai de uma cópia só com as linhas que podem caber. */
    // a tabela muito maior que a página: as medidas são feitas numa cópia com as linhas que podem caber
    // (uma página e meia, pela estimativa); o corte, no fim, é feito na tabela inteira
    var base = no, est0 = estimaTabela(no), info = est0 != null && alturas.linhas[no.getAttribute('data-b')];
    if (est0 != null && est0 > 2 * geo.ch) {
      var ini0 = no.__linhaIni || 0, acum = info.cab, kk = 0;
      while (kk < linhas.length - 1 && acum <= 1.5 * geo.ch) { acum += info.l[ini0 + kk] || 0; kk++; }
      base = no.cloneNode(true);
      var tbx = base.querySelector('tbody');
      while (tbx.children.length > kk + 1) tbx.removeChild(tbx.lastElementChild);
    }
    var linhasBase = [].slice.call(base.querySelector('tbody').children);
    function cabeCom(m) {
      if (m <= 0) return false;
      var t = base.cloneNode(true), tbb = t.querySelector('tbody');
      while (tbb.children.length > m) tbb.removeChild(tbb.lastElementChild);
      est.cont.appendChild(t);
      var ok = cabe();
      est.cont.removeChild(t);
      return ok;
    }
    // a mesma busca binária de antes (os mesmos passos, o mesmo resultado); só a medida de cada passo é menor
    var lo = 0, hi = linhas.length - 1, melhor = 0;
    while (lo <= hi) {
      var m = (lo + hi) >> 1;
      var ok = m > 0 && m <= linhasBase.length && cabeCom(m);   // além da cópia, certamente não cabe
      if (ok) { melhor = m; lo = m + 1; } else hi = m - 1;
    }
    if (melhor <= 0) return null;
    var a = no.cloneNode(true), b = no.cloneNode(true);
    var ta = a.querySelector('tbody'), tbb2 = b.querySelector('tbody');
    while (ta.children.length > melhor) ta.removeChild(ta.lastElementChild);
    for (var i = 0; i < melhor; i++) tbb2.removeChild(tbb2.firstElementChild);
    b.classList.add('continua-tabela');
    b.__linhaIni = (no.__linhaIni || 0) + melhor;
    var th = b.querySelector('thead tr'); if (th) th.classList.add('repete');
    return [a, b];
  }

  /* um bloco largo maior que o espaço que não é tabela (a caixa do Sintonizador): parte entre os filhos */
  function cortaCaixa(no) {
    var filhos = [].slice.call(no.children);
    var melhor = 0, m, i;
    function prova(lista) {
      var t = no.cloneNode(false);
      lista.forEach(function (f) { t.appendChild(f); });
      est.cont.appendChild(t);
      var ok = cabe();
      est.cont.removeChild(t);
      return ok;
    }
    for (m = 1; m <= filhos.length; m++) {
      if (prova(filhos.slice(0, m).map(function (f) { return f.cloneNode(true); }))) melhor = m; else break;
    }
    var a = no.cloneNode(false), b = no.cloneNode(false);
    var meio = filhos[melhor];
    // o filho que não coube é uma lista: quantos itens dela cabem
    var itensCabem = 0;
    if (meio && /^(UL|OL)$/.test(meio.tagName) && meio.children.length > 1) {
      var lis = [].slice.call(meio.children);
      for (var q = 1; q < lis.length; q++) {
        var l1 = meio.cloneNode(false);
        for (i = 0; i < q; i++) l1.appendChild(lis[i].cloneNode(true));
        var ant = filhos.slice(0, melhor).map(function (f) { return f.cloneNode(true); });
        ant.push(l1);
        if (prova(ant)) itensCabem = q; else break;
      }
    }
    if (!melhor && !itensCabem) return null;
    for (i = 0; i < melhor; i++) a.appendChild(filhos[i].cloneNode(true));
    if (itensCabem) {
      var lisT = [].slice.call(meio.children);
      var u1 = meio.cloneNode(false), u2 = meio.cloneNode(false);
      lisT.forEach(function (li, k) { (k < itensCabem ? u1 : u2).appendChild(li.cloneNode(true)); });
      if (meio.tagName === 'OL') u2.setAttribute('start', String((+meio.getAttribute('start') || 1) + itensCabem));
      a.appendChild(u1); b.appendChild(u2);
      for (i = melhor + 1; i < filhos.length; i++) b.appendChild(filhos[i].cloneNode(true));
    } else {
      for (i = melhor; i < filhos.length; i++) b.appendChild(filhos[i].cloneNode(true));
    }
    if (!b.firstChild) return null;
    if (b.id) b.removeAttribute('id');
    b.removeAttribute('data-id');
    b.classList.add('continua-caixa');
    return [a, b];
  }

  /* o bloco largo é maior que uma página inteira? (só esse se parte) */
  var cacheMaior = {};
  function maiorQuePagina(no) {
    var chave = no.getAttribute('data-b') + (no.classList.contains('continua-tabela') ? 'c' + no.querySelectorAll('tr').length : '');
    if (chave in cacheMaior) return cacheMaior[chave];
    if (no.__inteiro && alturas && chave in alturas.caixa) return (cacheMaior[chave] = alturas.caixa[chave] > geo.ch - 2);
    var et = estimaTabela(no);
    if (et != null && et > 1.5 * geo.ch) return (cacheMaior[chave] = true);
    est.faixa = null;
    est.cont.appendChild(no);
    var h = no.getBoundingClientRect().height;
    est.cont.removeChild(no);
    return (cacheMaior[chave] = h > geo.ch - 2);
  }

  var CHEIA = { cheia: true };   // o bloco coube inteiro, mas a página acabou nele

  /* tenta cortar o bloco no espaço que sobra; devolve o resto, ou o próprio nó se não deu */
  function cortaEPoe(b, no, forcar) {
    var partes = null;
    if (b.largo) {
      if (!forcar && !maiorQuePagina(no)) return null;
      if (no.classList.contains('tabela')) partes = cortaTabela(no);
      else if (no.classList.contains('caixa-sintonizador')) partes = cortaCaixa(no);
      if (partes) { est.faixa = null; est.cont.appendChild(partes[0]); est.base = null; return partes[1]; }
      return null;
    }
    var alvo = destinoColuna();
    alvo.appendChild(no);
    est.base = null;
    partes = cortaNaColuna(no);
    if (!partes) { alvo.removeChild(no); tiraJuntoVazio(); tiraFaixaVazia(); return null; }
    if (partes[1] === null) return CHEIA;
    alvo.replaceChild(partes[0], no);
    return partes[1];
  }

  /* põe uma unidade (título + primeiro bloco, ou um bloco só) */
  function poeUnidade(it) {
    var bs = it.blocos;
    if (!est.cont) novaPagina();
    est.junto = null;
    est.querJunto = querJunto(bs);
    try { poeUnidade2(it); } finally { est.querJunto = false; est.junto = null; }
  }
  function querJunto(bs) { return bs.length > 1 && !bs[0].largo && (bs[0].titulo || bs[0].apoio); }
  function poeUnidade2(it) {
    var bs = it.blocos, i;
    if (!est.cont) novaPagina();
    // 1. tudo de uma vez: com o título preso ao primeiro bloco e, se não couber, solto
    var modos = est.querJunto ? [true, false] : [false];
    var postos, falhou;
    for (var m = 0; m < modos.length; m++) {
      est.querJunto = modos[m]; est.junto = null;
      postos = []; falhou = -1;
      for (i = 0; i < bs.length; i++) {
        var no = copia(bs[i].el);
        if (poe(bs[i], no)) postos.push(no); else { falhou = i; break; }
      }
      if (falhou < 0) { bs.forEach(marcaPagina); return; }
      if (m < modos.length - 1) tiraPostos(postos);
    }
    est.querJunto = false;
    // 2. corta o bloco que não coube, se ele não for título, apoio, caixa de regra ou "Para lembrar"
    var bf = bs[falhou];
    var resto = null;
    if (!bf.titulo && !bf.apoio && !bf.el.classList.contains('regra') && !bf.el.classList.contains('lembrar')) {
      resto = cortaEPoe(bf, copia(bf.el));
    }
    if (resto) {
      bs.slice(0, falhou + 1).forEach(marcaPagina);
      novaPagina();
      if (resto !== CHEIA) continuaResto(bf, resto, falhou === bs.length - 1);
      for (i = falhou + 1; i < bs.length; i++) poeSolto(bs[i]);
      return;
    }
    // 3. não deu: tira o que foi posto e começa na página seguinte
    tiraPostos(postos);
    if (paginaVazia()) {
      // nem numa página vazia: põe bloco por bloco, cortando (o título fica com o começo do bloco)
      for (i = 0; i < bs.length; i++) poeSolto(bs[i], true);
      return;
    }
    novaPagina();
    est.querJunto = querJunto(bs);
    poeUnidade2(it);
  }
  function tiraPostos(postos) {
    if (est) est.base = null;
    for (var i = postos.length - 1; i >= 0; i--) { var pn = postos[i]; if (pn.parentNode) pn.parentNode.removeChild(pn); }
    tiraJuntoVazio(); est.junto = null;
    est.faixa = null;
    limpaFaixas();
    // a faixa que já estava aberta antes continua aberta
    var u = est.cont && est.cont.lastElementChild;
    if (u && u.classList.contains('faixa')) est.faixa = u.firstElementChild;
  }
  function poeSolto(b, forcar) {
    if (!est.cont) novaPagina();
    var no = copia(b.el);
    if (poe(b, no)) { marcaPagina(b); return; }
    var resto = cortaEPoe(b, no, forcar && !paginaVazia());
    if (resto) { marcaPagina(b); novaPagina(); if (resto !== CHEIA) continuaResto(b, resto, true); return; }
    if (!paginaVazia()) { novaPagina(); poeSolto(b); return; }
    // página vazia e ainda não cabe, e não dá para cortar: vai assim mesmo (anotado na conferência)
    if (b.largo) { est.faixa = null; est.cont.appendChild(no); } else abreFaixa().appendChild(no);
    est.base = null;
    est.pag.setAttribute('data-transborda', '1');
    marcaPagina(b);
  }
  /* continua um bloco partido, página por página. A tabela que atravessa muitas páginas (o glossário) era um
     item só e travava a página enquanto se partia: quando o bloco é o último do que está sendo posto, e fora de
     uma regra (est.podeAdiar), o resto fica guardado em est.pendente e continua na tarefa seguinte. */
  function continuaResto(b, resto, ultimo) {
    var guardas = 0, t0 = performance.now();
    while (resto && guardas++ < 50) {
      if (ultimo && est.podeAdiar && performance.now() - t0 > TRECHO) { est.pendente = { b: b, resto: resto }; return; }
      var er = estimaTabela(resto);
      if ((er == null || er < 1.3 * geo.ch) && poe(b, resto)) { marcaPagina(b); return; }
      var r2 = cortaEPoe(b, resto);
      if (r2 === CHEIA) { marcaPagina(b); novaPagina(); return; }
      if (r2) { marcaPagina(b); novaPagina(); resto = r2; continue; }
      if (!paginaVazia()) { novaPagina(); continue; }
      if (b.largo) { est.faixa = null; est.cont.appendChild(resto); } else abreFaixa().appendChild(resto);
      est.base = null;
      est.pag.setAttribute('data-transborda', '1');
      return;
    }
  }

  /* ---------- páginas especiais e páginas em branco ---------- */
  function branca() {
    fechaPagina();
    var p = novaPagina('branca');
    p.setAttribute('data-branca', '1');
    if (est.limpa) p.setAttribute('data-limpa', '1');
    fechaPagina();
  }
  function poeEspecial(it) {
    fechaPagina();
    var e = it.el, i = indiceAtual();
    if (!geo.unica) {
      if (it.sub === 'parte' && i % 2 === 1) { branca(); }
      if (it.sub === 'abertura-esq' && i % 2 === 0) { branca(); }
      // a página em branco antes da contracapa vem depois das Tabelas de consulta: fica limpa, sem foto
      if (it.sub === 'contracapa' && i % 2 === 0) { est.limpa = true; branca(); }
    }
    var p = copia(e);
    p.classList.remove('esq', 'dir');
    // a abertura guarda o lado da arte (esq, dir); a página guarda o lado do livro
    if (it.sub === 'abertura-esq') p.classList.add('meia-esq');
    if (it.sub === 'abertura-dir') p.classList.add('meia-dir');
    p.classList.add(it.sub === 'abertura-esq' ? 'esq' : it.sub === 'abertura-dir' ? 'dir' : ladoDe(indiceAtual()));
    p.classList.add('pagina');
    p.setAttribute('data-i', String(indiceAtual()));
    p.setAttribute('data-cap', it.cap || '');
    p.setAttribute('data-capitulo', String(it.num || 0));
    p.setAttribute('data-especial', it.sub);
    if (it.sub === 'capa' || it.sub === 'contracapa') p.setAttribute('data-density', 'hard');
    est.pags.push(p);
  }

  /* ---------- a regra inteira na mesma página dupla ---------- */
  function folhaDe(i) { return geo.unica ? i : Math.ceil(i / 2); }
  function guardaEstado() {
    return { n: est.pags.length, pag: est.pag, cont: est.cont ? est.cont.cloneNode(true) : null, contOrig: est.cont, faixa: !!est.faixa };
  }
  function voltaEstado(s) {
    est.base = null; est.faixaSuja = true;
    if (est.pag && est.pag !== s.pag && est.pag.parentNode) est.pag.parentNode.removeChild(est.pag);
    est.pags.length = s.n;
    est.pag = s.pag;
    if (s.pag) {
      if (s.pag.parentNode !== estudio) estudio.appendChild(s.pag);
      var agora = s.pag.querySelector(':scope > .conteudo'), novo = s.cont.cloneNode(true);
      s.pag.replaceChild(novo, agora);
      est.cont = novo;
      est.faixa = s.faixa && novo.lastElementChild && novo.lastElementChild.classList.contains('faixa') ? novo.lastElementChild.firstElementChild : null;
      if (est.faixa) { est.faixa.classList.remove('enchendo'); est.faixa.style.height = ''; }
    } else { est.cont = null; est.faixa = null; }
  }
  function primeiraPagina(n0) {
    // a página em que caiu o título da regra
    return n0;
  }

  function paginar(pronto, parcial) {
    est = { pags: [], pag: null, cont: null, faixa: null, cap: '', num: 0, limpa: false };
    fotoProxima = 0;   // cada paginação reparte as fotos do começo, na ordem do livro
    criaEstudio();
    leGuardadas();
    medeAlturas();
    var i = 0, versao = ++versaoPaginacao;
    function passo() {
    if (versao !== versaoPaginacao) return;
    var t0 = performance.now();
    while (i < itens.length || est.pendente) {
      if (est.pendente) {
        if (performance.now() - t0 > TRECHO) { setTimeout(passo, 0); return; }
        var pd = est.pendente; est.pendente = null;
        est.podeAdiar = true; continuaResto(pd.b, pd.resto, true); est.podeAdiar = false;
        continue;
      }
      // trechos curtos: cada tarefa fica bem abaixo de 50 ms, e a página não trava enquanto o livro se monta
      if (performance.now() - t0 > TRECHO) { setTimeout(passo, 0); return; }
      var it = itens[i];
      // as alturas do que vem: um lote medido numa tarefa própria
      var precisa = it.regra ? it.fimRegra : i;
      if (alturas.ate < precisa) {
        if (performance.now() - t0 > 2) { setTimeout(passo, 0); return; }
        medeLote(precisa); setTimeout(passo, 0); return;
      }
      est.cap = it.cap; est.num = it.num; est.limpa = it.limpa;
      if (est.pag && est.cont) {
        // a página já aberta herda o capítulo de onde começou; não muda aqui
      }
      if (it.tipo === 'especial') {
        if (parcial && (it.sub === 'abertura-esq' || it.sub === 'parte' || it.sub === 'contracapa')) { fechaPagina(); parcial(est.pags); }
        poeEspecial(it); i++; continue;
      }
      if (it.tipo === 'manchete') {
        fechaPagina(); novaPagina();
        est.podeAdiar = true; poeUnidade(it); est.podeAdiar = false; i++; continue;
      }
      if (it.regra) {
        var s = guardaEstado();
        var ini = paginaVazia() && est.cont ? indiceAtual() : -1;
        poeFaixaDeItens(i, it.fimRegra);
        var ext = trechoDaRegra(s.n, i, it.fimRegra);
        var primeira = ext[0], ultima = ext[1];
        var cabeNaDupla = folhaDe(primeira) === folhaDe(ultima);
        if (!cabeNaDupla && regraMaiorQueDupla(i, it.fimRegra)) { i = it.fimRegra + 1; continue; }
        var noComeco = geo.unica ? (primeira === s.n && ini === primeira) : (primeira % 2 === 1 && ini === primeira);
        if (!cabeNaDupla && !noComeco) {
          var depois = guardaEstado();
          voltaEstado(s);
          var s2 = guardaEstado();
          // pula para o começo da próxima página dupla (ou página, na página única)
          if (!paginaVazia()) fechaPagina();
          if (!geo.unica && indiceAtual() % 2 === 0) { if (!est.pag) novaPagina(); fechaPagina(); }
          novaPagina();
          var p0 = indiceAtual();
          poeFaixaDeItens(i, it.fimRegra);
          var ext2 = trechoDaRegra(p0, i, it.fimRegra);
          if (folhaDe(ext2[0]) !== folhaDe(ext2[1])) {
            // maior que uma página dupla inteira: parte como estava antes
            voltaEstado(s);
            poeFaixaDeItens(i, it.fimRegra);
          }
        }
        i = it.fimRegra + 1;
        continue;
      }
      est.podeAdiar = true; poeUnidade(it); est.podeAdiar = false; i++;
    }
    fechaPagina();
    var pags = est.pags;
    estudio.remove(); estudio = null;
    gravaMedidas();
    pronto(pags);
    }
    setTimeout(passo, 0);
  }
  var versaoPaginacao = 0, TRECHO = 20;
  /* A regra (itens a..b) certamente não cabe numa página dupla? A altura mínima dela: os blocos largos inteiros
     e os de coluna pela metade (nas duas colunas). Se nem isso cabe, a regra se parte de qualquer jeito, e fica
     onde foi posta da primeira vez: é o mesmo resultado das duas tentativas que o livro fazia, sem elas. */
  function regraMaiorQueDupla(a, b) {
    var soma = 0;
    for (var k = a; k <= b; k++) itens[k].blocos.forEach(function (bl) {
      var h = alturas && alturas.caixa[bl.el.getAttribute('data-b')];
      if (h == null) h = 0;
      soma += bl.largo || !geo.colunas ? h : h / 2;
    });
    return soma > (geo.unica ? 1 : 2) * geo.ch;
  }
  function poeFaixaDeItens(a, b) {
    for (var k = a; k <= b; k++) { est.cap = itens[k].cap; est.num = itens[k].num; est.limpa = itens[k].limpa; poeUnidade(itens[k]); }
  }
  /* a primeira e a última página que têm blocos da regra (itens a..b), procurando a partir da página n0 */
  function trechoDaRegra(n0, a, b) {
    var ini = +itens[a].blocos[0].el.getAttribute('data-b');
    var ub = itens[b].blocos[itens[b].blocos.length - 1];
    var fim = +ub.el.getAttribute('data-b');
    var primeira = -1, ultima = -1;
    function olha(pg, k) {
      var l = pg.querySelectorAll('[data-b]');
      for (var j = 0; j < l.length; j++) {
        var v = +l[j].getAttribute('data-b');
        if (v >= ini && v <= fim) { if (primeira < 0) primeira = k; ultima = k; return; }
      }
    }
    for (var k = Math.max(0, n0 - 1); k < est.pags.length; k++) olha(est.pags[k], k);
    if (est.pag) olha(est.pag, est.pags.length);
    if (primeira < 0) primeira = ultima = indiceAtual();
    return [primeira, ultima];
  }


  /* o espaço que sobra no fim da página: limpo, ou com a próxima foto da lista */
  var fotoProxima = 0;
  function respiro(p) {
    if (!FOTOS_DE_RESPIRO.length || fotoProxima >= FOTOS_DE_RESPIRO.length) return;
    if (p.getAttribute('data-limpa')) return;
    var sobra = geo.ch - (est.cont && est.cont.lastElementChild ? usado() : 0);
    if (sobra < geo.ch / 3) return;
    var fig = document.createElement('div');
    fig.className = 'foto-respiro';
    fig.setAttribute('aria-hidden', 'true');
    fig.style.height = Math.round(sobra * 0.78) + 'px';
    // assenta no pé da área do texto, acima do número da página
    fig.style.bottom = (geo.h - geo.mt - geo.ch + Math.round(6 * geo.f)) + 'px';
    fig.innerHTML = '<img data-src="' + FOTOS_DE_RESPIRO[fotoProxima++] + '" alt=""><div class="reticula"></div>' +
      '<div class="fita-adesiva" style="left:-20px;top:-10px;transform:rotate(-24deg)"></div><div class="fita-adesiva" style="right:-22px;top:-8px;transform:rotate(22deg)"></div>';
    p.appendChild(fig);
  }

  /* ---------- cabeça, pé e o índice dos id ---------- */
  var paginas = [], idPagina = {}, textoPagina = [];
  function acabaPaginas(pags) {
    for (var i = 0; i < pags.length; i++) {
      var p = pags[i];
      if (p.hasAttribute('data-acabada')) continue;
      p.setAttribute('data-acabada', '1');
      p.setAttribute('data-i', String(i));
      var esp = p.getAttribute('data-especial');
      if (!esp && !p.classList.contains('branca')) {
        var lado = ladoDe(i);
        p.classList.remove('esq', 'dir'); p.classList.add(lado);
        var cab = document.createElement('div'); cab.className = 'cabeca';
        cab.setAttribute('aria-hidden', 'true');
        if (lado === 'esq') cab.innerHTML = '<span class="nome">Livro de Regras</span><span class="quadro"></span>';
        else { cab.innerHTML = '<span class="quadro"></span><span class="nome"></span>'; cab.lastChild.textContent = p.getAttribute('data-cap') || ''; }
        p.insertBefore(cab, p.firstChild);
        var pe = document.createElement('div'); pe.className = 'pe'; pe.setAttribute('aria-hidden', 'true'); pe.textContent = String(i + 1);
        p.appendChild(pe);
      } else if (p.classList.contains('branca')) {
        p.classList.remove('esq', 'dir'); p.classList.add(ladoDe(i));
      }
      var ids = p.querySelectorAll('[data-id]');
      for (var k = 0; k < ids.length; k++) { var id = ids[k].getAttribute('data-id'); if (!(id in idPagina)) idPagina[id] = i; }
      textoPagina[i] = null;
      textoTodo = null;
    }
    marcas(pags);
    return pags;
  }

  /* ================================================================== */
  /* as marcas de papel                                                 */
  /* ================================================================== */
  var MARCAS = '../imagens/livro/marcas/';
  var duplasMarcadas = {};
  function img(classe, arquivo, estilo) {
    var e = document.createElement('img');
    e.className = 'marca-pagina ' + classe; e.setAttribute('data-src', MARCAS + arquivo); e.alt = ''; e.setAttribute('aria-hidden', 'true');
    e.setAttribute('style', estilo);
    return e;
  }
  function comum(p) { return p && !p.getAttribute('data-especial') && !p.classList.contains('branca') && !p.getAttribute('data-limpa'); }
  function marcas(pags) {
    var f = geo.f, i, k, p;
    var ultimoCap10 = -1, primeiroAbertura = -1;
    for (i = 0; i < pags.length; i++) {
      p = pags[i];
      if (p.getAttribute('data-capitulo') === '10' && comum(p)) ultimoCap10 = i;
      if (primeiroAbertura < 0 && p.querySelector('[data-id="abertura"]')) primeiroAbertura = i;
    }
    var final = pags.length && pags[pags.length - 1].getAttribute('data-especial') === 'contracapa';
    // os escorridos: nas páginas de combate, cada página com a sua metade
    for (i = 0; i < pags.length; i++) {
      p = pags[i];
      if (!p.getAttribute('data-combate') || p.querySelector('.escorridos') || !comum(p)) continue;
      var lado = p.classList.contains('esq') ? 'esq' : 'dir';
      var d = document.createElement('div'); d.className = 'escorridos ' + lado; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<img data-src="' + MARCAS + 'escorridos.svg" alt="">';
      p.appendChild(d);
    }
    // a mosca: na primeira página da Abertura e na última do capítulo 10
    function mosca(p, alto, giro) {
      if (!p || p.querySelector('.mosca')) return;
      var mx = geo.mx, tam = Math.min(26, mx - 4);
      var fora = p.classList.contains('esq') ? 'left' : 'right';
      p.appendChild(img('mosca', 'mosca.svg', fora + ':' + Math.max(2, Math.round((mx - tam) / 2)) + 'px;top:' + alto + ';width:' + tam + 'px;height:' + tam + 'px;transform:rotate(' + giro + 'deg)'));
    }
    if (primeiroAbertura >= 0) mosca(pags[primeiroAbertura], '34%', 17);
    if (final && ultimoCap10 >= 0) mosca(pags[ultimoCap10], '61%', -28);
    // o bolor: no canto de baixo, do lado de fora, nas três últimas páginas duplas do capítulo 10
    if (final && ultimoCap10 >= 0) {
      var folhas10 = [];
      for (i = ultimoCap10; i >= 0 && folhas10.length < 3; i--) {
        if (pags[i].getAttribute('data-capitulo') !== '10' || !comum(pags[i])) continue;
        var fk = folhaDe(i);
        if (folhas10.indexOf(fk) < 0) folhas10.push(fk);
      }
      folhas10.forEach(function (fk) {
        // a página de fora da dupla: a da direita, se existir
        var dirI = geo.unica ? fk : fk * 2, alvo = pags[dirI] && comum(pags[dirI]) ? pags[dirI] : pags[geo.unica ? fk : fk * 2 - 1];
        if (!alvo || alvo.querySelector('.bolor')) return;
        var t = Math.round(110 * Math.max(f, 0.6)), fora2 = alvo.classList.contains('esq') ? 'left' : 'right';
        alvo.appendChild(img('bolor', 'bolor.svg', fora2 + ':' + (-Math.round(t * 0.52)) + 'px;bottom:' + (-Math.round(t * 0.52)) + 'px;width:' + t + 'px;height:' + t + 'px'));
      });
    }
    // as outras marcas: uma página dupla em cada seis, sempre na mesma, alternando café, digital e toner
    // Cada sexta dupla (k % 6 === 3) ganha a marca da vez: café, digital e toner, nessa ordem. Café e digital
    // precisam de um espaço vazio no pé da página; se a dupla da vez não tem, a marca vai para a primeira dupla
    // seguinte, até a próxima da vez, que tem o espaço. Só se nenhuma tiver, fica o toner, que vai na margem.
    // O capítulo 10 espera o fim da paginação: o bolor e a mosca das últimas duplas entram antes.
    var nFolhas = geo.unica ? pags.length : Math.ceil(pags.length / 2) + 1;
    function paginasDaDupla(kk) { return geo.unica ? [kk] : [2 * kk - 1, 2 * kk]; }
    function chegou(kk) { var l = paginasDaDupla(kk); return final || l[l.length - 1] < pags.length; }
    function candidatas(kk) {
      var c = paginasDaDupla(kk).map(function (j) { return pags[j]; }).filter(comum);
      if (!c.length || c.some(function (x) { return x.querySelector('.escorridos, .mosca, .bolor, .circulado, .marca-pagina'); })) return [];
      return c.sort(function (a, b) { return (+b.getAttribute('data-sobra') || 0) - (+a.getAttribute('data-sobra') || 0); });
    }
    function espaco(t) { return t === 'cafe' ? 200 * f + 16 : t === 'digital' ? 190 * f + 16 : 0; }
    for (k = 1; k < nFolhas; k++) {
      if (duplasMarcadas[k] || k % 6 !== 3) continue;
      var ate6 = Math.min(nFolhas - 1, k + 5);
      if (!chegou(ate6)) continue;                                    // as duplas da vez ainda não chegaram inteiras
      var tem10 = false;
      for (var kk = k; kk <= ate6; kk++) paginasDaDupla(kk).forEach(function (j) { if (pags[j] && pags[j].getAttribute('data-capitulo') === '10') tem10 = true; });
      if (tem10 && !final) continue;
      duplasMarcadas[k] = true;
      var tipo = ['cafe', 'digital', 'toner'][Math.floor(k / 6) % 3];
      var alvoM = null;
      for (kk = k; kk <= ate6 && !alvoM; kk++) {
        var cs = candidatas(kk);
        if (cs.length && (+cs[0].getAttribute('data-sobra') || 0) >= espaco(tipo)) alvoM = cs[0];
      }
      if (!alvoM) { var c0 = candidatas(k); if (!c0.length) continue; alvoM = c0[0]; tipo = 'toner'; }
      var lado2 = alvoM.classList.contains('esq') ? 'left' : 'right';
      var baixo = geo.h - geo.mt - geo.ch;                       // a altura da margem de baixo
      if (tipo === 'cafe') {
        var tc = Math.round(190 * f);
        alvoM.appendChild(img('cafe', 'cafe.svg', lado2 + ':' + (geo.mx + Math.round(20 * f)) + 'px;bottom:' + (baixo + 8) + 'px;width:' + tc + 'px;height:' + tc + 'px;opacity:.3;mix-blend-mode:multiply'));
      } else if (tipo === 'digital') {
        var td = Math.round(150 * f);
        alvoM.appendChild(img('digital', 'digital.svg', lado2 + ':' + Math.round(geo.mx * 0.4) + 'px;bottom:' + (baixo + 4) + 'px;width:' + td + 'px;height:' + Math.round(td * 220 / 170) + 'px;opacity:.16;transform:rotate(' + (lado2 === 'left' ? -24 : 20) + 'deg)'));
      } else {
        var tn = document.createElement('div'); tn.className = 'marca-pagina toner'; tn.setAttribute('aria-hidden', 'true');
        var lt = Math.min(26, geo.mx - 6);
        tn.style.cssText = lado2 + ':' + Math.max(2, Math.round((geo.mx - lt) / 2)) + 'px;width:' + lt + 'px';
        alvoM.appendChild(tn);
      }
    }
  }
  /* o texto de um trecho, com um espaço entre blocos: sem isso, "Abertura</p><p>I · Jogar" virava "AberturaI"
     no textContent, e a busca não achava o que está em dois blocos vizinhos */
  var SEP_TEXTO = 'p, li, td, th, h1, h2, h3, h4, h5, h6, div, tr, .sum-num, .sr-num, .sum-sub a, .sum-regras a, .regra-num';
  function textoDe(raiz) {
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n, out = '', ant = null;
    while ((n = w.nextNode())) {
      if (n.parentNode.closest('tr.repete')) continue;   // o cabeçalho repetido da tabela partida não é texto novo
      var dono = n.parentNode.closest(SEP_TEXTO);
      if (ant && dono !== ant) out += ' ';
      out += n.nodeValue; ant = dono;
    }
    return out;
  }
  function textoDa(i) {
    if (textoPagina[i] == null) {
      var p = paginas[i], t = '';
      var c = p.querySelector('.conteudo');
      if (c) t = textoDe(c);
      else { var h = p.querySelectorAll('h1, h2, p.parte, .epigrafe'); for (var k = 0; k < h.length; k++) t += ' ' + textoDe(h[k]); }
      textoPagina[i] = t.replace(/\s+/g, ' ');
    }
    return textoPagina[i];
  }
  /* o texto do livro inteiro, de uma vez, com o começo de cada página: a busca acha também
     o que atravessa a virada de página (o parágrafo partido entre duas páginas) */
  var textoTodo = null;
  function livroTodo() {
    if (textoTodo && textoTodo.n === paginas.length) return textoTodo;
    var t = '', ini = [];
    for (var i = 0; i < paginas.length; i++) { ini.push(t.length); t += textoDa(i) + ' '; }
    textoTodo = { n: paginas.length, t: t, d: dobra(t), ini: ini };
    return textoTodo;
  }
  function paginaDaPosicao(tt, k) {
    var lo = 0, hi = tt.ini.length - 1;
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (tt.ini[m] <= k) lo = m; else hi = m - 1; }
    return lo;
  }

  /* ================================================================== */
  /* o livro aberto                                                     */
  /* ================================================================== */
  var virada = null;
  var atual = 0;
  var pilhaVoltar = [], pilhaCorrido = [];
  var termoMarca = '', paginaBusca = -1;
  var ouvintes = [];
  var grossuraEsq, grossuraDir, lombada, abas, sombra, sombraAbas;

  function montaPecas() {
    bloco.querySelectorAll('.sombra, .borda-esq, .borda-dir, .lombada, .abas').forEach(function (x) { x.remove(); });
    // a sombra na mesa, atrás das folhas (ver .sombra em livro.css)
    sombra = document.createElement('div'); sombra.className = 'sombra'; sombra.setAttribute('aria-hidden', 'true');
    sombra.innerHTML = '<div class="sombra-folhas"></div><div class="sombra-abas">' + new Array(11).join('<i></i>') + '</div>';
    sombraAbas = sombra.lastChild.children;
    bloco.insertBefore(sombra, bloco.firstChild);
    grossuraEsq = document.createElement('div'); grossuraEsq.className = 'borda-esq';
    grossuraDir = document.createElement('div'); grossuraDir.className = 'borda-dir';
    lombada = document.createElement('div'); lombada.className = 'lombada';
    abas = document.createElement('nav'); abas.className = 'abas'; abas.setAttribute('aria-label', 'Livro de Regras');
    for (var n = 1; n <= 10; n++) {
      var a = document.createElement('a'); a.href = '#capitulo-' + n; a.textContent = String(n);
      abas.appendChild(a);
    }
    bloco.appendChild(grossuraEsq); bloco.appendChild(grossuraDir); bloco.appendChild(lombada); bloco.appendChild(abas);
  }

  function capituloDe(i) {
    var p = paginas[i];
    return p ? +(p.getAttribute('data-capitulo') || 0) : 0;
  }
  function paginasVisiveis() {
    if (geo.unica) return [atual];
    if (atual === 0) return [0];
    var e = atual % 2 === 1 ? atual : atual - 1;
    var l = [e]; if (e + 1 < paginas.length) l.push(e + 1);
    return l;
  }
  function atualizaPecas() {
    var n = paginas.length;
    var vis = paginasVisiveis();
    var prog = n > 1 ? vis[0] / (n - 1) : 0;
    var total = 26;
    var ge = Math.round(total * prog), gd = total - ge;
    if (vis[0] === 0) ge = 0;
    if (vis[vis.length - 1] === n - 1) gd = 0;
    grossuraEsq.style.width = ge + 'px';
    grossuraDir.style.width = gd + 'px';
    livroEl.style.setProperty('--grossura-esq', ge + 'px');
    livroEl.style.setProperty('--grossura-dir', gd + 'px');
    var fechadoCapa = !geo.unica && vis.length === 1 && vis[0] === 0;
    var fechadoFim = !geo.unica && vis.length === 1 && vis[0] === n - 1;
    livroEl.classList.toggle('fechado-capa', fechadoCapa);
    livroEl.classList.toggle('fechado-fim', fechadoFim);
    // as abas: a do capítulo aberto fica amarela
    var cap = 0;
    vis.forEach(function (i) { cap = Math.max(cap, capituloDe(i)); });
    var as = abas.children;
    for (var k = 0; k < as.length; k++) { as[k].classList.toggle('atual', k + 1 === cap); sombraAbas[k].classList.toggle('atual', k + 1 === cap); }
    // a página dupla sem a da direita (a contracapa sozinha à esquerda): as abas continuam na borda de fora
    btAnt.disabled = vis[0] === 0;
    btProx.disabled = vis[vis.length - 1] >= n - 1;
    folio.textContent = (vis[0] + 1) + ' / ' + n;
  }

  function preCarrega() {
    // as imagens da página dupla seguinte e da anterior, para a arte não piscar na virada
    var vis = paginasVisiveis(), de = Math.max(0, vis[0] - 2), ate = Math.min(paginas.length - 1, vis[vis.length - 1] + 2);
    for (var i = de; i <= ate; i++) soltaImagens(paginas[i]);
  }

  function aoMostrar() {
    atual = virada.pagina();
    atualizaPecas();
    preCarrega();
    // o grifo da busca fica na página dupla do resultado; virando para outra, ele sai
    if (termoMarca && paginaBusca >= 0 && paginasVisiveis().indexOf(paginaBusca) < 0) { termoMarca = ''; paginaBusca = -1; tiraGrifo(); }
    if (termoMarca) { marcaNasVisiveis(termoMarca); }
    salvaLugar();
    var vis = paginasVisiveis().map(function (i) { return paginas[i]; });
    ouvintes.forEach(function (fn) { guarda(function () { fn(vis, atual); }); });
  }

  function ancoraDe(i) {
    // o id mais próximo: o primeiro das páginas à vista, ou o último de antes
    var vis = paginasVisiveis();
    if (vis.indexOf(i) >= 0) for (var v = 0; v < vis.length; v++) { var e = paginas[vis[v]].querySelector('[data-id]'); if (e) return e.getAttribute('data-id'); }
    // a metade esquerda de uma abertura (sozinha, na página única) é do capítulo da metade direita
    if (paginas[i] && paginas[i].getAttribute('data-especial') === 'abertura-esq' && paginas[i + 1]) {
      var d = paginas[i + 1].querySelector('[data-id]'); if (d) return d.getAttribute('data-id');
    }
    for (var k = i; k >= 0; k--) {
      var p = paginas[k];
      var ids = p.querySelectorAll('[data-id]');
      if (ids.length) return (k === i ? ids[0] : ids[ids.length - 1]).getAttribute('data-id');
    }
    return 'capa';
  }
  var ultimoAlvo = null;
  function salvaLugar() {
    if (modo !== 'paginas') return;          // no corrido, quem guarda o lugar é a rolagem (guardaCorrido)
    var vis = paginasVisiveis();
    var id = ancoraDe(vis[0]);
    if (ultimoAlvo && vis.indexOf(idPagina[ultimoAlvo]) >= 0) id = ultimoAlvo; else ultimoAlvo = null;
    var l = lugarVisivel();
    grava({ ancora: id, bloco: l ? l.b : null, palavra: l ? l.n : 0 });
    if (history.replaceState) guarda(function () { history.replaceState(null, '', '#' + id); });
  }
  /* O lugar de uma página: o primeiro bloco dela e quantas palavras desse bloco ficaram nas páginas de antes.
     Quando a página começa com o resto de um bloco partido (um parágrafo, uma lista, a tabela do glossário),
     só o bloco levaria de volta à página onde ele começou; com as palavras, volta ao mesmo trecho. */
  function palavrasDe(e) {
    var n = (e.textContent.match(/\S+/g) || []).length;
    var r = e.querySelector('tr.repete');
    if (r) n -= (r.textContent.match(/\S+/g) || []).length;
    return n;
  }
  /* os pedaços do bloco b numa página (a página especial é ela mesma o bloco) */
  function pedacosDe(p, b) {
    var sel = '[data-b="' + b + '"]';
    return p.matches(sel) ? [p] : [].slice.call(p.querySelectorAll(sel));
  }
  function palavrasDoBloco(p, b) {
    var l = pedacosDe(p, b), n = 0;
    for (var i = 0; i < l.length; i++) n += palavrasDe(l[i]);
    return n;
  }
  function lugarDe(i) {
    var p = paginas[i];
    var e = p && (p.matches('[data-b]') ? p : p.querySelector('[data-b]'));
    if (!e) return null;
    var b = e.getAttribute('data-b'), n = 0;
    for (var k = 0; k < i; k++) n += palavrasDoBloco(paginas[k], b);
    return { b: b, n: n };
  }
  /* o lugar da página dupla à vista (a página em branco não tem bloco: vale a outra) */
  function lugarVisivel() {
    var vis = paginasVisiveis();
    for (var v = 0; v < vis.length; v++) { var l = lugarDe(vis[v]); if (l) return l; }
    return null;
  }
  /* a página que tem a palavra n do bloco b; -1 se o bloco ainda não chegou */
  function paginaDoLugar(pags, l) {
    var acum = 0, ultima = -1;
    for (var i = 0; i < pags.length; i++) {
      var w = palavrasDoBloco(pags[i], l.b);
      if (!w && !pedacosDe(pags[i], l.b).length) { if (ultima >= 0) break; continue; }
      ultima = i;
      if (acum + w > l.n) return i;
      acum += w;
    }
    return ultima;
  }

  function tiraGrifo() { document.querySelectorAll('#folhas mark.busca').forEach(function (m) { m.replaceWith(document.createTextNode(m.textContent)); }); }
  function marcaNasVisiveis(termo) {
    tiraGrifo();
    paginasVisiveis().forEach(function (i) { marcaTexto(paginas[i], termo); });
  }
  function marcaTexto(raiz, termo) {
    if (!termo) return;
    var alvo = dobra(termo);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), ns = [], n;
    while ((n = w.nextNode())) if (!n.parentNode.closest('.cabeca, .pe')) ns.push(n);
    ns.forEach(function (no) {
      var v = no.nodeValue, baixo = dobra(v);
      if (baixo.indexOf(alvo) < 0) return;
      var frag = document.createDocumentFragment(), pos = 0, j;
      while ((j = baixo.indexOf(alvo, pos)) >= 0) {
        if (j > pos) frag.appendChild(document.createTextNode(v.slice(pos, j)));
        var mk = document.createElement('mark'); mk.className = 'busca'; mk.textContent = v.slice(j, j + alvo.length);
        frag.appendChild(mk); pos = j + alvo.length;
      }
      if (pos < v.length) frag.appendChild(document.createTextNode(v.slice(pos)));
      no.parentNode.replaceChild(frag, no);
    });
  }
  /* minúsculas e sem acento, sem mudar o tamanho do texto */
  function dobra(s) {
    var o = '';
    for (var i = 0; i < s.length; i++) { var c = s.charAt(i); var d = c.normalize ? c.normalize('NFD').charAt(0) : c; o += d.toLowerCase(); }
    return o;
  }

  /* Vai à página i sem a animação. Se a folha está virando, espera ela parar: a biblioteca, no fim da
     animação, ainda avança uma página a partir de onde estiver, e o livro chegava uma dupla além.
     "Voltar" guarda o lugar (bloco e palavra), não o número da página, que muda quando a janela muda. */
  function vaPara(i, guardaVolta) {
    if (i == null || i < 0 || !virada) return;
    if (guardaVolta) { pilhaVoltar.push(lugarVisivel() || { i: atual }); btVoltar.hidden = false; }
    (function tenta(v) {
      if (v !== virada) return;
      if (v.ocupada()) { setTimeout(function () { tenta(v); }, 60); return; }
      v.vaPara(i);
      setTimeout(aoMostrar, 0);
    })(virada);
  }
  /* Durante a entrega, o trecho do link pode não ter chegado: o destino fica guardado e é cumprido
     quando chegar (cumprePendente, a cada entrega). */
  var pendente = null, emEntrega = true;
  function saltaPara(id, guardaVolta) {
    if (!(id in idPagina) || !virada) {
      var noLivro = document.getElementById(id);
      if (!emEntrega || !noLivro || !fonte.contains(noLivro)) return false;
      pendente = { id: id, volta: guardaVolta };
      ultimoAlvo = id;
      return true;
    }
    pendente = null;
    ultimoAlvo = id;
    vaPara(idPagina[id], guardaVolta);
    return true;
  }
  function cumprePendente() {
    if (!pendente || !virada || !(pendente.id in idPagina)) return;
    var p = pendente; pendente = null;
    saltaPara(p.id, p.volta);
  }

  /* ================================================================== */
  /* o painel, a busca e os modos                                       */
  /* ================================================================== */
  var focoAntes = null;
  function abrePainel() {
    focoAntes = document.activeElement;
    painel.hidden = false; atualizaBusca();
    setTimeout(function () { busca.focus(); }, 0);
  }
  function fechaPainel() {
    if (painel.hidden) return;
    painel.hidden = true;
    var volta = focoAntes && focoAntes.isConnected && focoAntes.offsetParent ? focoAntes : document.getElementById('bt-sumario');
    focoAntes = null;
    if (volta && volta.focus) volta.focus();
  }
  /* com o painel aberto, Tab e Shift+Tab rodam dentro dele */
  function prendeFoco(e) {
    var l = [].filter.call(painel.querySelectorAll('a[href], button, input'), function (x) { return x.offsetParent !== null; });
    if (!l.length) return;
    var i = l.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); }
    else if (!e.shiftKey && (i < 0 || i === l.length - 1)) { e.preventDefault(); l[0].focus(); }
  }

  function atualizaBusca() { if (!painel.hidden && busca.value.trim().length >= 2) fazBusca(); }
  function fazBusca() {
    var q = busca.value.trim();
    resultados.innerHTML = '';
    if (q.length < 2) { painelSum.hidden = false; return; }
    painelSum.hidden = true;
    var alvo = dobra(q).replace(/\s+/g, ' '), achados = 0;
    var tt = livroTodo(), t = tt.t, tb = tt.d, k = -1;
    while ((k = tb.indexOf(alvo, k + 1)) >= 0 && achados < 150) {
      achados++;
      var i = paginaDaPosicao(tt, k);
      var ini = Math.max(0, k - 48), fim = Math.min(t.length, k + alvo.length + 68);
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#';
      var pg = document.createElement('span'); pg.className = 'pg'; pg.textContent = String(i + 1);
      var tx = document.createElement('span');
      tx.appendChild(document.createTextNode((ini > 0 ? '…' : '') + t.slice(ini, k)));
      var mk = document.createElement('mark'); mk.textContent = t.slice(k, k + alvo.length); tx.appendChild(mk);
      tx.appendChild(document.createTextNode(t.slice(k + alvo.length, fim) + (fim < t.length ? '…' : '')));
      a.appendChild(pg); a.appendChild(tx);
      (function (pagina, termo) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          termoMarca = termo; paginaBusca = pagina;
          fechaPainel();
          if (modo === 'corrido') modoPaginas();
          document.dispatchEvent(new CustomEvent('livro:busca', { detail: { pagina: pagina, termo: termo } }));
          vaPara(pagina, true);
        });
      })(i, q);
      li.appendChild(a); resultados.appendChild(li);
    }
  }

  var modo = 'paginas';
  function modoCorrido(idInicial) {
    var id = idInicial || (virada ? ancoraDe(paginasVisiveis()[0]) : null);
    modo = 'corrido';
    raiz.classList.add('modo-corrido');
    soltaImagens(fonte, true);
    mesa.hidden = true;
    btVoltar.hidden = !pilhaCorrido.length;
    btModo.textContent = 'Ler em páginas';
    grava({ modo: 'corrido' });
    var alvo = id && document.getElementById(id);
    if (alvo) alvo = alvo.closest('section.especial') || alvo;
    if (alvo) window.scrollTo(0, Math.max(0, alvo.getBoundingClientRect().top + window.pageYOffset - 24)); else window.scrollTo(0, 0);
  }
  function modoPaginas() {
    var id = idCorridoVisivel();
    modo = 'paginas';
    raiz.classList.remove('modo-corrido');
    mesa.hidden = false;
    btModo.textContent = 'Ler corrido';
    grava({ modo: 'paginas' });
    btVoltar.hidden = !pilhaVoltar.length;
    var g = geometria();
    // a janela mudou enquanto se lia corrido: as páginas são refeitas no tamanho novo
    if (!virada || g.chave !== chaveGeo) { chaveGeo = g.chave; lugarResize = null; monta(id); }
    else if (id) saltaPara(id, false);
  }
  function idCorridoVisivel() {
    var l = fonte.querySelectorAll('[id]'), melhor = null;
    for (var i = 0; i < l.length; i++) {
      var r = l[i].getBoundingClientRect();
      if (r.top > 80) break;
      melhor = l[i].id;
    }
    return melhor;
  }
  /* no corrido, o lugar é o id mais perto do alto da tela: guardado como âncora e posto no endereço,
     para recarregar a página voltar ao corrido e ao mesmo trecho */
  var tempoCorrido = null;
  function guardaCorrido() {
    if (modo !== 'corrido') return;
    clearTimeout(tempoCorrido);
    tempoCorrido = setTimeout(function () {
      if (modo !== 'corrido') return;
      var id = idCorridoVisivel() || 'capa';
      grava({ ancora: id, bloco: null, palavra: 0 });
      if (history.replaceState) guarda(function () { history.replaceState(history.state, '', '#' + id); });
    }, 250);
  }

  /* ================================================================== */
  /* a montagem                                                         */
  /* ================================================================== */
  /* As páginas prontas de cada tamanho já visto nesta visita (as últimas três): voltar a um tamanho é só
     entregar as páginas de novo à virada, sem medir nem dividir nada. */
  var paginasPorChave = {}, ordemChaves = [], montaAtual = 0;
  function guardaPaginas(chave, lista) {
    paginasPorChave[chave] = lista;
    ordemChaves = ordemChaves.filter(function (x) { return x !== chave; }).concat(chave);
    while (ordemChaves.length > 3) delete paginasPorChave[ordemChaves.shift()];
  }
  function indexa(lista) {
    idPagina = {};
    for (var i = 0; i < lista.length; i++) {
      var ids = lista[i].querySelectorAll('[data-id]');
      for (var k = 0; k < ids.length; k++) { var id = ids[k].getAttribute('data-id'); if (!(id in idPagina)) idPagina[id] = i; }
    }
  }
  function monta(idAlvo, lugarAlvo) {
    var esta = ++montaAtual;
    duplasMarcadas = {};
    cacheMaior = {};                       // as medidas de antes são de outro tamanho de página
    geo = geometria();
    if (!itens) itens = montaItens();
    var t0 = performance.now();
    var primeira = !virada, velha = !!virada;   // velha: a virada que está aí é do tamanho de antes
    // ao refazer (a janela mudou), o livro antigo some até o novo chegar: com o tamanho novo ele sairia quebrado
    if (primeira) { aplicaGeometria(livroEl, geo); capaProvisoria(); } else raiz.classList.add('refazendo');
    emEntrega = true;
    raiz.classList.add('paginando');
    idPagina = {}; textoPagina = []; textoTodo = null;
    function inicioDe(pags) {
      if (lugarAlvo && lugarAlvo.b != null) return paginaDoLugar(pags, lugarAlvo);
      if (idAlvo) { return idAlvo in idPagina ? idPagina[idAlvo] : -1; }
      return 0;
    }
    function pronto() {
      raiz.classList.remove('paginando');
      window.__tempoPaginacao = performance.now() - t0;
      emEntrega = false;
      cumprePendente();
      atualizaBusca();
      window.Livro.pronto = true;
      document.dispatchEvent(new CustomEvent('livro:pronto', { detail: { paginas: paginas.length } }));
    }
    // a primeira vez: as páginas guardadas na visita anterior, se valem para este tamanho
    if (primeira && !monta.semGuardadas) {
      criaEstudio();
      var promessa = leGuardadasPaginas();
      if (estudio) { estudio.remove(); estudio = null; }
      if (promessa) {
        promessa.then(function (l) {
          if (esta !== montaAtual) return;
          if (!l) { monta.semGuardadas = true; monta(idAlvo, lugarAlvo); return; }
          indexa(l);
          guardaPaginas(geo.chave, l);
          criaVirada(l, Math.max(0, inicioDe(l)));
          pronto();
        });
        return;
      }
    }
    // um tamanho já visto: as páginas dele, prontas
    var guardadas = paginasPorChave[geo.chave];
    if (guardadas) {
      setTimeout(function () {
        if (esta !== montaAtual) return;
        indexa(guardadas);
        criaVirada(guardadas, Math.max(0, inicioDe(guardadas)));
        pronto();
      }, 0);
      return;
    }
    // a entrega: a virada nasce assim que chega a página onde a pessoa está (na abertura e ao mudar de
    // tamanho), e as outras vão chegando em partes
    function entrega(pags, fim) {
      if (esta !== montaAtual) return;
      var lista = acabaPaginas(pags.slice());
      if (!virada || velha) {
        var ini = inicioDe(lista);
        if (ini < 0 && !fim) return;                  // o trecho onde a pessoa está ainda não chegou
        criaVirada(lista, Math.max(0, ini)); velha = false;
      } else trocaPaginas(lista);
    }
    paginar(function (pags) {
      if (esta !== montaAtual) return;
      entrega(pags, true);
      guardaPaginas(geo.chave, paginas);
      pronto();
      var lista = paginas, chave = geo.chave;
      setTimeout(function () { if (paginasPorChave[chave] === lista) gravaPaginas(chave, lista); }, 1500);
    }, function (pags) {
      if (pags.length < 2) return;
      var copia = pags.slice();
      setTimeout(function () { if (esta !== montaAtual || !emEntrega) return; entrega(copia, false); }, 0);
    });
  }
  function criaVirada(lista, inicio) {
    if (!window.__tPrimeiraVirada) window.__tPrimeiraVirada = performance.now();
    paginas = lista;
    trocaPendente = null;                  // uma troca que esperava a folha parar é da virada de antes
    if (virada) { virada.destroi(); virada = null; }
    aplicaGeometria(livroEl, geo);
    raiz.classList.remove('refazendo');
    folhas.innerHTML = '';
    var alvoLib = document.createElement('div'); alvoLib.className = 'alvo-virada';
    folhas.appendChild(alvoLib);
    montaPecas();
    virada = Virada.cria(alvoLib, {
      largura: geo.w, altura: geo.h, paginas: paginas, paginaUnica: geo.unica, inicio: inicio,
      aoVirar: function () { aoMostrar(); },
      antesDeVirar: function (destino) { return antesDeVirar(destino); }
    });
    virada.som(le().som !== false);
    atual = virada.pagina();
    lugarResize = lugarPendente; paginaResize = lugarPendente ? atual : -1; lugarPendente = null;
    aoMostrar();
    cumprePendente();
  }
  /* entrega mais páginas à virada sem mexer onde a pessoa está; espera a folha parar */
  var trocaPendente = null;
  function trocaPaginas(lista) {
    trocaPendente = lista;
    if (virada.ocupada()) { setTimeout(function () { if (trocaPendente) trocaPaginas(trocaPendente); }, 120); return; }
    paginas = trocaPendente; trocaPendente = null;
    virada.troca(paginas);
    atualizaPecas();
    preCarrega();
    cumprePendente();
    atualizaBusca();
  }

  /* enquanto as páginas são feitas, o livro fechado mostra a capa */
  function capaProvisoria() {
    var capa = fonte.querySelector('section.capa');
    if (!capa) return;
    folhas.innerHTML = '';
    var p = copia(capa);
    soltaImagens(p);
    p.classList.add('pagina', 'provisoria');
    p.style.position = 'absolute';
    p.style.left = geo.unica ? '0' : geo.w + 'px';
    p.style.top = '0';
    folhas.appendChild(p);
    livroEl.classList.add('fechado-capa');
    montaPecas();   // a sombra na mesa já embaixo da capa (a grossura e as abas ficam escondidas com o livro fechado)
  }

  /* o efeito da regra 7 (a folha que trava) é decidido aqui: efeitos.js registra quem quer travar */
  var travas = [];
  function antesDeVirar(destino) {
    for (var i = 0; i < travas.length; i++) { var r = guarda(function () { return travas[i](destino); }); if (r) return r; }
    return null;
  }

  function frente() { if (virada) virada.frente(); }
  function tras() { if (virada) virada.tras(); }

  /* Ao mudar o tamanho, o livro volta ao lugar da página à vista. Se a janela muda de novo sem a pessoa
     virar a página, vale o lugar de antes, e não o começo da página nova: senão, cada ida e volta de
     tamanho escorregaria um pouco para trás. */
  var tempoResize = null, chaveGeo = null, lugarResize = null, paginaResize = -1, lugarPendente = null;
  function aoRedimensionar() {
    clearTimeout(tempoResize);
    tempoResize = setTimeout(function () {
      if (modo !== 'paginas') return;                      // no corrido, quem refaz é a volta às páginas
      if (virada && virada.ocupada()) { aoRedimensionar(); return; }   // a folha virando: o lugar é o de onde ela chega
      var g = geometria();
      if (g.chave === chaveGeo) return;
      chaveGeo = g.chave;
      // a virada ainda não existe (o livro abriu longe da capa e o trecho não chegou): recomeça com o mesmo alvo
      if (!virada) { monta(alvoInicial.id, alvoInicial.lugar); return; }
      var l = lugarResize && atual === paginaResize ? lugarResize : lugarVisivel();
      lugarPendente = l;
      monta(l ? null : ancoraDe(paginasVisiveis()[0]), l);
    }, 180);
  }

  function liga() {
    btProx.addEventListener('click', frente);
    btAnt.addEventListener('click', tras);
    document.getElementById('bt-sumario').addEventListener('click', abrePainel);
    document.getElementById('bt-fechar').addEventListener('click', fechaPainel);
    btModo.addEventListener('click', function () { fechaPainel(); if (modo === 'paginas') modoCorrido(); else modoPaginas(); });
    btVoltar.addEventListener('click', function () {
      if (modo === 'corrido') {
        var y = pilhaCorrido.pop();
        if (y != null) window.scrollTo(0, y);
        btVoltar.hidden = !pilhaCorrido.length;
        return;
      }
      var v = pilhaVoltar.pop();
      if (v) vaPara(v.b != null ? paginaDoLugar(paginas, v) : v.i, false);
      btVoltar.hidden = !pilhaVoltar.length;
    });
    btSom.addEventListener('click', function () {
      var ligado = !(btSom.getAttribute('aria-pressed') === 'true');
      btSom.setAttribute('aria-pressed', String(ligado));
      if (virada) virada.som(ligado);
      grava({ som: ligado });
    });
    painel.addEventListener('click', function (e) { if (e.target === painel) fechaPainel(); });
    busca.addEventListener('input', fazBusca);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !painel.hidden) { fechaPainel(); return; }
      if (e.key === 'Tab' && !painel.hidden) { prendeFoco(e); return; }
      if (modo !== 'paginas' || !painel.hidden) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); frente(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); tras(); }
    });
    // os links: sumário, regras, capítulos, glossário, abas, painel
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.closest('#resultados')) return;
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (!id) return;
      if (modo === 'corrido') {
        if (a.closest('#painel')) { fechaPainel(); }
        pilhaCorrido.push(window.pageYOffset);
        btVoltar.hidden = false;
        return; // o navegador rola até o id
      }
      e.preventDefault();
      fechaPainel();
      termoMarca = '';
      saltaPara(id, true);
    });
    window.addEventListener('resize', aoRedimensionar);
    window.addEventListener('hashchange', function () {
      if (modo !== 'paginas') return;
      var id = decodeURIComponent((location.hash || '').slice(1));
      if (id && id !== ultimoAlvo) { termoMarca = ''; saltaPara(id, true); }
    });
    window.addEventListener('scroll', guardaCorrido, { passive: true });
  }

  /* ================================================================== */
  /* a entrada                                                          */
  /* ================================================================== */
  window.Livro = {
    paginas: function () { return paginas; },
    geometria: function () { return geo; },
    paginasVisiveis: function () { return paginasVisiveis().map(function (i) { return paginas[i]; }); },
    indiceDoId: function (id) { return idPagina[id]; },
    aoMostrar: function (fn) { ouvintes.push(fn); },
    trava: function (fn) { travas.push(fn); },
    virada: function () { return virada; },
    modo: function () { return modo; },
    vaPara: function (i) { vaPara(i, false); },
    saltaPara: function (id) { return saltaPara(id, false); },
    textoDaPagina: function (i) { return textoDa(i); },
    menosMovimento: menosMovimento,
    pronto: false
  };

  var alvoInicial = { id: null, lugar: null };
  function comeca() {
    raiz.classList.add('com-js');
    adiaImagens(fonte);
    mesa.hidden = false; barra.hidden = false;
    var salvo = le();
    btSom.setAttribute('aria-pressed', String(salvo.som !== false));
    liga();
    var hash = decodeURIComponent((location.hash || '').slice(1));
    var alvo = hash || salvo.ancora || null;
    geo = geometria(); chaveGeo = geo.chave;
    // o corrido fica guardado; um endereço que não foi o livro que gravou (um link de fora) abre em páginas
    if (salvo.modo === 'corrido' && (!hash || hash === salvo.ancora)) {
      itens = montaItens();
      modoCorrido(alvo);
      monta(alvo);
      return;
    }
    // o endereço que o próprio livro gravou vale o bloco guardado, que é mais exato
    var doLivro = !hash || hash === salvo.ancora;
    if (hash) ultimoAlvo = hash;
    alvoInicial = { id: alvo, lugar: doLivro && salvo.bloco != null ? { b: salvo.bloco, n: +salvo.palavra || 0 } : null };
    monta(alvoInicial.id, alvoInicial.lugar);
  }
  // as letras primeiro: a medida depende delas
  var letras = ['15px Newsreader', 'italic 15px Newsreader', '600 15px Newsreader', 'italic 600 15px Newsreader', '30px Anton', '700 10.5px "Courier Prime"', '10.5px "Courier Prime"'];
  if (document.fonts && document.fonts.load) {
    var cargas = letras.map(function (f) { return document.fonts.load(f).catch(function () {}); });
    Promise.race([Promise.all(cargas), new Promise(function (ok) { setTimeout(ok, 3000); })]).then(comeca);
  } else comeca();
})();

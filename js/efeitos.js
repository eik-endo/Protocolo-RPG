/* Livro de Regras · os seis efeitos. Cada um acontece uma vez por visita, na primeira vez que a página dele abre;
   é curto e nunca esconde o texto. Com menos movimento, não acontece: a página aparece no estado final.
   No "Ler corrido" e na impressão, também não: os efeitos só mexem nas páginas do livro aberto. */
(function () {
  'use strict';
  if (!window.Livro) return;
  var feito = {};
  var porBusca = false;

  function menos() { return Livro.menosMovimento(); }
  function tem(paginas, sel) { for (var i = 0; i < paginas.length; i++) if (paginas[i].matches(sel) || paginas[i].querySelector(sel)) return paginas[i]; return null; }
  function uma(nome, fn) { if (feito[nome]) return; feito[nome] = true; if (!menos()) fn(); }

  /* 1. A luz do HPS cai (regra 4): a página dupla escurece, o isqueiro acende perto do "Na mesa", a luz volta */
  function isqueiro(paginas) {
    var p = tem(paginas, '[data-id="regra-4"]');
    if (!p) return;
    uma('isqueiro', function () {
      var h = p.querySelector('[data-id="regra-4"]');
      var mesa = null, e = h;
      // o "Na mesa" da regra 4: o primeiro .exemplo depois do título, na mesma página
      var todos = p.querySelectorAll('.exemplo-inicio');
      for (var i = 0; i < todos.length; i++) if (h.compareDocumentPosition(todos[i]) & Node.DOCUMENT_POSITION_FOLLOWING) { mesa = todos[i]; break; }
      paginas.forEach(function (pg) {
        var v = document.createElement('div'); v.className = 'efeito-escuro'; v.setAttribute('aria-hidden', 'true');
        pg.appendChild(v);
        setTimeout(function () { v.remove(); }, 2300);
      });
      // mede um instante depois: a biblioteca só mostra a página no quadro seguinte
      if (mesa) setTimeout(function () {
        var rp = p.getBoundingClientRect(), rm = mesa.getBoundingClientRect();
        var s = rp.width / p.offsetWidth || 1;
        var l = document.createElement('div'); l.className = 'efeito-isqueiro'; l.setAttribute('aria-hidden', 'true');
        l.style.left = ((rm.left - rp.left) / s + 40) + 'px';
        l.style.top = ((rm.top - rp.top) / s + 10) + 'px';
        p.appendChild(l);
        setTimeout(function () { l.remove(); }, 2200);
      }, 80);
    });
  }

  /* 2. O elevador parado (regra 7): a folha que chega à página dela para no meio da virada e termina.
     Só quando a virada vem de clique, tecla ou botão (o arrasto passa pela biblioteca e não chega aqui). */
  Livro.trava(function (destino) {
    // na página única a folha não trava (a biblioteca só dobra a folha no livro aberto): o efeito espera o livro aberto
    if (feito.elevador || menos() || Livro.geometria().unica) return null;
    var l = Livro.paginas(), alvo = [l[destino], l[destino + 1]].filter(Boolean);
    if (!tem(alvo, '[data-id="regra-7"]')) return null;
    feito.elevador = true;
    return { espera: 500 };
  });

  /* 3. As páginas de combate: os escorridos descem do alto, uma vez; depois ficam parados */
  function escorridos(paginas) {
    var es = [];
    paginas.forEach(function (pg) { var e = pg.querySelector('.escorridos'); if (e) es.push(e); });
    if (!es.length) return;
    if (feito.escorridos || menos()) return;
    feito.escorridos = true;
    es.forEach(function (e) { e.classList.add('descendo'); setTimeout(function () { e.classList.remove('descendo'); }, 2400); });
  }

  /* 4. A abertura do capítulo 4: os cinco olhos piscam, um depois do outro */
  function olhos(paginas) {
    var ss = [];
    paginas.forEach(function (pg) { pg.querySelectorAll('.olhos-que-piscam').forEach(function (s) { ss.push(s); }); });
    if (!ss.length) return;
    uma('olhos', function () { ss.forEach(function (s) { s.classList.remove('pisca'); void s.getBoundingClientRect(); s.classList.add('pisca'); }); });
  }

  /* 5. A abertura do capítulo 9: um flash de câmera, que some e deixa as fotos à mostra */
  function flash(paginas) {
    if (!tem(paginas, '.abertura.cap-9')) return;
    uma('flash', function () {
      paginas.forEach(function (pg) {
        if (!pg.classList.contains('cap-9')) return;
        var f = document.createElement('div'); f.className = 'efeito-flash'; f.setAttribute('aria-hidden', 'true');
        pg.appendChild(f);
        setTimeout(function () { f.remove(); }, 1000);
      });
    });
  }

  /* 6. "O fim", no capítulo 10: o nome começa borrado e fica nítido em um segundo e meio.
     Quem chega pela busca vê o nome nítido. */
  function nome(paginas) {
    var p = tem(paginas, '.nome-borrado');
    if (!p) return;
    if (porBusca) { feito.nome = true; return; }
    uma('nome', function () {
      var n = p.querySelector('.nome-borrado');
      n.classList.add('borrado');
      void n.getBoundingClientRect();
      requestAnimationFrame(function () { requestAnimationFrame(function () { n.classList.add('nitido'); }); });
      setTimeout(function () { n.classList.remove('borrado', 'nitido'); }, 1800);
    });
  }

  document.addEventListener('livro:busca', function (e) {
    porBusca = true;
    setTimeout(function () { porBusca = false; }, 600);
  });

  Livro.aoMostrar(function (paginas) {
    if (Livro.modo() !== 'paginas') return;
    isqueiro(paginas); escorridos(paginas); olhos(paginas); flash(paginas); nome(paginas);
  });
  window.LivroEfeitos = { feitos: function () { return Object.keys(feito); } };
})();

(function() {
  window.SF = window.SF || {};

  var paginaAtual = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();

  /* Data automática no fuso de Angola */
  function preencherData() {
    var el = document.getElementById("data-atual");
    if (!el) return;
    el.textContent = new Intl.DateTimeFormat("pt-AO", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
      timeZone: "Africa/Luanda"
    }).format(new Date());
  }

  function injetarLayout() {
    var headerMount = document.getElementById("header-mount");
    if (headerMount) {
      headerMount.innerHTML =
        '<header class="site-header">' +
          '<div class="header-inner">' +
            '<a href="/index.html" class="brand">' +
              '<img src="/assets/logo-header.png" alt="Sem Filtro" class="brand-logo" ' +
              'onerror="this.style.display=\'none\';document.getElementById(\'brand-fallback\').style.display=\'inline-block\';">' +
              '<span id="brand-fallback" class="brand-fallback" style="display:none">SEM FILTRO</span>' +
            '</a>' +
            '<button class="icon-btn" id="btn-pesquisa" aria-label="Pesquisar">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">' +
                '<circle cx="11" cy="11" r="7"></circle>' +
                '<line x1="16.5" y1="16.5" x2="21" y2="21"></line>' +
              '</svg>' +
            '</button>' +
          '</div>' +
          '<div class="date-strip">' +
            '<span id="data-atual"></span>' +
            '<span class="dot"></span>' +
            '<span>Compromisso com a Verdade</span>' +
          '</div>' +
        '</header>' +
        '<div class="ticker-strip">' +
          '<span class="ticker-label">Última Hora</span>' +
          '<div class="ticker-viewport"><div class="ticker-track" id="ticker-track"></div></div>' +
        '</div>';
    }

    var btnPesquisa = document.getElementById("btn-pesquisa");
    if (btnPesquisa) {
      btnPesquisa.addEventListener("click", function() {
        window.location.href = "/pesquisa.html";
      });
    }

    var navMount = document.getElementById("nav-mount");
    if (navMount) {
      var isHome = paginaAtual === "" || paginaAtual === "index.html";
      var isCat = paginaAtual === "categorias.html";
      var isCont = paginaAtual === "contribuir.html";
      var isNotif = paginaAtual === "notificacoes.html";
      var isPerf = paginaAtual === "perfil.html";

      navMount.innerHTML =
        '<nav class="bottom-nav">' +
          '<a href="/index.html" class="nav-item' + (isHome ? ' active' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V21h14V9.5"></path></svg>' +
            '<span>Início</span>' +
          '</a>' +
          '<a href="/categorias.html" class="nav-item' + (isCat ? ' active' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="7" height="7" rx="1"></rect><rect x="14" y="4" width="7" height="7" rx="1"></rect><rect x="3" y="13" width="7" height="7" rx="1"></rect><rect x="14" y="13" width="7" height="7" rx="1"></rect></svg>' +
            '<span>Categorias</span>' +
          '</a>' +
          '<a href="/contribuir.html" class="nav-item cta' + (isCont ? ' active' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>' +
            '<span>Contribuir</span>' +
          '</a>' +
          '<a href="/notificacoes.html" class="nav-item' + (isNotif ? ' active' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.7 21a2 2 0 0 1-3.4 0"></path></svg>' +
            '<span>Notificações</span>' +
          '</a>' +
          '<a href="/perfil.html" class="nav-item' + (isPerf ? ' active' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"></circle><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"></path></svg>' +
            '<span>Perfil</span>' +
          '</a>' +
        '</nav>';
    }

    var footerMount = document.getElementById("footer-mount");
    if (footerMount) {
      footerMount.innerHTML =
        '<footer class="site-footer">' +
          '<div class="footer-inner">' +
            '<div class="footer-col">' +
              '<h4>Secções</h4>' +
              '<ul>' +
                '<li><a href="/categorias.html?cat=Pol%C3%ADtica">Política</a></li>' +
                '<li><a href="/categorias.html?cat=Regi%C3%B5es">Regiões</a></li>' +
                '<li><a href="/categorias.html?cat=Sociedade">Sociedade</a></li>' +
                '<li><a href="/categorias.html?cat=Economia">Economia</a></li>' +
                '<li><a href="/categorias.html?cat=Cultura">Cultura</a></li>' +
                '<li><a href="/categorias.html?cat=Desporto">Desporto</a></li>' +
                '<li><a href="/categorias.html?cat=Entrevista">Entrevista</a></li>' +
                '<li><a href="/categorias.html?cat=Reportagem">Reportagem</a></li>' +
                '<li><a href="/categorias.html?cat=Opini%C3%A3o">Opinião</a></li>' +
                '<li><a href="/categorias.html?cat=Mundo">Mundo</a></li>' +
              '</ul>' +
            '</div>' +
            '<div class="footer-col">' +
              '<h4>Redes e Contacto</h4>' +
              '<ul>' +
                '<li><a href="https://www.facebook.com/semfiltrosverdade" id="https://www.facebook.com/semfiltrosverdade">Facebook</a></li>' +
                '<li><a href="https://www.instagram.com/semfiltro.newss?cnvx=enF0aTN4N241Y2pq&utm_source=qr" id="https://www.instagram.com/semfiltro.newss?cnvx=enF0aTN4N241Y2pq&utm_source=qr">Instagram</a></li>' +
                '<li><a class="footer-text" href="https://wa.me/244954966492" target="_blank" rel="noopener">WhatsApp: +244 954 966 492</a></li>' +
              '</ul>' +
            '</div>' +
            '<div class="footer-col">' +
              '<h4>Parceiros</h4>' +
              '<ul>' +
                '<li><a href="#">Kianda Money</a></li>' +
                '<li><a href="#">Sem Filtros</a></li>' +
              '</ul>' +
            '</div>' +
          '</div>' +
          '<div class="footer-bottom">' +
            '<span>Sem Filtros &copy; 2026</span>' +
            '<span>Compromisso com a Verdade</span>' +
          '</div>' +
        '</footer>';
    }

    if (!document.getElementById("article-overlay")) {
      var overlay = document.createElement("div");
      overlay.id = "article-overlay";
      overlay.className = "article-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML =
        '<div class="article-topbar">' +
          '<button class="back-btn" id="btn-fechar-artigo">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4">' +
              '<polyline points="15 18 9 12 15 6"></polyline>' +
            '</svg>' +
            'Voltar' +
          '</button>' +
          '<span style="font-weight:800;font-size:14px;letter-spacing:.04em">SEM FILTRO</span>' +
        '</div>' +
        '<div class="article-container">' +
          '<article class="article-card" id="article-card"></article>' +
        '</div>';
      document.body.appendChild(overlay);
    }

    preencherData();
  }

  window.SF.artigos = [];
  window.SF.mapaArtigos = {};

  function publicarArtigos(listaNormalizada) {
    var ordenada = listaNormalizada.slice().sort(function(a, b) {
      var da = SF.paraData(a.criadoEm) || new Date(0);
      var db = SF.paraData(b.criadoEm) || new Date(0);
      return db - da;
    });

    window.SF.artigos = ordenada;
    window.SF.mapaArtigos = {};
    ordenada.forEach(function(a) { window.SF.mapaArtigos[a.id] = a; });

    var track = document.getElementById("ticker-track");
    if (track) {
      var itens = ordenada.slice(0, 5).map(function(a) {
        return "<span>" + SF.escapar(a.titulo) + "</span>";
      }).join("");
      track.innerHTML = itens + itens;
    }

    window.dispatchEvent(new CustomEvent("sf:articles-updated", {
      detail: { artigos: ordenada, mapa: window.SF.mapaArtigos }
    }));
  }

  function arrancarComReserva() {
    var reserva = (window.SF.ARTIGOS_RESERVA || []).map(function(a) {
      return SF.normalizarArtigo(a.id, a);
    });
    publicarArtigos(reserva);
  }

  function ligarFirestore() {
    if (!window.SF.db) return;
    window.SF.db.collection("articles").onSnapshot(function(snapshot) {
      if (snapshot.empty) return;
      var lista = [];
      snapshot.forEach(function(doc) {
        lista.push(SF.normalizarArtigo(doc.id, doc.data()));
      });
      publicarArtigos(lista);
    }, function(erro) {
      console.warn("Firestore indisponível, a manter notícias de reserva:", erro);
    });
  }

  document.addEventListener("DOMContentLoaded", function() {
    injetarLayout();
    arrancarComReserva();
    ligarFirestore();
  });
})();

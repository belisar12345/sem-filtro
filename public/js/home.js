(function() {
  window.SF = window.SF || {};
  var timers = [];

  function limparTimers() {
    timers.forEach(function(t) { clearInterval(t); });
    timers = [];
  }

  function ativarMiniCarrosseis(lista, prefixoId) {
    lista.forEach(function(a, idx) {
      if (a.imagens && a.imagens.length > 1) {
        var imgEl = document.getElementById(prefixoId + "-img-" + idx);
        var counterEl = document.getElementById(prefixoId + "-counter-" + idx);
        if (imgEl) {
          var t = SF.iniciarMiniCarrossel(imgEl, a.imagens, counterEl);
          if (t) timers.push(t);
        }
      }
    });
  }

  function renderizarHome(artigos) {
    limparTimers();
    if (!artigos || artigos.length === 0) return;

    var destaque = artigos.filter(function(a) { return a.destaque; })[0] || artigos[0];
    var secundarios = artigos.filter(function(a) { return a.id !== destaque.id; }).slice(0, 2);
    var idsSec = secundarios.map(function(a) { return a.id; });
    var restantes = artigos.filter(function(a) {
      return a.id !== destaque.id && idsSec.indexOf(a.id) === -1;
    });

    var heroImgs = destaque.imagens && destaque.imagens.length
      ? destaque.imagens
      : [SF.fallbackUrl(destaque.id)];

    var slidesHtml = heroImgs.map(function(url, i) {
      return '<div class="hero-slide' + (i === 0 ? ' active' : '') + '">' +
        SF.imgTag(url, destaque.titulo, destaque.id + "-slide-" + i) +
      '</div>';
    }).join("");

    var dotsHtml = heroImgs.length > 1
      ? '<div class="slider-dots" id="slider-dots">' + heroImgs.map(function(_, i) {
          return '<span class="' + (i === 0 ? 'active' : '') + '" data-dot="' + i + '"></span>';
        }).join("") + '</div>'
      : "";

    var counterHtml = heroImgs.length > 1
      ? '<span class="img-counter" id="hero-counter">1/' + heroImgs.length + '</span>'
      : "";

    var conteudoHtml = (destaque.conteudo || []).map(function(p) {
      return '<p class="hero-summary">' + SF.escapar(p) + '</p>';
    }).join("");

    document.getElementById("hero").innerHTML =
      '<article class="hero-card">' +
        '<div class="hero-media" data-open-id="' + SF.escapar(destaque.id) + '">' +
          slidesHtml +
          '<span class="hero-overlay-badge">' + SF.escapar(destaque.categoria) + '</span>' +
          counterHtml +
          dotsHtml +
        '</div>' +
        '<div class="hero-body" data-open-id="' + SF.escapar(destaque.id) + '">' +
          '<span class="kicker">' + SF.escapar(destaque.kicker || destaque.categoria) + '</span>' +
          '<h1 class="hero-title">' + SF.escapar(destaque.titulo) + '</h1>' +
          '<p class="hero-summary-lead">' + SF.escapar(destaque.resumoLead || destaque.resumo) + '</p>' +
          conteudoHtml +
          '<div class="meta-line">' +
            '<span>' + SF.escapar(destaque.autorNome) + '</span>' +
            '<span>•</span>' +
            '<time>' + SF.escapar(SF.formatarData(destaque.criadoEm)) + '</time>' +
          '</div>' +
          '<button class="btn-read" type="button" data-open-id="' + SF.escapar(destaque.id) + '">Ler notícia completa</button>' +
        '</div>' +
      '</article>';

    (function() {
      var slideAtual = 0;
      var slides = document.querySelectorAll(".hero-slide");
      var dots = document.querySelectorAll("#slider-dots span");
      var counterEl = document.getElementById("hero-counter");
      if (slides.length <= 1) return;

      function irPara(idx) {
        slideAtual = (idx + slides.length) % slides.length;
        slides.forEach(function(s, i) { s.classList.toggle("active", i === slideAtual); });
        dots.forEach(function(d, i) { d.classList.toggle("active", i === slideAtual); });
        if (counterEl) counterEl.textContent = (slideAtual + 1) + "/" + slides.length;
      }

      dots.forEach(function(d) {
        d.addEventListener("click", function(ev) {
          ev.stopPropagation();
          irPara(parseInt(this.getAttribute("data-dot"), 10));
        });
      });

      timers.push(setInterval(function() { irPara(slideAtual + 1); }, 4000));
    })();

    document.getElementById("secondary-grid").innerHTML = secundarios.map(function(a, idx) {
      var imgs = a.imagens && a.imagens.length ? a.imagens : [SF.fallbackUrl(a.id)];
      var counter = imgs.length > 1
        ? '<span class="img-counter" id="sec-counter-' + idx + '">1/' + imgs.length + '</span>'
        : "";
      return '<article class="sec-card" data-open-id="' + SF.escapar(a.id) + '">' +
        '<div class="sec-media">' +
          '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(a.titulo) + '" id="sec-img-' + idx + '" ' +
          'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(a.id) + '\';">' +
          counter +
        '</div>' +
        '<div class="sec-body">' +
          '<span class="badge">' + SF.escapar(a.categoria) + '</span>' +
          '<h3>' + SF.escapar(a.titulo) + '</h3>' +
          '<div class="meta-line"><time>' + SF.escapar(SF.formatarData(a.criadoEm)) + '</time></div>' +
        '</div>' +
      '</article>';
    }).join("");

    secundarios.forEach(function(a, idx) {
      if (a.imagens && a.imagens.length > 1) {
        var imgEl = document.getElementById("sec-img-" + idx);
        var counterEl = document.getElementById("sec-counter-" + idx);
        if (imgEl) {
          var t = SF.iniciarMiniCarrossel(imgEl, a.imagens, counterEl);
          if (t) timers.push(t);
        }
      }
    });

    document.getElementById("timeline").innerHTML = restantes.map(function(a, idx) {
      return SF.cartaoHorizontalHtml(a, "timeline", idx);
    }).join("");

    ativarMiniCarrosseis(restantes, "timeline");
  }

  window.addEventListener("sf:articles-updated", function(ev) {
    renderizarHome(ev.detail.artigos);
  });
})();

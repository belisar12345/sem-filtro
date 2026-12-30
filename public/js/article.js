(function() {
  window.SF = window.SF || {};
  var carrosselTimer = null;
  var artigoAbertoId = null;

  function renderizarArtigo(artigo) {
    if (carrosselTimer) clearInterval(carrosselTimer);

    var imgs = artigo.imagens && artigo.imagens.length ? artigo.imagens : [SF.fallbackUrl(artigo.id)];
    var galleryHtml;

    if (imgs.length > 1) {
      galleryHtml =
        '<button class="gallery-nav prev" id="gallery-prev" aria-label="Imagem anterior">‹</button>' +
        '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(artigo.titulo) + '" id="gallery-img" ' +
        'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(artigo.id) + '\';">' +
        '<button class="gallery-nav next" id="gallery-next" aria-label="Próxima imagem">›</button>' +
        '<span class="img-counter" id="gallery-counter">1/' + imgs.length + '</span>' +
        '<div class="gallery-dots" id="gallery-dots">' +
          imgs.map(function(_, i) {
            return '<span class="' + (i === 0 ? 'active' : '') + '" data-gdot="' + i + '"></span>';
          }).join("") +
        '</div>';
    } else {
      galleryHtml =
        '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(artigo.titulo) + '" ' +
        'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(artigo.id) + '\';">';
    }

    var paragrafosHtml = (artigo.conteudo || []).map(function(p) {
      return '<p>' + SF.escapar(p) + '</p>';
    }).join("");

    document.getElementById("article-card").innerHTML =
      '<span class="kicker">' + SF.escapar(artigo.kicker || artigo.categoria) + '</span>' +
      '<h1 class="article-title">' + SF.escapar(artigo.titulo) + '</h1>' +
      '<div class="meta-line">' +
        '<span>' + SF.escapar(artigo.autorNome) + '</span>' +
        '<span>•</span>' +
        '<time>' + SF.escapar(SF.formatarData(artigo.criadoEm)) + '</time>' +
        '<span>•</span>' +
        '<span>' + SF.escapar(artigo.categoria) + '</span>' +
      '</div>' +
      (artigo.resumoLead ? '<p class="article-lead">' + SF.escapar(artigo.resumoLead) + '</p>' : '') +
      '<div class="article-gallery" id="article-gallery">' + galleryHtml + '</div>' +
      '<div class="article-body">' + paragrafosHtml + '</div>' +
      '<div id="article-comments-mount"></div>';

    if (imgs.length > 1) {
      var idx = 0;
      var imgEl = document.getElementById("gallery-img");
      var counterEl = document.getElementById("gallery-counter");
      var dots = document.querySelectorAll("#gallery-dots span");

      function mostrar(i) {
        idx = (i + imgs.length) % imgs.length;
        imgEl.src = imgs[idx];
        if (counterEl) counterEl.textContent = (idx + 1) + "/" + imgs.length;
        dots.forEach(function(d, n) { d.classList.toggle("active", n === idx); });
      }

      document.getElementById("gallery-prev").addEventListener("click", function(e) {
        e.stopPropagation();
        mostrar(idx - 1);
      });
      document.getElementById("gallery-next").addEventListener("click", function(e) {
        e.stopPropagation();
        mostrar(idx + 1);
      });
      dots.forEach(function(d) {
        d.addEventListener("click", function() {
          mostrar(parseInt(this.getAttribute("data-gdot"), 10));
        });
      });

      carrosselTimer = setInterval(function() { mostrar(idx + 1); }, 4500);
    }

    window.dispatchEvent(new CustomEvent("sf:article-opened", {
      detail: { id: artigo.id, artigo: artigo }
    }));
  }

  function abrirArtigo(id) {
    var artigo = (window.SF.mapaArtigos || {})[id];
    if (!artigo) return;
    artigoAbertoId = id;
    renderizarArtigo(artigo);
    var overlay = document.getElementById("article-overlay");
    if (!overlay) return;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    window.scrollTo(0, 0);
    document.body.style.overflow = "hidden";
  }

  function fecharArtigo() {
    artigoAbertoId = null;
    if (carrosselTimer) clearInterval(carrosselTimer);
    var overlay = document.getElementById("article-overlay");
    if (!overlay) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    window.dispatchEvent(new CustomEvent("sf:article-closed"));
  }

  document.addEventListener("DOMContentLoaded", function() {
    var btnFechar = document.getElementById("btn-fechar-artigo");
    if (btnFechar) btnFechar.addEventListener("click", fecharArtigo);

    document.addEventListener("click", function(ev) {
      var alvo = ev.target;
      while (alvo && alvo !== document.body) {
        if (alvo.hasAttribute && alvo.hasAttribute("data-open-id")) {
          var id = alvo.getAttribute("data-open-id");
          if (id) {
            abrirArtigo(id);
            return;
          }
        }
        alvo = alvo.parentElement;
      }
    });
  });

  window.addEventListener("sf:articles-updated", function() {
    if (artigoAbertoId && window.SF.mapaArtigos[artigoAbertoId]) {
      renderizarArtigo(window.SF.mapaArtigos[artigoAbertoId]);
    }
  });
})();

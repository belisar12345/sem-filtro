(function() {
  window.SF = window.SF || {};
  var carrosselTimer = null;
  var artigoAbertoId = null;
  var deepLinkFeito = false;

  function garantirCssExtras() {
    if (document.getElementById("sf-article-extras-css")) return;
    var link = document.createElement("link");
    link.id = "sf-article-extras-css";
    link.rel = "stylesheet";
    link.href = "/css/article-extras.css";
    document.head.appendChild(link);
  }

  function renderizarConteudoBlocos(conteudo) {
    if (!conteudo || conteudo.length === 0) return "";
    return conteudo.map(function(bloco) {
      var texto = (bloco || "").trim();
      if (!texto) return "";
      if (texto.indexOf("## ") === 0 || texto.indexOf("# ") === 0) {
        var sub = texto.replace(/^#+\s*/, "");
        return '<h3 class="article-subtitle">' + SF.escapar(sub) + '</h3>';
      }
      if (texto.indexOf("> ") === 0) {
        return '<blockquote class="article-quote">' + SF.escapar(texto.replace(/^>\s*/, "")) + '</blockquote>';
      }
      return '<p>' + SF.escapar(texto) + '</p>';
    }).join("");
  }

  function renderizarVideos(videos) {
    if (!videos || videos.length === 0) return "";
    return videos.map(function(url) {
      var poster = SF.videoPoster(url);
      return '<div class="article-video-block">' +
        '<div class="video-embed" data-video-src="' + SF.escapar(url) + '">' +
          '<img src="' + SF.escapar(poster) + '" alt="Vídeo" class="video-cover" ' +
          'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl("video-" + url) + '\';">' +
          '<span class="video-badge">Vídeo</span>' +
          '<button type="button" class="video-play-btn">Reproduzir</button>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  function renderizarFontes(fontes) {
    if (!fontes || fontes.length === 0) return "";
    var itens = fontes.map(function(f) {
      var texto = SF.escapar(f);
      var urlMatch = f.match(/https?:\/\/[^\s]+/);
      if (urlMatch) {
        var url = urlMatch[0];
        var label = f.replace(url, "").replace(/[—\-–:]+\s*$/, "").trim() || url;
        return '<li>' + SF.escapar(label) + ' — <a href="' + SF.escapar(url) + '" target="_blank" rel="noopener">' + SF.escapar(url) + '</a></li>';
      }
      return '<li>' + texto + '</li>';
    }).join("");
    return '<div class="article-sources">' +
      '<h4>Fontes e referências</h4>' +
      '<ul>' + itens + '</ul>' +
    '</div>';
  }

  function construirRelacionadas(artigoAtual) {
    var todos = window.SF.artigos || [];
    var mesmaCat = [];
    var outras = [];

    todos.forEach(function(a) {
      if (a.id === artigoAtual.id) return;
      if ((a.categoria || "") === (artigoAtual.categoria || "")) {
        mesmaCat.push(a);
      } else {
        outras.push(a);
      }
    });

    var lista = mesmaCat.slice(0, 3);
    if (lista.length < 3) {
      lista = lista.concat(outras.slice(0, 3 - lista.length));
    }
    return lista;
  }

  function renderizarRelacionadas(artigoAtual) {
    var lista = construirRelacionadas(artigoAtual);
    if (!lista.length) return "";

    var html = lista.map(function(a) {
      var capa = SF.capaDoArtigo(a);
      return '<article class="related-item" data-open-id="' + SF.escapar(a.id) + '">' +
        '<img class="related-thumb" src="' + SF.escapar(capa) + '" alt="' + SF.escapar(a.titulo) + '" ' +
        'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(a.id) + '\';">' +
        '<div class="related-body">' +
          '<span class="badge">' + SF.escapar(a.categoria) + '</span>' +
          '<h4>' + SF.escapar(a.titulo) + '</h4>' +
          '<div class="meta-line"><time>' + SF.escapar(SF.formatarData(a.criadoEm)) + '</time></div>' +
        '</div>' +
      '</article>';
    }).join("");

    return '<section class="related-section">' +
      '<div class="comments-head"><h2>Notícias relacionadas</h2></div>' +
      '<div class="related-list">' + html + '</div>' +
    '</section>';
  }

  function renderizarArtigo(artigo) {
    garantirCssExtras();
    if (carrosselTimer) clearInterval(carrosselTimer);

    var imgs = artigo.imagens && artigo.imagens.length ? artigo.imagens : [];
    var videos = artigo.videos && artigo.videos.length ? artigo.videos : (artigo.videoUrl ? [artigo.videoUrl] : []);
    var altPrincipal = artigo.altImagem || artigo.titulo || "";
    var legenda = artigo.legendaImagem || "";

    var galleryHtml = "";
    if (imgs.length > 1) {
      galleryHtml =
        '<button class="gallery-nav prev" id="gallery-prev" aria-label="Imagem anterior">‹</button>' +
        '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(altPrincipal) + '" id="gallery-img" ' +
        'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(artigo.id) + '\';">' +
        '<button class="gallery-nav next" id="gallery-next" aria-label="Próxima imagem">›</button>' +
        '<span class="img-counter" id="gallery-counter">1/' + imgs.length + '</span>' +
        '<div class="gallery-dots" id="gallery-dots">' +
          imgs.map(function(_, i) {
            return '<span class="' + (i === 0 ? 'active' : '') + '" data-gdot="' + i + '"></span>';
          }).join("") +
        '</div>';
    } else if (imgs.length === 1) {
      galleryHtml =
        '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(altPrincipal) + '" ' +
        'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(artigo.id) + '\';">';
    }

    var legendaHtml = legenda ? '<div class="article-caption">' + SF.escapar(legenda) + '</div>' : '';
    var videosHtml = renderizarVideos(videos);

    var mediaBlockHtml = "";
    if (galleryHtml) {
      mediaBlockHtml += '<div class="article-gallery" id="article-gallery">' + galleryHtml + '</div>' + legendaHtml;
    }
    if (videosHtml) {
      mediaBlockHtml += videosHtml;
    }

    var tempoLeitura = SF.calcularTempoLeitura(artigo);
    var publicadoStr = SF.formatarDataHora(artigo.criadoEm);
    var actualizadoStr = artigo.atualizadoEm ? SF.formatarDataHora(artigo.atualizadoEm) : "";

    var datasHtml = '<div class="article-meta-extended">' +
      '<span><strong>Publicado:</strong> ' + SF.escapar(publicadoStr) + '</span>' +
      (actualizadoStr ? '<span><strong>Actualizado:</strong> ' + SF.escapar(actualizadoStr) + '</span>' : '') +
      '<span><strong>' + SF.escapar(tempoLeitura) + '</strong></span>' +
    '</div>';

    var paragrafosHtml = renderizarConteudoBlocos(artigo.conteudo);
    var fontesHtml = renderizarFontes(artigo.fontes);
    var relacionadasHtml = renderizarRelacionadas(artigo);

    var shareUrl = window.location.origin + "/?noticia=" + encodeURIComponent(artigo.id);
    var shareText = artigo.titulo + " — Sem Filtro";
    var whatsUrl = "https://api.whatsapp.com/send?text=" + encodeURIComponent(shareText + " " + shareUrl);
    var fbUrl = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(shareUrl);

    var shareHtml = '<div class="article-share">' +
      '<a class="share-btn whatsapp" href="' + whatsUrl + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="share-btn facebook" href="' + fbUrl + '" target="_blank" rel="noopener">Facebook</a>' +
      '<button type="button" class="share-btn copy" id="btn-copy-link" data-share-url="' + SF.escapar(shareUrl) + '">Copiar link</button>' +
      '<span class="share-feedback" id="share-feedback">Link copiado</span>' +
    '</div>';

    document.getElementById("article-card").innerHTML =
      '<span class="kicker">' + SF.escapar(artigo.kicker || artigo.categoria) + '</span>' +
      '<h1 class="article-title">' + SF.escapar(artigo.titulo) + '</h1>' +
      datasHtml +
      '<div class="meta-line">' +
        '<span>' + SF.escapar(artigo.autorNome) + '</span>' +
        '<span>•</span>' +
        '<span>' + SF.escapar(artigo.categoria) + '</span>' +
      '</div>' +
      (artigo.resumoLead ? '<p class="article-lead">' + SF.escapar(artigo.resumoLead) + '</p>' : '') +
      mediaBlockHtml +
      '<div class="article-body">' + paragrafosHtml + '</div>' +
      fontesHtml +
      shareHtml +
      relacionadasHtml +
      '<div id="article-comments-mount"></div>';

    /* Carrossel */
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

    /* Vídeos click-to-play */
    document.querySelectorAll("#article-card .video-embed").forEach(function(box) {
      box.addEventListener("click", function() {
        var src = box.getAttribute("data-video-src");
        if (!src) return;
        box.innerHTML =
          '<video class="video-player" controls autoplay playsinline preload="metadata" src="' + SF.escapar(src) + '"></video>';
      });
    });

    /* Copiar link */
    var btnCopy = document.getElementById("btn-copy-link");
    var feedback = document.getElementById("share-feedback");
    if (btnCopy) {
      btnCopy.addEventListener("click", function(e) {
        e.stopPropagation();
        var url = this.getAttribute("data-share-url") || window.location.href;
        function mostrarFeedback() {
          if (!feedback) return;
          feedback.style.display = "inline";
          setTimeout(function() { feedback.style.display = "none"; }, 2500);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(mostrarFeedback).catch(function() {
            window.prompt("Copie o link:", url);
          });
        } else {
          var ta = document.createElement("textarea");
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); mostrarFeedback(); } catch (err) { window.prompt("Copie o link:", url); }
          document.body.removeChild(ta);
        }
      });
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

  function tentarDeepLink() {
    if (deepLinkFeito) return;
    try {
      var params = new URLSearchParams(window.location.search);
      var id = params.get("noticia");
      if (!id) return;
      if (window.SF.mapaArtigos && window.SF.mapaArtigos[id]) {
        deepLinkFeito = true;
        abrirArtigo(id);
      }
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", function() {
    garantirCssExtras();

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

    tentarDeepLink();
  });

  window.addEventListener("sf:articles-updated", function() {
    if (artigoAbertoId && window.SF.mapaArtigos[artigoAbertoId]) {
      renderizarArtigo(window.SF.mapaArtigos[artigoAbertoId]);
    }
    tentarDeepLink();
  });
})();

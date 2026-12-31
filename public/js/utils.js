window.SF = window.SF || {};

SF.escapar = function(texto) {
  var div = document.createElement("div");
  div.textContent = texto == null ? "" : String(texto);
  return div.innerHTML;
};

SF.paraData = function(valor) {
  if (!valor) return null;
  if (typeof valor.toDate === "function") return valor.toDate();
  if (valor instanceof Date) return valor;
  if (typeof valor.seconds === "number") return new Date(valor.seconds * 1000);
  var d = new Date(valor);
  return isNaN(d.getTime()) ? null : d;
};

SF.formatarData = function(valor) {
  var d = SF.paraData(valor);
  if (!d) return "";
  return new Intl.DateTimeFormat("pt-AO", { day: "2-digit", month: "short", year: "numeric" }).format(d);
};

SF.formatarHora = function(valor) {
  var d = SF.paraData(valor);
  if (!d) return "";
  return new Intl.DateTimeFormat("pt-AO", { hour: "2-digit", minute: "2-digit" }).format(d);
};

SF.formatarDataHora = function(valor) {
  var d = SF.paraData(valor);
  if (!d) return "";
  return new Intl.DateTimeFormat("pt-AO", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  }).format(d);
};

SF.calcularTempoLeitura = function(artigo) {
  var partes = [];
  if (artigo.titulo) partes.push(artigo.titulo);
  if (artigo.resumoLead) partes.push(artigo.resumoLead);
  if (artigo.resumo) partes.push(artigo.resumo);
  if (Array.isArray(artigo.conteudo)) {
    partes = partes.concat(artigo.conteudo);
  } else if (typeof artigo.conteudo === "string") {
    partes.push(artigo.conteudo);
  }
  var texto = partes.join(" ").replace(/##+/g, " ");
  var palavras = texto.split(/\s+/).filter(Boolean).length;
  var minutos = Math.max(1, Math.ceil(palavras / 190));
  return minutos + " min de leitura";
};

SF.fallbackUrl = function(seed) {
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">' +
      '<rect width="100%" height="100%" fill="#0D0D0D"/>' +
      '<text x="50%" y="50%" fill="#FF5500" font-family="Arial, sans-serif" font-size="46" font-weight="bold" text-anchor="middle" dominant-baseline="middle">SEM FILTRO</text>' +
    '</svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
};

SF.videoPoster = function(url) {
  if (!url) return "";
  if (url.indexOf("res.cloudinary.com") !== -1 && url.indexOf("/video/upload/") !== -1) {
    return url.replace(/\.(mp4|mov|webm|m4v|avi)(\?.*)?$/i, ".jpg");
  }
  return SF.fallbackUrl("video-" + url);
};

SF.imgTag = function(src, alt, seed) {
  return '<img src="' + SF.escapar(src) + '" alt="' + SF.escapar(alt || "") + '" loading="lazy" ' +
    'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(seed) + '\';">';
};

SF.extrairImagens = function(data) {
  var imgs = [];
  function adicionar(u) {
    if (!u || typeof u !== "string") return;
    var limpo = u.trim();
    if (!limpo) return;
    if (limpo.indexOf("http") !== -1 && (/[\n,]/.test(limpo) || /\s+https?:\/\//.test(limpo))) {
      var partes = limpo.split(/[\s,]+/).filter(function(x) {
        return x.indexOf("http://") === 0 || x.indexOf("https://") === 0 || x.indexOf("/") === 0;
      });
      if (partes.length > 1) {
        partes.forEach(function(p) { if (imgs.indexOf(p) === -1) imgs.push(p); });
        return;
      }
    }
    if (imgs.indexOf(limpo) === -1) imgs.push(limpo);
  }
  if (Array.isArray(data.imagens)) data.imagens.forEach(adicionar);
  if (Array.isArray(data.fotos)) data.fotos.forEach(adicionar);
  if (data.imagemUrl) adicionar(data.imagemUrl);
  if (data.imagem) adicionar(data.imagem);
  return imgs;
};

SF.extrairVideos = function(data) {
  var vids = [];
  function adicionar(u) {
    if (!u || typeof u !== "string") return;
    var limpo = u.trim();
    if (!limpo) return;
    if (vids.indexOf(limpo) === -1) vids.push(limpo);
  }
  if (Array.isArray(data.videos)) data.videos.forEach(adicionar);
  if (data.videoUrl) adicionar(data.videoUrl);
  return vids;
};

SF.extrairFontes = function(data) {
  var fontes = [];
  if (Array.isArray(data.fontes)) {
    data.fontes.forEach(function(f) {
      if (typeof f === "string" && f.trim()) fontes.push(f.trim());
    });
  } else if (typeof data.fontes === "string" && data.fontes.trim()) {
    data.fontes.split(/\n+/).forEach(function(f) {
      if (f.trim()) fontes.push(f.trim());
    });
  }
  return fontes;
};

SF.capaDoArtigo = function(a) {
  if (a.imagens && a.imagens.length > 0) return a.imagens[0];
  if (a.videos && a.videos.length > 0) return SF.videoPoster(a.videos[0]);
  if (a.videoUrl) return SF.videoPoster(a.videoUrl);
  return SF.fallbackUrl(a.id);
};

SF.temVideo = function(a) {
  return (a.videos && a.videos.length > 0) || !!a.videoUrl;
};

SF.normalizarArtigo = function(id, data) {
  var conteudo = data.conteudo;
  if (typeof conteudo === "string") {
    conteudo = conteudo.split(/\n+/).map(function(p) { return p.trim(); }).filter(Boolean);
  } else if (!Array.isArray(conteudo)) {
    conteudo = [];
  }
  var imgs = SF.extrairImagens(data);
  var vids = SF.extrairVideos(data);
  var fontes = SF.extrairFontes(data);

  return {
    id: id,
    categoria: (data.categoria || "Geral").trim(),
    kicker: data.kicker || "",
    titulo: data.titulo || "Sem título",
    resumoLead: data.resumoLead || data.resumo || "",
    resumo: data.resumo || data.resumoLead || "",
    conteudo: conteudo,
    fontes: fontes,
    autorNome: data.autorNome || "Redação Sem Filtro",
    imagens: imgs,
    imagemUrl: imgs[0] || "",
    legendaImagem: data.legendaImagem || "",
    altImagem: data.altImagem || "",
    videos: vids,
    videoUrl: vids[0] || "",
    destaque: data.destaque === true,
    criadoEm: data.criadoEm || new Date().toISOString(),
    atualizadoEm: data.atualizadoEm || null
  };
};

SF.cartaoHorizontalHtml = function(a, prefixoId, idx) {
  var capa = SF.capaDoArtigo(a);
  var temV = SF.temVideo(a);
  var counter = a.imagens && a.imagens.length > 1
    ? '<span class="img-counter" id="' + prefixoId + '-counter-' + idx + '">1/' + a.imagens.length + '</span>'
    : "";
  var badgeVideo = temV ? '<span class="video-badge">Vídeo</span>' : "";

  return '<article class="timeline-item" data-open-id="' + SF.escapar(a.id) + '">' +
    '<div class="timeline-thumb">' +
      '<img src="' + SF.escapar(capa) + '" alt="' + SF.escapar(a.titulo) + '" id="' + prefixoId + '-img-' + idx + '" ' +
      'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(a.id) + '\';">' +
      badgeVideo + counter +
    '</div>' +
    '<div class="timeline-body">' +
      '<div class="timeline-meta">' +
        '<span class="badge">' + SF.escapar(a.categoria) + '</span>' +
        '<span class="timeline-time">' + SF.escapar(SF.formatarHora(a.criadoEm)) + '</span>' +
      '</div>' +
      '<h3>' + SF.escapar(a.titulo) + '</h3>' +
      '<p>' + SF.escapar(a.resumo) + '</p>' +
    '</div>' +
  '</article>';
};

SF.iniciarMiniCarrossel = function(imgEl, imgs, counterEl) {
  if (!imgs || imgs.length <= 1) return null;
  var idx = 0;
  return setInterval(function() {
    idx = (idx + 1) % imgs.length;
    imgEl.style.opacity = 0;
    setTimeout(function() {
      imgEl.src = imgs[idx];
      imgEl.style.opacity = 1;
      if (counterEl) counterEl.textContent = (idx + 1) + "/" + imgs.length;
    }, 200);
  }, 4500);
};

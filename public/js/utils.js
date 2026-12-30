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

SF.fallbackUrl = function(seed) {
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">' +
      '<rect width="100%" height="100%" fill="#0D0D0D"/>' +
      '<text x="50%" y="50%" fill="#FF5500" font-family="Arial, sans-serif" font-size="46" font-weight="bold" text-anchor="middle" dominant-baseline="middle">SEM FILTRO</text>' +
    '</svg>';
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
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

SF.normalizarArtigo = function(id, data) {
  var conteudo = data.conteudo;
  if (typeof conteudo === "string") {
    conteudo = conteudo.split(/\n+/).map(function(p) { return p.trim(); }).filter(Boolean);
  } else if (!Array.isArray(conteudo)) {
    conteudo = [];
  }
  var imgs = SF.extrairImagens(data);
  return {
    id: id,
    categoria: (data.categoria || "Geral").trim(),
    kicker: data.kicker || "",
    titulo: data.titulo || "Sem título",
    resumoLead: data.resumoLead || data.resumo || "",
    resumo: data.resumo || data.resumoLead || "",
    conteudo: conteudo,
    autorNome: data.autorNome || "Redação Sem Filtro",
    imagens: imgs,
    imagemUrl: imgs[0] || "",
    destaque: data.destaque === true,
    criadoEm: data.criadoEm || new Date().toISOString()
  };
};

SF.cartaoHorizontalHtml = function(a, prefixoId, idx) {
  var imgs = a.imagens && a.imagens.length ? a.imagens : [SF.fallbackUrl(a.id)];
  var counter = imgs.length > 1
    ? '<span class="img-counter" id="' + prefixoId + '-counter-' + idx + '">1/' + imgs.length + '</span>'
    : "";
  return '<article class="timeline-item" data-open-id="' + SF.escapar(a.id) + '">' +
    '<div class="timeline-thumb">' +
      '<img src="' + SF.escapar(imgs[0]) + '" alt="' + SF.escapar(a.titulo) + '" id="' + prefixoId + '-img-' + idx + '" ' +
      'onerror="this.onerror=null;this.src=\'' + SF.fallbackUrl(a.id) + '\';">' +
      counter +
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

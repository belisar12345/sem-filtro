(function() {
  window.SF = window.SF || {};
  var todos = [];
  var categoriaAtiva = "Todas";
  var timers = [];

  function limparTimers() {
    timers.forEach(function(t) { clearInterval(t); });
    timers = [];
  }

  function lerCategoriaDoURL() {
    try {
      var params = new URLSearchParams(window.location.search);
      var cat = params.get("cat");
      if (cat) categoriaAtiva = cat;
    } catch (e) {}
  }

  function renderizarLista() {
    limparTimers();

    var chipsEl = document.getElementById("chips-categorias");
    var listaEl = document.getElementById("lista-categorias");
    var tituloEl = document.getElementById("cat-titulo-ativo");
    var contadorEl = document.getElementById("cat-contador");

    var categorias = ["Todas"];
    todos.forEach(function(a) {
      var c = a.categoria || "Geral";
      if (categorias.indexOf(c) === -1) categorias.push(c);
    });

    if (categoriaAtiva !== "Todas" && categorias.indexOf(categoriaAtiva) === -1) {
      categoriaAtiva = "Todas";
    }

    chipsEl.innerHTML = categorias.map(function(c, i) {
      return '<button class="chip' + (c === categoriaAtiva ? ' active' : '') + '" data-cat-idx="' + i + '">' +
        SF.escapar(c) + '</button>';
    }).join("");

    chipsEl.querySelectorAll(".chip").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = parseInt(this.getAttribute("data-cat-idx"), 10);
        categoriaAtiva = categorias[idx] || "Todas";
        renderizarLista();
      });
    });

    var filtrados = categoriaAtiva === "Todas"
      ? todos.slice()
      : todos.filter(function(a) { return (a.categoria || "Geral") === categoriaAtiva; });

    tituloEl.textContent = categoriaAtiva;
    contadorEl.textContent = filtrados.length === 1 ? "1 notícia" : filtrados.length + " notícias";

    if (filtrados.length === 0) {
      listaEl.innerHTML = '<p style="padding:20px 0;color:#71717A;font-size:14px">Ainda não há notícias publicadas nesta secção.</p>';
      return;
    }

    listaEl.innerHTML = filtrados.map(function(a, idx) {
      return SF.cartaoHorizontalHtml(a, "cat", idx);
    }).join("");

    filtrados.forEach(function(a, idx) {
      if (a.imagens && a.imagens.length > 1) {
        var imgEl = document.getElementById("cat-img-" + idx);
        var counterEl = document.getElementById("cat-counter-" + idx);
        if (imgEl) {
          var t = SF.iniciarMiniCarrossel(imgEl, a.imagens, counterEl);
          if (t) timers.push(t);
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", lerCategoriaDoURL);

  window.addEventListener("sf:articles-updated", function(ev) {
    todos = ev.detail.artigos || [];
    renderizarLista();
  });
})();

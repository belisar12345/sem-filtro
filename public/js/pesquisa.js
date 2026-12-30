(function() {
  window.SF = window.SF || {};
  var timers = [];

  function limparTimers() {
    timers.forEach(function(t) { clearInterval(t); });
    timers = [];
  }

  function normalizar(texto) {
    return (texto || "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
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

  function obterArtigoPorId(id) {
    var artigos = window.SF.artigos || [];
    for (var i = 0; i < artigos.length; i++) {
      if (artigos[i].id === id) return artigos[i];
    }
    return null;
  }

  function executarPesquisa(termo) {
    limparTimers();

    var listaEl = document.getElementById("resultados-pesquisa");
    var contadorEl = document.getElementById("pesquisa-contador");
    var tituloEl = document.getElementById("pesquisa-titulo-resultado");
    if (!listaEl) return;

    var artigos = window.SF.artigos || [];
    var q = normalizar(termo).trim();

    if (!q) {
      if (tituloEl) tituloEl.textContent = "Sugestões";
      if (contadorEl) contadorEl.textContent = "";
      listaEl.innerHTML =
        '<div class="pesquisa-vazio">Escreva uma palavra acima para procurar notícias por título, tema, categoria ou texto.</div>';
      return;
    }

    var resultados = artigos.filter(function(a) {
      return normalizar(a.titulo).indexOf(q) !== -1 ||
        normalizar(a.resumo).indexOf(q) !== -1 ||
        normalizar(a.resumoLead).indexOf(q) !== -1 ||
        normalizar(a.categoria).indexOf(q) !== -1 ||
        normalizar(a.autorNome).indexOf(q) !== -1 ||
        (a.conteudo || []).some(function(p) {
          return normalizar(p).indexOf(q) !== -1;
        });
    });

    if (tituloEl) tituloEl.textContent = "Resultados";
    if (contadorEl) {
      contadorEl.textContent = resultados.length === 1
        ? "1 notícia encontrada"
        : resultados.length + " notícias encontradas";
    }

    if (resultados.length === 0) {
      listaEl.innerHTML =
        '<div class="pesquisa-vazio">Não foram encontradas notícias para «' + SF.escapar(termo) + '». Tente outra palavra.</div>';
      return;
    }

    listaEl.innerHTML = resultados.map(function(a, idx) {
      return SF.cartaoHorizontalHtml(a, "search", idx);
    }).join("");

    ativarMiniCarrosseis(resultados, "search");
  }

  document.addEventListener("DOMContentLoaded", function() {
    var inputEl = document.getElementById("campo-pesquisa");
    var clearEl = document.getElementById("btn-limpar-pesquisa");
    var sugestoesEl = document.getElementById("pesquisa-sugestoes");
    if (!inputEl) return;

    /* Lê termo da URL (?q=...) */
    try {
      var params = new URLSearchParams(window.location.search);
      var qInicial = params.get("q");
      if (qInicial) {
        inputEl.value = qInicial;
        if (clearEl) clearEl.classList.add("visible");
        executarPesquisa(qInicial);
      } else {
        executarPesquisa("");
      }
    } catch (e) {
      executarPesquisa("");
    }

    inputEl.addEventListener("input", function() {
      var valor = inputEl.value;
      if (clearEl) clearEl.classList.toggle("visible", valor.length > 0);
      executarPesquisa(valor);
    });

    if (clearEl) {
      clearEl.addEventListener("click", function() {
        inputEl.value = "";
        clearEl.classList.remove("visible");
        inputEl.focus();
        executarPesquisa("");
      });
    }

    /* Sugestões rápidas: categorias disponíveis */
    if (sugestoesEl) {
      var montarSugestoes = function() {
        var artigos = window.SF.artigos || [];
        var cats = [];
        artigos.forEach(function(a) {
          var c = a.categoria || "Geral";
          if (cats.indexOf(c) === -1) cats.push(c);
        });
        cats = cats.slice(0, 8);
        if (cats.length === 0) return;

        sugestoesEl.innerHTML = cats.map(function(c) {
          return '<button type="button" class="pesquisa-sugestao" data-sugestao="' + SF.escapar(c) + '">' + SF.escapar(c) + '</button>';
        }).join("");

        sugestoesEl.querySelectorAll(".pesquisa-sugestao").forEach(function(btn) {
          btn.addEventListener("click", function() {
            var cat = this.getAttribute("data-sugestao") || "";
            inputEl.value = cat;
            if (clearEl) clearEl.classList.add("visible");
            executarPesquisa(cat);
          });
        });
      };
      montarSugestoes();
      window.addEventListener("sf:articles-updated", montarSugestoes);
    }
  });

  window.addEventListener("sf:articles-updated", function(ev) {
    var inputEl = document.getElementById("campo-pesquisa");
    if (!inputEl) return;
    if (inputEl.value.trim().length > 0) {
      executarPesquisa(inputEl.value);
    }
  });
})();

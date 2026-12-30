(function() {
  window.SF = window.SF || {};

  function marcarNavAtiva() {
    document.querySelectorAll(".bottom-nav .nav-item").forEach(function(item) {
      var href = item.getAttribute("href") || "";
      if (href.indexOf("/contribuir.html") !== -1) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });
  }

  function formatarDataHora(valor) {
    var d = SF.paraData(valor);
    if (!d) return "";
    return new Intl.DateTimeFormat("pt-AO", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).format(d);
  }

  function etiquetaStatus(status) {
    var s = (status || "pending").toLowerCase();
    if (s === "approved") return { classe: "approved", texto: "Aprovada" };
    if (s === "rejected") return { classe: "rejected", texto: "Não aprovada" };
    return { classe: "pending", texto: "Em análise" };
  }

  document.addEventListener("DOMContentLoaded", function() {
    marcarNavAtiva();

    var loadingEl = document.getElementById("cont-loading");
    var areaDeslogado = document.getElementById("cont-deslogado");
    var areaLogado = document.getElementById("cont-logado");

    var form = document.getElementById("form-contribuicao");
    var inputTitulo = document.getElementById("cont-titulo");
    var selectCategoria = document.getElementById("cont-categoria");
    var inputLocal = document.getElementById("cont-local");
    var textareaTexto = document.getElementById("cont-texto");
    var contadorTexto = document.getElementById("cont-contador");
    var btnEnviar = document.getElementById("btn-enviar-contribuicao");
    var erroEl = document.getElementById("cont-erro");
    var sucessoEl = document.getElementById("cont-sucesso");
    var listaEl = document.getElementById("lista-minhas-contribuicoes");

    if (!window.SF.auth) {
      if (loadingEl) loadingEl.textContent = "Serviço de autenticação indisponível.";
      return;
    }

    if (textareaTexto && contadorTexto) {
      textareaTexto.addEventListener("input", function() {
        contadorTexto.textContent = textareaTexto.value.length + "/2000";
      });
    }

    form.addEventListener("submit", async function(ev) {
      ev.preventDefault();
      erroEl.style.display = "none";
      sucessoEl.style.display = "none";

      var user = window.SF.auth.currentUser;
      if (!user) return;

      var titulo = inputTitulo.value.trim();
      var categoria = selectCategoria.value;
      var local = inputLocal.value.trim();
      var texto = textareaTexto.value.trim();

      if (titulo.length < 3) {
        erroEl.textContent = "Indique um título com pelo menos 3 caracteres.";
        erroEl.style.display = "block";
        return;
      }

      if (texto.length < 20) {
        erroEl.textContent = "Escreva um texto com pelo menos 20 caracteres.";
        erroEl.style.display = "block";
        return;
      }

      if (!window.SF.db) {
        erroEl.textContent = "Base de dados indisponível.";
        erroEl.style.display = "block";
        return;
      }

      btnEnviar.disabled = true;

      try {
        await window.SF.db.collection("contributions").add({
          autorUid: user.uid,
          autorNome: user.displayName || "Leitor",
          titulo: titulo,
          categoria: categoria,
          local: local,
          texto: texto,
          status: "pending",
          notaEquipa: "",
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        form.reset();
        if (contadorTexto) contadorTexto.textContent = "0/2000";
        sucessoEl.textContent = "Contribuição enviada. A redação irá analisar e o estado aparecerá abaixo.";
        sucessoEl.style.display = "block";
      } catch (err) {
        console.error(err);
        erroEl.textContent = "Não foi possível enviar. Verifique a ligação e as regras do Firestore.";
        erroEl.style.display = "block";
      } finally {
        btnEnviar.disabled = false;
      }
    });

    function renderizarMinhas(lista) {
      if (!listaEl) return;

      if (lista.length === 0) {
        listaEl.innerHTML =
          '<div class="cont-empty">Ainda não enviou nenhuma contribuição. Use o formulário acima para propor uma notícia ou informação.</div>';
        return;
      }

      listaEl.innerHTML = lista.map(function(c) {
        var st = etiquetaStatus(c.status);
        var notaHtml = c.notaEquipa
          ? '<div class="cont-item-nota"><strong>Nota da redação:</strong> ' + SF.escapar(c.notaEquipa) + '</div>'
          : '';

        return '<article class="cont-item">' +
          '<div class="cont-item-head">' +
            '<div class="cont-item-title">' + SF.escapar(c.titulo) + '</div>' +
            '<span class="cont-status ' + st.classe + '">' + st.texto + '</span>' +
          '</div>' +
          '<div class="cont-item-meta">' +
            '<span>' + SF.escapar(c.categoria || "Geral") + '</span>' +
            (c.local ? '<span>•</span><span>' + SF.escapar(c.local) + '</span>' : '') +
            '<span>•</span>' +
            '<time>' + SF.escapar(formatarDataHora(c.criadoEm)) + '</time>' +
          '</div>' +
          '<p class="cont-item-texto">' + SF.escapar(c.texto) + '</p>' +
          notaHtml +
        '</article>';
      }).join("");
    }

    var unsubContribuicoes = null;

    window.SF.auth.onAuthStateChanged(function(user) {
      if (loadingEl) loadingEl.style.display = "none";

      if (unsubContribuicoes) {
        unsubContribuicoes();
        unsubContribuicoes = null;
      }

      if (!user) {
        areaDeslogado.style.display = "block";
        areaLogado.style.display = "none";
        return;
      }

      areaDeslogado.style.display = "none";
      areaLogado.style.display = "block";

      if (!window.SF.db) {
        listaEl.innerHTML = '<div class="cont-empty">Base de dados indisponível.</div>';
        return;
      }

      unsubContribuicoes = window.SF.db.collection("contributions")
        .where("autorUid", "==", user.uid)
        .onSnapshot(function(snap) {
          var lista = [];
          snap.forEach(function(doc) {
            var d = doc.data() || {};
            lista.push({
              id: doc.id,
              titulo: d.titulo || "Sem título",
              categoria: d.categoria || "Geral",
              local: d.local || "",
              texto: d.texto || "",
              status: d.status || "pending",
              notaEquipa: d.notaEquipa || "",
              criadoEm: d.criadoEm || null
            });
          });

          lista.sort(function(a, b) {
            var da = SF.paraData(a.criadoEm) || new Date(0);
            var db = SF.paraData(b.criadoEm) || new Date(0);
            return db - da;
          });

          renderizarMinhas(lista);
        }, function(err) {
          console.warn("Erro ao carregar contribuições:", err);
          listaEl.innerHTML = '<div class="cont-empty">Não foi possível carregar as suas contribuições. Confirme se as regras do Firestore permitem leitura em <code>contributions</code>.</div>';
        });
    });
  });
})();

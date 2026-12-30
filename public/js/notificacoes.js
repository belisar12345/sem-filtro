(function() {
  window.SF = window.SF || {};

  function marcarNavAtiva() {
    document.querySelectorAll(".bottom-nav .nav-item").forEach(function(item) {
      var href = item.getAttribute("href") || "";
      if (href.indexOf("/notificacoes.html") !== -1) {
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

  document.addEventListener("DOMContentLoaded", function() {
    marcarNavAtiva();

    var loadingEl = document.getElementById("notif-loading");
    var areaDeslogado = document.getElementById("notif-deslogado");
    var areaLogado = document.getElementById("notif-logado");

    var listaSistemaEl = document.getElementById("lista-notificacoes");
    var toolbarSistema = document.getElementById("toolbar-sistema");
    var btnMarcarTodas = document.getElementById("btn-marcar-todas");
    var listaAtividadeEl = document.getElementById("lista-atividade");

    var notificacoesSistema = [];
    var atividadeComentarios = [];

    if (!window.SF.auth) {
      if (loadingEl) loadingEl.textContent = "Serviço de autenticação indisponível.";
      return;
    }

    function renderizarSistema() {
      if (!listaSistemaEl) return;

      var naoLidas = notificacoesSistema.filter(function(n) { return !n.lida; }).length;

      if (btnMarcarTodas) {
        btnMarcarTodas.style.display = naoLidas > 0 ? "inline-block" : "none";
      }

      if (notificacoesSistema.length === 0) {
        listaSistemaEl.innerHTML =
          '<div class="notif-empty">Sem alertas de momento. Quando a equipa publicar um aviso ou uma notícia relevante, aparecerá aqui.</div>';
        return;
      }

      listaSistemaEl.innerHTML = notificacoesSistema.map(function(n) {
        var classes = "notif-item" + (n.lida ? "" : " unread");

        var linkHtml = "";
        if (n.noticiaId) {
          linkHtml = '<button type="button" class="notif-item-link" data-open-id="' + SF.escapar(n.noticiaId) + '">Ler notícia</button>';
        } else if (n.link) {
          linkHtml = '<a class="notif-item-link" href="' + SF.escapar(n.link) + '">Abrir ligação</a>';
        }

        var marcarHtml = "";
        if (!n.lida && !n.global) {
          marcarHtml = '<button type="button" class="notif-item-read" data-mark-read="' + SF.escapar(n.id) + '">Marcar como lida</button>';
        } else if (!n.lida && n.global) {
          marcarHtml = '<span style="font-size:11px;color:#FF5500;font-weight:700">Novo</span>';
        }

        return '<article class="' + classes + '">' +
          '<div class="notif-item-head">' +
            '<div class="notif-item-title">' + SF.escapar(n.titulo || "Notificação") + '</div>' +
            '<time class="notif-item-time">' + SF.escapar(formatarDataHora(n.criadoEm)) + '</time>' +
          '</div>' +
          (n.mensagem ? '<p class="notif-item-msg">' + SF.escapar(n.mensagem) + '</p>' : '') +
          '<div class="notif-item-foot">' +
            '<div>' + linkHtml + '</div>' +
            '<div>' + marcarHtml + '</div>' +
          '</div>' +
        '</article>';
      }).join("");

      listaSistemaEl.querySelectorAll("[data-mark-read]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var id = this.getAttribute("data-mark-read");
          if (window.SF.db && id) {
            window.SF.db.collection("notifications").doc(id).update({ lida: true }).catch(function(e) {
              console.warn("Não foi possível marcar como lida:", e);
            });
          }
        });
      });
    }

    function renderizarAtividade() {
      if (!listaAtividadeEl) return;

      if (atividadeComentarios.length === 0) {
        listaAtividadeEl.innerHTML =
          '<div class="notif-empty">Ainda não publicou comentários. A sua atividade recente aparecerá aqui.</div>';
        return;
      }

      listaAtividadeEl.innerHTML = atividadeComentarios.map(function(c) {
        return '<article class="activity-item">' +
          '<div class="activity-head">' +
            '<strong>Comentário publicado</strong>' +
            '<time>' + SF.escapar(formatarDataHora(c.criadoEm)) + '</time>' +
          '</div>' +
          '<p class="activity-text">' + SF.escapar(c.texto) + '</p>' +
          (c.noticiaId
            ? '<button type="button" class="activity-link" data-open-id="' + SF.escapar(c.noticiaId) + '">Ver notícia</button>'
            : '') +
        '</article>';
      }).join("");
    }

    if (btnMarcarTodas) {
      btnMarcarTodas.addEventListener("click", function() {
        if (!window.SF.db) return;
        var promises = notificacoesSistema
          .filter(function(n) { return !n.lida && !n.global; })
          .map(function(n) {
            return window.SF.db.collection("notifications").doc(n.id).update({ lida: true });
          });
        Promise.all(promises).catch(function(e) {
          console.warn("Erro ao marcar notificações:", e);
        });
      });
    }

    window.SF.auth.onAuthStateChanged(function(user) {
      if (loadingEl) loadingEl.style.display = "none";

      if (!user) {
        areaDeslogado.style.display = "block";
        areaLogado.style.display = "none";
        return;
      }

      areaDeslogado.style.display = "none";
      areaLogado.style.display = "block";

      /* 1. Escutar notificações pessoais e globais */
      if (window.SF.db) {
        var uid = user.uid;

        var unsubPessoais = window.SF.db.collection("notifications")
          .where("paraUid", "==", uid)
          .onSnapshot(function(snap) {
            var pessoais = [];
            snap.forEach(function(doc) {
              var d = doc.data() || {};
              pessoais.push({
                id: doc.id,
                titulo: d.titulo || "Notificação",
                mensagem: d.mensagem || "",
                link: d.link || "",
                noticiaId: d.noticiaId || "",
                lida: d.lida === true,
                global: false,
                criadoEm: d.criadoEm || null
              });
            });
            combinarNotificacoes(pessoais, null);
          }, function(err) {
            console.warn("Erro nas notificações pessoais:", err);
          });

        var unsubGlobais = window.SF.db.collection("notifications")
          .where("paraTodos", "==", true)
          .onSnapshot(function(snap) {
            var globais = [];
            snap.forEach(function(doc) {
              var d = doc.data() || {};
              globais.push({
                id: doc.id,
                titulo: d.titulo || "Alerta Sem Filtro",
                mensagem: d.mensagem || "",
                link: d.link || "",
                noticiaId: d.noticiaId || "",
                lida: false,
                global: true,
                criadoEm: d.criadoEm || null
              });
            });
            combinarNotificacoes(null, globais);
          }, function(err) {
            console.warn("Erro nas notificações globais:", err);
          });

        window.SF._notifUnsubs = [unsubPessoais, unsubGlobais];

        /* 2. Escutar comentários do próprio utilizador como atividade */
        window.SF.db.collection("comments")
          .where("autorUid", "==", uid)
          .onSnapshot(function(snap) {
            var lista = [];
            snap.forEach(function(doc) {
              var d = doc.data() || {};
              lista.push({
                id: doc.id,
                noticiaId: d.noticiaId || "",
                texto: d.texto || "",
                criadoEm: d.criadoEm || null
              });
            });
            atividadeComentarios = lista.sort(function(a, b) {
              var da = SF.paraData(a.criadoEm) || new Date(0);
              var db = SF.paraData(b.criadoEm) || new Date(0);
              return db - da;
            });
            renderizarAtividade();
          }, function(err) {
            console.warn("Erro ao ler comentários do utilizador:", err);
            atividadeComentarios = [];
            renderizarAtividade();
          });
      }
    });

    var pessoaisCache = null;
    var globaisCache = null;

    function combinarNotificacoes(pessoais, globais) {
      if (pessoais !== null) pessoaisCache = pessoais;
      if (globais !== null) globaisCache = globais;

      var p = pessoaisCache || [];
      var g = globaisCache || [];
      var todas = p.concat(g);

      todas.sort(function(a, b) {
        var da = SF.paraData(a.criadoEm) || new Date(0);
        var db = SF.paraData(b.criadoEm) || new Date(0);
        return db - da;
      });

      notificacoesSistema = todas;
      renderizarSistema();
    }
  });
})();

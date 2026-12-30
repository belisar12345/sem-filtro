(function() {
  window.SF = window.SF || {};

  var noticiaAtualId = null;
  var unsubscribeComentarios = null;
  var unsubscribeAuth = null;

  function formatarDataHora(valor) {
    var d = SF.paraData(valor);
    if (!d) return "";
    return new Intl.DateTimeFormat("pt-AO", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).format(d);
  }

  function renderizarEstruturaBase() {
    var mount = document.getElementById("article-comments-mount");
    if (!mount) return null;

    mount.innerHTML =
      '<section class="comments-wrap" id="comments-wrap">' +
        '<div class="comments-head">' +
          '<h2>Comentários</h2>' +
          '<span class="comments-count" id="comments-count">0</span>' +
        '</div>' +
        '<div id="comments-form-area"></div>' +
        '<div class="comment-list" id="comments-list"></div>' +
      '</section>';

    return mount;
  }

  function renderizarAreaFormulario(user) {
    var area = document.getElementById("comments-form-area");
    if (!area) return;

    if (!user) {
      area.innerHTML =
        '<div class="comment-login-box">' +
          '<p>Para comentar esta notícia, precisa de iniciar sessão com a sua conta de leitor.</p>' +
          '<a href="/perfil.html" class="comment-login-btn">Entrar ou criar conta</a>' +
        '</div>';
      return;
    }

    var nome = user.displayName || user.email || "Leitor";
    area.innerHTML =
      '<form class="comment-form" id="comment-form" novalidate>' +
        '<label for="comment-textarea">Escrever comentário como ' + SF.escapar(nome) + '</label>' +
        '<textarea id="comment-textarea" class="comment-textarea" maxlength="800" placeholder="Escreva o seu comentário..." required></textarea>' +
        '<div class="comment-form-foot">' +
          '<span class="comment-char" id="comment-char">0/800</span>' +
          '<button type="submit" class="comment-submit" id="comment-submit">Publicar</button>' +
        '</div>' +
        '<p class="comment-error" id="comment-error" style="display:none"></p>' +
      '</form>';

    var form = document.getElementById("comment-form");
    var textarea = document.getElementById("comment-textarea");
    var charEl = document.getElementById("comment-char");
    var submitBtn = document.getElementById("comment-submit");
    var erroEl = document.getElementById("comment-error");

    textarea.addEventListener("input", function() {
      charEl.textContent = textarea.value.length + "/800";
    });

    form.addEventListener("submit", async function(ev) {
      ev.preventDefault();
      erroEl.style.display = "none";

      var texto = textarea.value.trim();
      if (texto.length < 2) {
        erroEl.textContent = "Escreva um comentário com pelo menos 2 caracteres.";
        erroEl.style.display = "block";
        return;
      }

      if (!window.SF.db || !noticiaAtualId) return;

      submitBtn.disabled = true;
      try {
        await window.SF.db.collection("comments").add({
          noticiaId: noticiaAtualId,
          autorUid: user.uid,
          autorNome: user.displayName || "Leitor",
          texto: texto,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });
        textarea.value = "";
        charEl.textContent = "0/800";
      } catch (err) {
        console.error(err);
        erroEl.textContent = "Não foi possível publicar o comentário. Verifique a ligação.";
        erroEl.style.display = "block";
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  function renderizarLista(comentarios, user) {
    var listaEl = document.getElementById("comments-list");
    var countEl = document.getElementById("comments-count");
    if (!listaEl) return;

    if (countEl) {
      countEl.textContent = comentarios.length === 1
        ? "1 comentário"
        : comentarios.length + " comentários";
    }

    if (comentarios.length === 0) {
      listaEl.innerHTML =
        '<div class="comments-empty">Ainda não há comentários nesta notícia. Seja o primeiro a participar.</div>';
      return;
    }

    listaEl.innerHTML = comentarios.map(function(c) {
      var podeApagar = user && c.autorUid === user.uid;
      return '<article class="comment-item">' +
        '<div class="comment-item-head">' +
          '<span class="comment-author">' + SF.escapar(c.autorNome || "Leitor") + '</span>' +
          '<time class="comment-time">' + SF.escapar(formatarDataHora(c.criadoEm)) + '</time>' +
        '</div>' +
        '<p class="comment-text">' + SF.escapar(c.texto) + '</p>' +
        (podeApagar
          ? '<div class="comment-actions">' +
              '<button type="button" class="comment-delete" data-delete-comment="' + SF.escapar(c.id) + '">Apagar</button>' +
            '</div>'
          : '') +
      '</article>';
    }).join("");

    listaEl.querySelectorAll("[data-delete-comment]").forEach(function(btn) {
      btn.addEventListener("click", async function() {
        var id = this.getAttribute("data-delete-comment");
        if (!id || !window.SF.db) return;
        if (!window.confirm("Apagar este comentário?")) return;
        try {
          await window.SF.db.collection("comments").doc(id).delete();
        } catch (err) {
          console.error("Erro ao apagar comentário:", err);
          window.alert("Não foi possível apagar o comentário.");
        }
      });
    });
  }

  function pararEscuta() {
    if (unsubscribeComentarios) {
      unsubscribeComentarios();
      unsubscribeComentarios = null;
    }
  }

  function iniciarNoticia(noticiaId) {
    noticiaAtualId = noticiaId;
    pararEscuta();
    renderizarEstruturaBase();

    var userAtual = window.SF.auth ? window.SF.auth.currentUser : null;
    renderizarAreaFormulario(userAtual);
    renderizarLista([], userAtual);

    if (!window.SF.db) {
      var listaEl = document.getElementById("comments-list");
      if (listaEl) {
        listaEl.innerHTML = '<div class="comments-empty">Base de dados indisponível para carregar comentários.</div>';
      }
      return;
    }

    unsubscribeComentarios = window.SF.db
      .collection("comments")
      .where("noticiaId", "==", noticiaId)
      .onSnapshot(function(snap) {
        var lista = [];
        snap.forEach(function(doc) {
          var d = doc.data() || {};
          lista.push({
            id: doc.id,
            autorUid: d.autorUid || "",
            autorNome: d.autorNome || "Leitor",
            texto: d.texto || "",
            criadoEm: d.criadoEm || null
          });
        });

        lista.sort(function(a, b) {
          var da = SF.paraData(a.criadoEm) || new Date(0);
          var db = SF.paraData(b.criadoEm) || new Date(0);
          return db - da;
        });

        var user = window.SF.auth ? window.SF.auth.currentUser : null;
        renderizarLista(lista, user);
      }, function(err) {
        console.warn("Erro ao ouvir comentários:", err);
        var listaEl = document.getElementById("comments-list");
        if (listaEl) {
          listaEl.innerHTML = '<div class="comments-empty">Não foi possível carregar os comentários.</div>';
        }
      });
  }

  function encerrar() {
    noticiaAtualId = null;
    pararEscuta();
  }

  window.addEventListener("sf:article-opened", function(ev) {
    var id = ev.detail && ev.detail.id;
    if (!id) return;
    iniciarNoticia(id);
  });

  window.addEventListener("sf:article-closed", function() {
    encerrar();
  });

  document.addEventListener("DOMContentLoaded", function() {
    if (window.SF.auth) {
      unsubscribeAuth = window.SF.auth.onAuthStateChanged(function(user) {
        if (!noticiaAtualId) return;
        renderizarAreaFormulario(user);
        var itens = document.querySelectorAll("#comments-list .comment-item");
        if (itens.length === 0) renderizarLista([], user);
      });
    }
  });
})();

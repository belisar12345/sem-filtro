(function() {
  window.SF = window.SF || {};

  var modoRegisto = false;

  function traduzirErro(codigo) {
    var mapa = {
      "auth/email-already-in-use": "Este e-mail já está registado. Passe para Entrar.",
      "auth/invalid-email": "O e-mail indicado não é válido.",
      "auth/weak-password": "A senha deve ter pelo menos 6 caracteres.",
      "auth/user-not-found": "Não existe conta com este e-mail.",
      "auth/wrong-password": "Senha incorreta.",
      "auth/invalid-credential": "E-mail ou senha incorretos.",
      "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos.",
      "auth/network-request-failed": "Sem ligação à rede. Verifique a internet."
    };
    return mapa[codigo] || "Não foi possível concluir. Verifique os dados e tente novamente.";
  }

  function marcarNavAtiva() {
    document.querySelectorAll(".bottom-nav .nav-item").forEach(function(item) {
      var href = item.getAttribute("href") || "";
      if (href.indexOf("/perfil.html") !== -1) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function() {
    marcarNavAtiva();

    var areaAuth = document.getElementById("area-auth");
    var areaLogado = document.getElementById("area-logado");
    var form = document.getElementById("form-perfil");
    var titulo = document.getElementById("titulo-perfil");
    var subtitulo = document.getElementById("subtitulo-perfil");
    var campNome = document.getElementById("campo-nome");
    var inputNome = document.getElementById("input-nome");
    var inputEmail = document.getElementById("input-email");
    var inputSenha = document.getElementById("input-senha");
    var btnSubmit = document.getElementById("btn-submit");
    var erroEl = document.getElementById("erro-perfil");
    var btnEntrar = document.getElementById("tab-entrar");
    var btnCriar = document.getElementById("tab-criar");
    var btnSair = document.getElementById("btn-sair");
    var loadingEl = document.getElementById("perfil-loading");

    function aplicarModo() {
      if (modoRegisto) {
        titulo.textContent = "Criar conta";
        subtitulo.textContent = "Crie uma conta gratuita para comentar e acompanhar as notícias.";
        campNome.style.display = "flex";
        inputNome.required = true;
        btnSubmit.textContent = "Criar conta";
        btnEntrar.classList.remove("active");
        btnCriar.classList.add("active");
        inputSenha.autocomplete = "new-password";
      } else {
        titulo.textContent = "Entrar";
        subtitulo.textContent = "Entre com o seu e-mail e senha para continuar.";
        campNome.style.display = "none";
        inputNome.required = false;
        btnSubmit.textContent = "Entrar";
        btnEntrar.classList.add("active");
        btnCriar.classList.remove("active");
        inputSenha.autocomplete = "current-password";
      }
      erroEl.style.display = "none";
    }

    btnEntrar.addEventListener("click", function() {
      modoRegisto = false;
      aplicarModo();
    });

    btnCriar.addEventListener("click", function() {
      modoRegisto = true;
      aplicarModo();
    });

    aplicarModo();

    function mostrarErro(msg) {
      erroEl.textContent = msg;
      erroEl.style.display = "block";
    }

    form.addEventListener("submit", async function(ev) {
      ev.preventDefault();
      erroEl.style.display = "none";

      if (!window.SF.auth) {
        mostrarErro("Serviço de autenticação indisponível. Verifique se o Firebase Auth está ativado.");
        return;
      }

      var email = inputEmail.value.trim();
      var senha = inputSenha.value;
      var nome = inputNome.value.trim();

      if (modoRegisto && nome.length < 2) {
        mostrarErro("Indique um nome com pelo menos 2 caracteres.");
        return;
      }

      btnSubmit.disabled = true;

      try {
        if (modoRegisto) {
          var cred = await window.SF.auth.createUserWithEmailAndPassword(email, senha);
          await cred.user.updateProfile({ displayName: nome });
          if (window.SF.db) {
            await window.SF.db.collection("users").doc(cred.user.uid).set({
              nome: nome,
              email: email,
              criadoEm: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
        } else {
          await window.SF.auth.signInWithEmailAndPassword(email, senha);
        }
        form.reset();
      } catch (err) {
        console.error(err);
        mostrarErro(traduzirErro(err.code));
      } finally {
        btnSubmit.disabled = false;
      }
    });

    btnSair.addEventListener("click", async function() {
      if (window.SF.auth) {
        await window.SF.auth.signOut();
      }
    });

    function mostrarLogado(user) {
      loadingEl.style.display = "none";
      areaAuth.style.display = "none";
      areaLogado.style.display = "block";

      var nomeEl = document.getElementById("perfil-nome");
      var emailEl = document.getElementById("perfil-email");
      var desdeEl = document.getElementById("perfil-desde");

      emailEl.textContent = user.email || "";
      nomeEl.textContent = user.displayName || "Leitor";

      if (window.SF.db) {
        window.SF.db.collection("users").doc(user.uid).get().then(function(doc) {
          if (doc.exists) {
            var d = doc.data();
            if (d.nome) nomeEl.textContent = d.nome;
            if (d.criadoEm) {
              desdeEl.textContent = SF.formatarData(d.criadoEm);
            } else {
              desdeEl.textContent = "—";
            }
          } else {
            desdeEl.textContent = "—";
          }
        }).catch(function() {
          desdeEl.textContent = "—";
        });
      } else {
        desdeEl.textContent = "—";
      }
    }

    function mostrarDeslogado() {
      loadingEl.style.display = "none";
      areaLogado.style.display = "none";
      areaAuth.style.display = "block";
    }

    if (!window.SF.auth) {
      loadingEl.textContent = "Firebase Auth não carregado.";
      areaAuth.style.display = "none";
      return;
    }

    window.SF.auth.onAuthStateChanged(function(user) {
      if (user) {
        mostrarLogado(user);
      } else {
        mostrarDeslogado();
      }
    });
  });
})();

(function() {
  window.SF = window.SF || {};

  // SUBSTITUA PELO SEU CLOUD NAME DO CLOUDINARY
  var CLOUDINARY_CLOUD_NAME = "pvbemqei";
  var CLOUDINARY_UPLOAD_PRESET = "sem_filtro_noticias";

  async function uploadImagem(file) {
    var url = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/image/upload";
    var formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    var resp = await fetch(url, { method: "POST", body: formData });
    if (!resp.ok) {
      throw new Error("Falha no upload para o Cloudinary.");
    }
    var data = await resp.json();
    return data.secure_url;
  }

  document.addEventListener("DOMContentLoaded", function() {
    var loadingEl = document.getElementById("admin-loading");
    var deslogadoEl = document.getElementById("admin-deslogado");
    var negadoEl = document.getElementById("admin-negado");
    var painelEl = document.getElementById("admin-painel");

    var form = document.getElementById("form-admin");
    var inputTitulo = document.getElementById("adm-titulo");
    var selectCategoria = document.getElementById("adm-categoria");
    var inputKicker = document.getElementById("adm-kicker");
    var textareaLead = document.getElementById("adm-resumo-lead");
    var inputResumo = document.getElementById("adm-resumo");
    var textareaConteudo = document.getElementById("adm-conteudo");
    var inputAutor = document.getElementById("adm-autor");
    var selectDestaque = document.getElementById("adm-destaque");
    var inputImagens = document.getElementById("adm-imagens");
    var previewEl = document.getElementById("admin-preview");
    var btnPublicar = document.getElementById("btn-publicar");
    var erroEl = document.getElementById("admin-erro");
    var sucessoEl = document.getElementById("admin-sucesso");
    var contadorConteudo = document.getElementById("adm-contador-conteudo");

    if (textareaConteudo && contadorConteudo) {
      textareaConteudo.addEventListener("input", function() {
        contadorConteudo.textContent = textareaConteudo.value.length + "/4000";
      });
    }

    if (inputImagens) {
      inputImagens.addEventListener("change", function() {
        previewEl.innerHTML = "";
        var files = inputImagens.files;
        for (var i = 0; i < files.length; i++) {
          var reader = new FileReader();
          (function(file) {
            reader.onload = function(e) {
              var img = document.createElement("img");
              img.src = e.target.result;
              previewEl.appendChild(img);
            };
          })(files[i]);
          reader.readAsDataURL(files[i]);
        }
      });
    }

    function mostrarPainel() {
      loadingEl.style.display = "none";
      deslogadoEl.style.display = "none";
      negadoEl.style.display = "none";
      painelEl.style.display = "block";
    }

    function mostrarDeslogado() {
      loadingEl.style.display = "none";
      painelEl.style.display = "none";
      negadoEl.style.display = "none";
      deslogadoEl.style.display = "block";
    }

    function mostrarNegado() {
      loadingEl.style.display = "none";
      painelEl.style.display = "none";
      deslogadoEl.style.display = "none";
      negadoEl.style.display = "block";
    }

    if (!window.SF.auth) {
      loadingEl.textContent = "Serviço de autenticação indisponível.";
      return;
    }

    window.SF.auth.onAuthStateChanged(async function(user) {
      if (!user) {
        mostrarDeslogado();
        return;
      }

      if (!window.SF.db) {
        mostrarNegado();
        return;
      }

      try {
        var doc = await window.SF.db.collection("users").doc(user.uid).get();
        var dados = doc.exists ? doc.data() : {};
        if (dados.role === "admin") {
          mostrarPainel();
        } else {
          mostrarNegado();
        }
      } catch (err) {
        console.warn("Erro ao verificar permissões:", err);
        mostrarNegado();
      }
    });

    form.addEventListener("submit", async function(ev) {
      ev.preventDefault();
      erroEl.style.display = "none";
      sucessoEl.style.display = "none";

      var titulo = inputTitulo.value.trim();
      var categoria = selectCategoria.value;
      var kicker = inputKicker.value.trim();
      var lead = textareaLead.value.trim();
      var resumo = inputResumo.value.trim();
      var conteudo = textareaConteudo.value.trim();
      var autor = inputAutor.value.trim() || "Redação Sem Filtro";
      var destaque = selectDestaque.value === "true";

      if (titulo.length < 3) {
        erroEl.textContent = "O título deve ter pelo menos 3 caracteres.";
        erroEl.style.display = "block";
        return;
      }

      if (conteudo.length < 20) {
        erroEl.textContent = "O texto completo deve ter pelo menos 20 caracteres.";
        erroEl.style.display = "block";
        return;
      }

      btnPublicar.disabled = true;

      try {
        var imagensUrls = [];
        var files = inputImagens.files;
        for (var i = 0; i < files.length; i++) {
          var url = await uploadImagem(files[i]);
          imagensUrls.push(url);
        }

        var user = window.SF.auth.currentUser;
        await window.SF.db.collection("articles").add({
          titulo: titulo,
          categoria: categoria,
          kicker: kicker,
          resumoLead: lead || resumo,
          resumo: resumo || lead,
          conteudo: conteudo,
          autorNome: autor,
          destaque: destaque,
          imagemUrl: imagensUrls[0] || "",
          imagens: imagensUrls,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp(),
          autorUid: user.uid
        });

        form.reset();
        previewEl.innerHTML = "";
        if (contadorConteudo) contadorConteudo.textContent = "0/4000";

        sucessoEl.textContent = "Notícia publicada com sucesso. O site já está atualizado.";
        sucessoEl.style.display = "block";
      } catch (err) {
        console.error(err);
        erroEl.textContent = "Não foi possível publicar. Verifique o Cloud Name/Preset do Cloudinary e as regras do Firestore.";
        erroEl.style.display = "block";
      } finally {
        btnPublicar.disabled = false;
      }
    });
  });
})();

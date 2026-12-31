(function() {
  window.SF = window.SF || {};

  var CLOUDINARY_CLOUD_NAME = "pvbemqei";
  var CLOUDINARY_UPLOAD_PRESET = "sem_filtro_noticias";

  async function uploadImagem(file) {
    var url = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/image/upload";
    var formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    var resp = await fetch(url, { method: "POST", body: formData });
    if (!resp.ok) throw new Error("Falha no upload da imagem para o Cloudinary.");
    var data = await resp.json();
    return data.secure_url;
  }

  async function uploadVideo(file) {
    if (file.size > 80 * 1024 * 1024) {
      throw new Error("O vídeo \"" + file.name + "\" é demasiado grande (máx. 80 MB).");
    }
    var url = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/video/upload";
    var formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    var resp = await fetch(url, { method: "POST", body: formData });
    if (!resp.ok) throw new Error("Falha no upload do vídeo para o Cloudinary.");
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
    var textareaFontes = document.getElementById("adm-fontes");
    var inputAutor = document.getElementById("adm-autor");
    var selectDestaque = document.getElementById("adm-destaque");
    var selectActualizacao = document.getElementById("adm-marcar-actualizacao");
    var inputImagens = document.getElementById("adm-imagens");
    var inputLegenda = document.getElementById("adm-legenda-imagem");
    var inputAlt = document.getElementById("adm-alt-imagem");
    var inputVideos = document.getElementById("adm-videos");
    var previewEl = document.getElementById("admin-preview");
    var previewVideosEl = document.getElementById("admin-videos-preview");
    var btnPublicar = document.getElementById("btn-publicar");
    var erroEl = document.getElementById("admin-erro");
    var sucessoEl = document.getElementById("admin-sucesso");
    var contadorConteudo = document.getElementById("adm-contador-conteudo");

    if (textareaConteudo && contadorConteudo) {
      textareaConteudo.addEventListener("input", function() {
        contadorConteudo.textContent = textareaConteudo.value.length + "/4000";
      });
    }

    if (inputImagens && previewEl) {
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

    if (inputVideos && previewVideosEl) {
      inputVideos.addEventListener("change", function() {
        previewVideosEl.innerHTML = "";
        var files = inputVideos.files;
        for (var i = 0; i < files.length; i++) {
          var div = document.createElement("div");
          div.style.cssText = "font-size:12px;color:#3F3F46;background:#F9F9FA;border:1px solid #E4E4E7;padding:6px 10px;border-radius:3px;margin-top:6px;width:100%";
          var mb = (files[i].size / (1024 * 1024)).toFixed(1);
          div.textContent = "Vídeo selecionado: " + files[i].name + " (" + mb + " MB)";
          previewVideosEl.appendChild(div);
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
      if (!user) { mostrarDeslogado(); return; }
      if (!window.SF.db) { mostrarNegado(); return; }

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
      var fontesRaw = textareaFontes ? textareaFontes.value.trim() : "";
      var autor = inputAutor.value.trim() || "Redação Sem Filtro";
      var destaque = selectDestaque.value === "true";
      var marcarActualizacao = selectActualizacao && selectActualizacao.value === "true";
      var legendaImagem = inputLegenda ? inputLegenda.value.trim() : "";
      var altImagem = inputAlt ? inputAlt.value.trim() : "";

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

      var fontes = fontesRaw
        ? fontesRaw.split(/\n+/).map(function(f) { return f.trim(); }).filter(Boolean)
        : [];

      btnPublicar.disabled = true;
      btnPublicar.textContent = "A publicar...";

      try {
        var imagensUrls = [];
        var filesImg = inputImagens.files;
        for (var i = 0; i < filesImg.length; i++) {
          btnPublicar.textContent = "A enviar imagem " + (i + 1) + "/" + filesImg.length + "...";
          var urlImg = await uploadImagem(filesImg[i]);
          imagensUrls.push(urlImg);
        }

        var videosUrls = [];
        var filesVid = inputVideos.files;
        for (var j = 0; j < filesVid.length; j++) {
          btnPublicar.textContent = "A enviar vídeo " + (j + 1) + "/" + filesVid.length + "...";
          var urlVid = await uploadVideo(filesVid[j]);
          videosUrls.push(urlVid);
        }

        btnPublicar.textContent = "A guardar notícia...";

        var user = window.SF.auth.currentUser;
        var payload = {
          titulo: titulo,
          categoria: categoria,
          kicker: kicker,
          resumoLead: lead || resumo,
          resumo: resumo || lead,
          conteudo: conteudo,
          fontes: fontes,
          autorNome: autor,
          destaque: destaque,
          legendaImagem: legendaImagem,
          altImagem: altImagem,
          imagemUrl: imagensUrls[0] || "",
          imagens: imagensUrls,
          videoUrl: videosUrls[0] || "",
          videos: videosUrls,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp(),
          autorUid: user.uid
        };

        if (marcarActualizacao) {
          payload.atualizadoEm = firebase.firestore.FieldValue.serverTimestamp();
        }

        await window.SF.db.collection("articles").add(payload);

        form.reset();
        previewEl.innerHTML = "";
        previewVideosEl.innerHTML = "";
        if (contadorConteudo) contadorConteudo.textContent = "0/4000";

        sucessoEl.textContent = "Notícia publicada com sucesso. O site já está atualizado.";
        sucessoEl.style.display = "block";
      } catch (err) {
        console.error(err);
        erroEl.textContent = err.message || "Não foi possível publicar. Verifique o Cloudinary e o Firestore.";
        erroEl.style.display = "block";
      } finally {
        btnPublicar.disabled = false;
        btnPublicar.textContent = "Publicar notícia";
      }
    });
  });
})();

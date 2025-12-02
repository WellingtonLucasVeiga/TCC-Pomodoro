document.addEventListener("DOMContentLoaded", () => {
  const openBtn = document.getElementById("openTasksOverlay");
  const overlay = document.getElementById("tasksOverlay");
  const box = overlay.querySelector(".tasks-box");

  openBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    box.innerHTML = "<p style='padding:20px'>Carregando tarefas...</p>";
    overlay.style.display = "flex";

    try {
      // 1) injeta o HTML
      const response = await fetch("/tasks.html");
      const html = await response.text();
      box.innerHTML = html;

      // 2) garante Sortable carregado primeiro
      await loadJS("https://cdn.jsdelivr.net/npm/sortablejs@latest/Sortable.min.js");

      // 3) carrega o CSS (não precisa await, mas pode)
      await loadCSS("/style/tasks.css");
      await loadCSS("/style/style.css");


      // 4) carrega o JS das tarefas
      await loadJS("../js/tasks.js");

      // 5) executar as inicializações que tasks.js normalmente faria no DOMContentLoaded
      // verifica existência antes de chamar para evitar erros
      if (typeof inicializarSortables === "function") inicializarSortables();
      if (typeof aplicarAutoAjuste === "function") {
        document.querySelectorAll('.adjustTextArea').forEach(aplicarAutoAjuste);
      }
      // se houver função para inicializar listeners salvos, chama também:
      if (typeof inicializarListenerSalvar === "function") {
        document.querySelectorAll('.tarefa').forEach(t => inicializarListenerSalvar(t));
      }

      // debug
      console.log("tasks: HTML, Sortable e tasks.js carregados; inicializações chamadas.");

      // ✅ 6) carrega as tarefas do usuário
      if (typeof carregarTarefasDoUsuario === "function") {
        await carregarTarefasDoUsuario();
        console.log("Tarefas do usuário carregadas com sucesso!");
      } else {
        console.warn("Função carregarTarefasDoUsuario() não encontrada.");
      }

      console.log("tasks: HTML, Sortable e tasks.js carregados; inicializações chamadas.");
    } catch (err) {
      console.error("Erro ao carregar tasks:", err);
      box.innerHTML = "<p>Erro ao carregar as tarefas.</p>";
    }
  });

  // Fecha o overlay clicando fora da caixa
  window.addEventListener("click", (e) => {
    if (e.target === overlay) {
      overlay.style.display = "none";
      box.innerHTML = "";
    }
  });
});

async function salvarTarefa(tarefa) {
  console.log("💾 Iniciando salvamento da tarefa...");

  const id = tarefa.dataset.id;
  const titulo = tarefa.querySelector('.taskTitle').value;
  const descricao = tarefa.querySelector('.adjustTextArea').value;
  const token = localStorage.getItem("token");
  const subtarefas = Array.from(tarefa.querySelectorAll('.subtarefa textarea')).map(t => t.value);

  const imagensExistentes = Array.from(tarefa.querySelectorAll('.imagem-tarefa')).map(img => img.src);
  console.log("📸 Imagens existentes:", imagensExistentes);

  const url = id ? `http://localhost:3000/tasks/${id}` : `http://localhost:3000/tasks`;
  const method = id ? "PUT" : "POST";
  console.log(`🔹 Enviando requisição ${method} para: ${url}`);

  try {
    // 🔹 1. Cria ou atualiza a tarefa
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ titulo, descricao, subtarefas, imagens: imagensExistentes })
    });

    console.log("📤 Resposta da tarefa recebida:", res.status);

    const data = await res.json();
    console.log("📦 Resposta JSON da tarefa:", data);

    const taskId = id || data.id;
    tarefa.dataset.id = taskId;
    console.log(`✅ ${method === "PUT" ? "Tarefa atualizada" : "Tarefa criada"} com ID:`, taskId);

    // 🔹 2. Verifica se há novas imagens
    const fileInput = tarefa.querySelector('.file-input');
    if (!fileInput) {
      console.log("⚠️ Nenhum input de arquivo encontrado.");
      return;
    }

    console.log("🧾 Arquivos selecionados:", fileInput.files.length);

    if (fileInput.files.length > 0) {
      for (const file of fileInput.files) {
        console.log("⬆️ Enviando imagem:", file.name);

        const formData = new FormData();
        formData.append("imagem", file);

        const uploadRes = await fetch(`http://localhost:3000/tasks/upload/${taskId}`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
          body: formData
        });

        console.log("📤 Resposta do upload:", uploadRes.status);

        const uploadData = await uploadRes.json();
        console.log("📦 Retorno do upload:", uploadData);

        if (uploadData.sucesso) {
          const taskImages = tarefa.querySelector('.taskImages');
          const imgEl = document.createElement('img');
          imgEl.src = uploadData.imagem;
          imgEl.classList.add('imagem-tarefa');
          taskImages.appendChild(imgEl);
          console.log("🖼️ Imagem adicionada ao DOM:", uploadData.imagem);
        } else {
          console.warn("⚠️ Falha no upload da imagem:", uploadData);
        }
      }

      fileInput.value = "";
      console.log("🧹 Input de imagem limpo após upload.");
    } else {
      console.log("📭 Nenhum novo arquivo para enviar.");
    }

  } catch (err) {
    console.error("❌ Erro ao salvar tarefa:", err);
  }
}





// helpers (como antes)
function loadCSS(href) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`link[href="${href}"]`)) return resolve();
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = resolve;
    link.onerror = reject;
    document.head.appendChild(link);
  });
}

function loadJS(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Erro ao carregar script: ${src}`));
    document.body.appendChild(script);
  });
}

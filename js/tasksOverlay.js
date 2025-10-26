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
  const id = tarefa.dataset.id; // se existir, atualiza
  const titulo = tarefa.querySelector('.taskTitle').value;
  const descricao = tarefa.querySelector('.adjustTextArea').value;
  const imagens = Array.from(tarefa.querySelectorAll('.imagem-tarefa')).map(img => img.src);
  const subtarefas = Array.from(tarefa.querySelectorAll('.subtarefa textarea')).map(t => t.value);

  try {
    const res = await fetch('http://localhost:3000/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, titulo, descricao, imagens, subtarefas }),
    });
    const data = await res.json();
    if (data.status === 'atualizado') {
      console.log('Tarefa atualizada com sucesso!');
    } else if (data.status === 'criado') {
      tarefa.dataset.id = data.id;
      console.log('Tarefa criada com sucesso!');
    }
  } catch (err) {
    console.error('Erro ao salvar tarefa:', err);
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

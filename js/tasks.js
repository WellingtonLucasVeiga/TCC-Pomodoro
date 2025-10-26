

async function carregarTarefasDoUsuario() {
    inicializarSortables();
    const token = localStorage.getItem("token");
    if (!token) {
        alert("Usuário não está logado!");
        return;
    }

    try {
        const res = await fetch("http://localhost:3000/tasks", { headers: { "Authorization": "Bearer " + token } });

        const tasks = await res.json();

        if (!Array.isArray(tasks)) {
            console.error("Tasks não é um array:", tasks);
            return;
        }


        const container = document.getElementById('taskListas');
        container.innerHTML = ""; // limpa tarefas antigas

        tasks.forEach(t => {
            const taskHTML = `
                <article class="tarefa" data-id="${t.id}">
                    <div class="checkbox">
                        <input type="checkbox" ${t.concluida ? "checked" : ""}>
                        <span class="custom-checkbox"></span>
                    </div>
                    <div class="taskInfo">
                        <input type="text" placeholder="Ler Dom Casmurro" class="taskTitle" maxlength="40" value="${t.titulo}">
                        <section class="upload-container">
                            <label class="custom-file-label" style="cursor:pointer;">
                                <img src="../assets/tasks/addImage.png" alt="Botão Upload" />
                                <input type="file" class="file-input" accept="image/png, image/gif, image/jpeg" style="display:none" />
                            </label>
                        </section>
                        <section class="taskDesc">
                            <textarea rows="2" class="adjustTextArea">${t.descricao}</textarea>
                            <div class="subtarefas-container">
                                ${t.subtarefas.map(s => `<div class="subtarefa"><textarea>${s}</textarea></div>`).join('')}
                                <button class="addSubTask">
                                    <img src="../assets/tasks/BtnAddSubtask.png" alt="">
                                    <span>Adicionar Subtarefa..</span>
                                </button>
                            </div>
                            <div class="taskImages">
                                ${t.imagens.map(img => `<img src="${img}" class="imagem-tarefa" />`).join('')}
                            </div>
                        </section>
                    </div>
                </article>
            `;
            container.insertAdjacentHTML("beforeend", taskHTML);
        });

        inicializarSortables(); // garante que drag-and-drop funcione
        document.querySelectorAll('.adjustTextArea').forEach(aplicarAutoAjuste);

    } catch (err) {
        console.error("Erro ao carregar tarefas:", err);
    }
}



const btnAdicionar = document.getElementById('addTask');

function inicializarListenerSalvar(tarefaElemento) {
    const token = localStorage.getItem("token");
    if (!token) {
        console.error("Token não encontrado");
        return;
    }

    // Exemplo: salvar automaticamente ao mudar o título
    const tituloInput = tarefaElemento.querySelector(".task-title");
    const descricaoInput = tarefaElemento.querySelector(".task-desc");

    if (tituloInput) {
        tituloInput.addEventListener("input", async () => {
            await salvarAlteracaoTarefa(tarefaElemento.dataset.id, {
                nome: tituloInput.textContent.trim(),
            }, token);
        });
    }

    if (descricaoInput) {
        descricaoInput.addEventListener("input", async () => {
            await salvarAlteracaoTarefa(tarefaElemento.dataset.id, {
                descricao: descricaoInput.textContent.trim(),
            }, token);
        });
    }
}

// Salvar alterações da tarefa
async function salvarAlteracaoTarefa(id, dados, token) {
    try {
        const res = await fetch(`http://localhost:3000/tasks/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(dados),
        });
        if (!res.ok) throw new Error("Erro ao salvar alteração");
        console.log("Alteração salva!");
    } catch (err) {
        console.error("Erro ao salvar alteração:", err);
    }
}


// Cria uma nova tarefa quando o botão é clicado
btnAdicionar.addEventListener('click', () => {
    const container = document.getElementById('taskListas');

    // 🔹 Pega o token do localStorage
    const token = localStorage.getItem("token");
    if (!token) {
        alert("Você precisa estar logado para adicionar tarefas.");
        return;
    }

    // 🔹 Cria o HTML da nova tarefa
    container.insertAdjacentHTML("beforeend", `
        <article class="tarefa" data-id="">
            <div class="checkbox">
                <input type="checkbox">
                <span class="custom-checkbox"></span>
            </div>
            <div class="taskInfo">
                <input type="text" placeholder="Ler Dom Casmurro" class="taskTitle" maxlength="40">
                <section class="upload-container">
                    <label class="custom-file-label" style="cursor:pointer;">
                        <img src="../assets/tasks/addImage.png" alt="Botão Upload" />
                        <input type="file" class="file-input" accept="image/png, image/gif, image/jpeg" style="display:none" />
                    </label>
                </section>
                <section class="taskDesc">
                    <textarea placeholder="Uma página" rows="2" class="adjustTextArea"></textarea>
                    <div class="subtarefas-container">
                        <button class="addSubTask">
                            <img src="../assets/tasks/BtnAddSubtask.png" alt="">
                            <span>Adicionar Subtarefa..</span>
                        </button>
                    </div>
                    <div class="taskImages"></div>
                </section>
            </div>
        </article>
    `);

    const novaTarefa = container.lastElementChild;

    // 🔹 Salva tarefa vazia no banco
    fetch('http://localhost:3000/tasks', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` // envia token corretamente
        },
        body: JSON.stringify({
            titulo: '',
            descricao: '',
            imagens: [],
            subtarefas: []
        }),
    })
        .then(async res => {
            if (!res.ok) {
                const erro = await res.text();
                throw new Error(`Erro ao salvar tarefa: ${erro}`);
            }
            return res.json();
        })
        .then(data => {
            if (data.id) {
                novaTarefa.dataset.id = data.id; // vincula ID do banco
                inicializarListenerSalvar(novaTarefa);
                inicializarSortables();
                console.log("Tarefa criada com sucesso:", data.id);
            }
        })
        .catch(err => {
            console.error(err);
            alert("Erro ao salvar a tarefa. Veja o console para detalhes.");
        });

    novaTarefa.querySelectorAll('.adjustTextArea').forEach(aplicarAutoAjuste);
    inicializarSortables();
});


// Permite arrastar subtarefas
function inicializarSortables() {
    document.querySelectorAll('.subtarefas-container').forEach(container => {
        new Sortable(container, {
            animation: 150,
            ghostClass: 'subtarefa-ghost',
            draggable: '.subtarefa'
        });
    });
}

// Adiciona nova subtarefa ao clicar no botão
document.addEventListener('click', function (e) {
    const botao = e.target.closest('.addSubTask');
    if (botao) {
        const novoElemento = `
                    <div class="subtarefa animada">
                        <div class="left">
                            <div class="circle"></div>
                            <textarea rows="2" class="adjustTextArea" name="descTask"></textarea>
                        </div>
                        <div class="drag-icon">
                            <img src="../assets/tasks/grabIcon.png" alt="">
                        </div>
                    </div>
                `;
        botao.insertAdjacentHTML("beforebegin", novoElemento);

        const novaSubtarefa = botao.previousElementSibling;
        if (novaSubtarefa) {
            const novoTextarea = novaSubtarefa.querySelector('.adjustTextArea');
            aplicarAutoAjuste(novoTextarea);

            // Salva tarefa ao editar subtarefa
            novoTextarea.addEventListener('input', () => {
                const tarefa = novoTextarea.closest('.tarefa');
                if (tarefa) salvarTarefa(tarefa);
            });
        }
    }
});

// Permite upload de imagens nas tarefas
document.getElementById('taskListas').addEventListener('change', function (e) {
    const input = e.target;
    if (!input.classList.contains('file-input')) return;

    const file = input.files[0];
    if (!file) return;

    const tarefa = input.closest('.tarefa');
    if (!tarefa) return;

    const taskDesc = tarefa.querySelector('.taskDesc');
    const imagensAtuais = taskDesc.querySelectorAll('.imagem-tarefa');

    if (imagensAtuais.length >= 4) {
        mostrarPopup('Você só pode adicionar até 4 imagens por tarefa.');
        input.value = '';
        return;
    }

    const imgURL = URL.createObjectURL(file);
    const img = document.createElement('img');
    img.src = imgURL;
    img.alt = 'Imagem da tarefa';
    img.classList.add('imagem-tarefa');

    tarefa.querySelector('.taskImages').appendChild(img);
    input.value = '';
});

// Ajusta a altura dos textareas automaticamente
function autoAjustar(textarea) {
    textarea.style.height = textarea.scrollHeight + "px";
}

function aplicarAutoAjuste(textarea) {
    autoAjustar(textarea);
    textarea.addEventListener("input", () => autoAjustar(textarea));
}

document.querySelectorAll('.adjustTextArea').forEach(aplicarAutoAjuste);

// Mostra um popup simples
function mostrarPopup(mensagem) {
    const popup = document.createElement('div');
    popup.classList.add('popup-alert');
    popup.textContent = mensagem;
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 3000);
}

// Permite destacar uma tarefa ao clicar
document.querySelectorAll('.tarefa').forEach(tarefa => {
    tarefa.addEventListener('click', () => {
        document.querySelectorAll('.tarefa').forEach(t => t.classList.remove('active'));
        tarefa.classList.add('active');
    });
});

// Escuta as mudanças nos checkboxes das tarefas
document.getElementById('taskListas').addEventListener('change', e => {
    const input = e.target;
    if (input.type === 'checkbox') {
        const tarefa = input.closest('.tarefa');
        if (!tarefa) return;

        const id = tarefa.dataset.id;
        if (!id) {
            alert('Essa tarefa ainda não foi salva no banco.');
            // desmarca o checkbox porque não pode concluir
            input.checked = false;
            return;
        }

        if (input.checked) {
            fetch('http://localhost:3000/tasks/concluir', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` // token precisa existir no seu frontend
                },
                body: JSON.stringify({ id }),
            })
                .then(res => res.json())
                .then(data => {
                    if (data.status === 'concluida') {
                        // Adiciona a animação fade out
                        tarefa.classList.add('fade-out');

                        // Espera a animação acabar antes de remover
                        tarefa.addEventListener('animationend', () => {
                            tarefa.remove();
                            mostrarPopup('Tarefa concluída!');
                        }, { once: true });

                    } else if (data.erro) {
                        mostrarPopup('Erro: ' + data.erro);
                        input.checked = false; // desfaz o checkbox
                    }
                })
                .catch(err => {
                    console.error(err);
                    mostrarPopup('Erro ao concluir tarefa');
                    input.checked = false; // desfaz o checkbox
                });
        }
        // Se o checkbox for desmarcado, desfaz a conclusão
        else {
            fetch('http://localhost:3000/tasks/desfazer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            })
                .then(res => res.json())
                .then(data => {
                    if (data.status === 'pendente') {
                        tarefa.classList.remove('fade-out');
                        mostrarPopup('Tarefa marcada como pendente!');
                    } else if (data.erro) {
                        mostrarPopup('Erro: ' + data.erro);
                        input.checked = true; // desfaz o checkbox
                    }
                })
                .catch(err => {
                    console.error(err);
                    mostrarPopup('Erro ao desfazer conclusão');
                    input.checked = true; // desfaz o checkbox
                });
        }
    }
});

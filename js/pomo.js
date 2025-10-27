/* ============================
          Variáveis de tempo (minutos/segundos)
          ============================ */
let tempoPomodoroMin = 25, tempoPomodoroSec = 0;
let tempoPausaCurtaMin = 5, tempoPausaCurtaSec = 0;
let tempoPausaLongaMin = 15, tempoPausaLongaSec = 0;

// DOM
const tempoEl = document.getElementById("tempoDecorrido");
const modoAtualEl = document.getElementById("modoAtual");
const playCheckbox = document.querySelector(".play-btn");
const pomoNameInput = document.getElementById("pomoName");
const pomosFeitosEl = document.querySelector('#pomoInfo span');
const returnButton = document.getElementById('returnBtn');
const proceedButton = document.getElementById('proceedBtn');
const statusTextPomo = document.querySelector('#pauseControl p');
const somPomodoro = new Audio("assets/pomodoro/pomodoro.mp3");
const somPausaCurta = new Audio("assets/pomodoro/pausa-curta.mp3");
const somPausaLonga = new Audio("assets/pomodoro/pausa-longa.mp3");

// Pré-carrega
somPomodoro.load();
somPausaCurta.load();
somPausaLonga.load();

// Stop button (custom)
const stopBtn = document.createElement("button");
stopBtn.textContent = "⏹️";
stopBtn.style.marginLeft = "10px";
stopBtn.style.display = "none";
playCheckbox.parentElement.appendChild(stopBtn);

// Timer
let timerInterval;
let segundos = 0;
let clickCount = 0;
let contadorPausasCurta = 0;

// Histórico carregado do localStorage
let pomodoroHistory = JSON.parse(localStorage.getItem("pomodoroHistorico")) || [];

/* ============================
   Configurações (modal + sliders)
   ============================ */
// --- Modal ---
const abrirConfig = document.getElementById('abrirConfig');
const configModal = document.getElementById('configModal');
const closeBtn = document.querySelector('.closeBtn');
const cancelarConfigBtn = document.getElementById('cancelConfigBtn');
const salvarConfigBtn = document.getElementById('salvarConfigBtn');

// abrir / fechar modal
abrirConfig.addEventListener('click', () => configModal.classList.add('show'));
closeBtn.addEventListener('click', () => configModal.classList.remove('show'));
cancelarConfigBtn.addEventListener('click', () => configModal.classList.remove('show'));
window.addEventListener('click', e => { if (e.target === configModal) configModal.classList.remove('show'); });

// --- Sliders e inputs numéricos ---
const sliders = {
    pomodoro: document.getElementById("pomodoroSlider"),
    pausaCurta: document.getElementById("pausaCurtaSlider"),
    pausaLonga: document.getElementById("pausaLongaSlider")
};

const valores = {
    pomodoro: document.getElementById("pomodoroValue"),
    pausaCurta: document.getElementById("pausaCurtaValue"),
    pausaLonga: document.getElementById("pausaLongaValue")
};

// Aqui garantimos que, ao iniciar a página, o localStorage será atualizado
document.addEventListener("DOMContentLoaded", () => {
    sincronizarHistorico();
});

// Função de sincronização entre range e number
function sincronizar(slider, input, min, max) {
    // quando mover o slider
    slider.addEventListener("input", () => {
        input.value = slider.value;
    });

    // quando digitar manualmente
    input.addEventListener("input", () => {
        let valor = parseInt(input.value);
        if (isNaN(valor)) valor = min;
        valor = Math.max(min, Math.min(max, valor));
        input.value = valor;
        slider.value = valor;
    });
}

monitorShow();


// Conecta todos
sincronizar(sliders.pomodoro, valores.pomodoro, 1, 180);
sincronizar(sliders.pausaCurta, valores.pausaCurta, 1, 15);
sincronizar(sliders.pausaLonga, valores.pausaLonga, 5, 30);


// Referências
const modoAtual = document.getElementById("modoAtual");

const valoresDoPomo = {
    pomodoro: document.getElementById("pomodoroValue"),
    pausaCurta: document.getElementById("pausaCurtaValue"),
    pausaLonga: document.getElementById("pausaLongaValue")
};

const ativarNotificacoesBtn = document.getElementById("ativarNotificacoesBtn");

ativarNotificacoesBtn.addEventListener("click", () => {
    if (!("Notification" in window)) {
        alert("Este navegador não suporta notificações.");
        return;
    }

    Notification.requestPermission().then(permission => {
        console.log("Permissão de notificação:", permission);
        if (permission === "granted") {
            alert("Notificações ativadas! Você receberá alertas ao terminar cada Pomodoro ou pausa.");
            // Opcional: esconde o botão depois que ativar
            ativarNotificacoesBtn.style.display = "none";
        } else if (permission === "denied") {
            alert("Você bloqueou as notificações. Para ativar, altere nas configurações do navegador.");
        }
    });
});



// Botão salvar
salvarConfigBtn.addEventListener("click", () => {
    const tempoPomodoroMinNovo = parseInt(sliders.pomodoro.value);
    const tempoPausaCurtaMinNovo = parseInt(sliders.pausaCurta.value);
    const tempoPausaLongaMinNovo = parseInt(sliders.pausaLonga.value);

    const autoStartNextPomodoro = document.getElementById("autoStartNextPomodoro")?.checked || false;
    const autoStartNextBreak = document.getElementById("autoStartNextBreak")?.checked || false;
    const numPausasAntesLonga = parseInt(document.getElementById("numPausasAntesLonga")?.value) || 4;

    // Atualiza variáveis globais
    tempoPomodoroMin = tempoPomodoroMinNovo;
    tempoPausaCurtaMin = tempoPausaCurtaMinNovo;
    tempoPausaLongaMin = tempoPausaLongaMinNovo;

    // Salva tudo no localStorage
    const config = {
        pomodoro: tempoPomodoroMin,
        pausaCurta: tempoPausaCurtaMin,
        pausaLonga: tempoPausaLongaMin,
        autoStartNextPomodoro,
        autoStartNextBreak,
        numPausasAntesLonga
    };

    localStorage.setItem("configPomodoro", JSON.stringify(config));

    // Atualiza o monitor
    // Atualiza o monitor
    const modoAtivo = statusTextPomo.textContent.trim().toLowerCase();
    let novoTempo = 0;
    if (modoAtivo === "pomodoro") novoTempo = tempoPomodoroMin;
    else if (modoAtivo === "pausa curta") novoTempo = tempoPausaCurtaMin;
    else if (modoAtivo === "pausa longa") novoTempo = tempoPausaLongaMin;

    // Atualiza o h2 do modo atual com :00
    modoAtual.textContent = `${String(novoTempo).padStart(2, '0')}:00`;


    configModal.classList.remove("show");
    console.log("Tempos salvos:", config);
});



function capitalize(str) {
    return str.replace(/\b\w/g, c => c.toUpperCase());
}


/* ============================
   Funções do timerf
   ============================ */
function atualizarAvisoTempo() {
    const modo = statusTextPomo.textContent.trim().toLowerCase();
    let min = 0, sec = 0;
    if (modo === 'pomodoro') { min = tempoPomodoroMin; sec = tempoPomodoroSec; }
    else if (modo === 'pausa curta') { min = tempoPausaCurtaMin; sec = tempoPausaCurtaSec; }
    else if (modo === 'pausa longa') { min = tempoPausaLongaMin; sec = tempoPausaLongaSec; }
    modoAtualEl.textContent = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}

// Função segura para formatar segundos -> "MM:SS"
function formatarTempo(segundos) {
    const s = Number(segundos);
    if (!Number.isFinite(s) || isNaN(s) || s <= 0) return "00:00";
    const min = Math.floor(s / 60);
    const seg = Math.floor(s % 60);
    return `${String(min).padStart(2, "0")}:${String(seg).padStart(2, "0")}`;
}

function iniciarPausaCurta() {
    statusTextPomo.textContent = "Pausa Curta";
    iniciarPomodoro();
}

function iniciarPausaLonga() {
    statusTextPomo.textContent = "Pausa Longa";
    iniciarPomodoro();
}



function iniciarPomodoro() {
    stopBtn.style.display = "inline-block";
    returnButton.style.display = "none";
    proceedButton.style.display = "none";
    tempoEl.style.display = "block";

    segundos = 0;
    tempoEl.textContent = formatarTempo(segundos);

    const modo = statusTextPomo.textContent.trim().toLowerCase();
    const config = JSON.parse(localStorage.getItem("configPomodoro")) || {};
    let tempoMaxSegundos = 0;

    if (modo === 'pomodoro') tempoMaxSegundos = (config.pomodoro || tempoPomodoroMin) * 60;
    else if (modo === 'pausa curta') tempoMaxSegundos = (config.pausaCurta || tempoPausaCurtaMin) * 60;
    else if (modo === 'pausa longa') tempoMaxSegundos = (config.pausaLonga || tempoPausaLongaMin) * 60;

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        segundos++;
        tempoEl.textContent = formatarTempo(segundos);

        // Timer terminou
        if (segundos >= tempoMaxSegundos) {
            clearInterval(timerInterval);

            salvarPomodoro(segundos);

            const modoFinalizado = modo;

            // Aviso de finalizado por 3s
            modoAtualEl.textContent = "✅ Finalizado!";
            tocarSomFim(modoFinalizado);
            notificarFim(modoFinalizado);

            if (!historyOpen) toggleHistory();

            // Volta os botões e o play
            returnButton.style.display = "inline-block";
            proceedButton.style.display = "inline-block";
            stopBtn.style.display = "none";
            playCheckbox.checked = false;

            segundos = 0;
            tempoEl.textContent = formatarTempo(segundos);

            // Auto-start apenas se estiver ativado
            if (modoFinalizado === "pomodoro" && config.autoStartNextBreak) {
                contadorPausasCurta++;
                if (contadorPausasCurta >= (config.numPausasAntesLonga || 4)) {
                    contadorPausasCurta = 0;
                    iniciarPausaLonga();
                } else {
                    iniciarPausaCurta();
                }
            } else if ((modoFinalizado === "pausa curta" || modoFinalizado === "pausa longa") && config.autoStartNextPomodoro) {
                iniciarPomodoro();
            }
        }

    }, 1000);
}



function pausarPomodoro() {
    clearInterval(timerInterval);
}

function pararPomodoro() {
    // Salva o pomodoro antes de zerar o timer
    if (statusTextPomo.textContent.trim().toLowerCase() === "pomodoro") {
        salvarPomodoro(segundos); // ✅ passa o tempo decorrido
        if (!historyOpen) toggleHistory(); // abre o slider automaticamente ao salvar
    }

    // Agora reseta o timer
    clearInterval(timerInterval);
    segundos = 0;
    tempoEl.textContent = formatarTempo(segundos);
    modoAtualEl.textContent = "Pomodoro";
    playCheckbox.checked = false;
    stopBtn.style.display = "none";
    returnButton.style.display = "inline-block";
    proceedButton.style.display = "inline-block";
}

// Função para tocar som específico de acordo com o modo
function tocarSomFim(modo) {
    if (modo === "pomodoro") somPomodoro.play();
    else if (modo === "pausa curta") somPausaCurta.play();
    else if (modo === "pausa longa") somPausaLonga.play();
}

function notificarFim(modo) {
    if (!("Notification" in window)) return; // Verifica suporte

    const titulo = `⏰ ${capitalize(modo)} finalizado!`;
    const opcoes = {
        body: `O ${modo} acabou. Hora de continuar!`,
        icon: "assets/pomodoro/pomodoro.png" // opcional, pode trocar pelo seu ícone
    };

    // Se a permissão já foi concedida
    if (Notification.permission === "granted") {
        new Notification(titulo, opcoes);
    }
    // Se ainda não foi negada, pede permissão
    else if (Notification.permission === "default") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification(titulo, opcoes);
            }
        });
    }
    // Se negada, não faz nada
}

function monitorShow() {
    const modo = statusTextPomo.textContent.trim().toLowerCase();
    let minutos = 0;

    if (modo === 'pomodoro') minutos = JSON.parse(localStorage.getItem("configPomodoro"))?.pomodoro || tempoPomodoroMin;
    else if (modo === 'pausa curta') minutos = JSON.parse(localStorage.getItem("configPomodoro"))?.pausaCurta || tempoPausaCurtaMin;
    else if (modo === 'pausa longa') minutos = JSON.parse(localStorage.getItem("configPomodoro"))?.pausaLonga || tempoPausaLongaMin;

    // Sempre exibe minutos completos com :00
    tempoEl.textContent = `${minutos.toString().padStart(2, '0')}:00`;

    document.getElementById("pomodoroMonitor").classList.add("show");
    document.getElementById("modoAtual").classList.add("show");
}

async function salvarPomodoro(tempoDecorrido) {
    // Pega o nome do pomodoro (ou usa "Sem título" como padrão)
    const nomeBase = pomoNameInput?.value?.trim() || "Sem título";

    // Carrega histórico atual do localStorage
    let historico = JSON.parse(localStorage.getItem("pomodoroHistorico")) || [];

    // Usa o tempo decorrido recebido (em segundos)
    const duracaoSegundos = Number(tempoDecorrido) || 0;

    // Cria a nova entrada do histórico
    const entrada = {
        id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
        nome: nomeBase,
        duracaoSec: duracaoSegundos,
        data: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
    };


    // Adiciona ao histórico local
    historico.push(entrada);
    localStorage.setItem("pomodoroHistorico", JSON.stringify(historico));

    // Atualiza a interface
    mostrarHistorico();
    mostrarMensagem(nomeBase);

    // --- Envia ao backend ---
    try {
        const token = localStorage.getItem("token");
        if (!token) {
            window.location.href = "login.html"; // se não estiver logado
            return;
        }

        const body = {
            nome: entrada.nome,
            duracaoSec: entrada.duracaoSec,
        };

        const res = await fetch("http://localhost:3000/api/pomo", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(body),
        });

        const data = await res.json();

        if (res.ok) {
            console.log("Pomodoro salvo no servidor, id:", data.id);
            entrada.serverId = data.id; // salva o id do servidor
            localStorage.setItem("pomodoroHistorico", JSON.stringify(historico));
        } else {
            console.warn("Erro ao salvar pomodoro no servidor:", data);
        }
    } catch (err) {
        console.error("Falha ao enviar pomodoro ao backend:", err);
    }
}



// Torna o histórico reordenável com Sortable.js
function ativarSortableHistorico() {
    const container = document.getElementById("historyList");
    if (!container) return;

    new Sortable(container, {
        animation: 150,
        handle: 'button', // permite arrastar pelo botão principal
        ghostClass: 'sortable-ghost',
        onEnd: function (evt) {
            // Atualiza a ordem no localStorage
            const novosGrupos = [...container.querySelectorAll('.dropdown-wrapper')]
                .map(el => el.querySelector('button').textContent.replace(/📘|\(\d+\)/g, '').trim());

            const historico = JSON.parse(localStorage.getItem("pomodoroHistorico")) || [];
            const agrupado = historico.reduce((acc, item) => {
                if (!acc[item.nome]) acc[item.nome] = [];
                acc[item.nome].push(item);
                return acc;
            }, {});

            const novoHistorico = novosGrupos.flatMap(nome => agrupado[nome] || []);
            localStorage.setItem("pomodoroHistorico", JSON.stringify(novoHistorico));
            pomodoroHistory = novoHistorico;
        }
    });
}


function getHistorico() {
    try {
        const raw = localStorage.getItem("pomodoroHistorico");
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        console.error("Erro ao parsear localStorage pomodoroHistorico:", e);
        return [];
    }
}

// Função de sincronização com o servidor
async function sincronizarHistorico() {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
        const res = await fetch("http://localhost:3000/api/pomo/meus", {
            headers: { "Authorization": "Bearer " + token }
        });

        if (!res.ok) {
            console.error("Erro ao buscar histórico do servidor:", res.status);
            return;
        }

        const dadosServidor = await res.json();

        localStorage.setItem("pomodoroHistorico", JSON.stringify(dadosServidor));
        pomodoroHistory = dadosServidor;
        mostrarHistorico();

    } catch (err) {
        console.error("Falha ao sincronizar histórico:", err);
    }
}



function mostrarHistorico() {
    // sempre recarrega do localStorage para evitar dados desatualizados
    const historico = getHistorico(); // sempre lê direto do localStorage atualizado


    const container = document.getElementById("historyList");
    if (!container) return;

    if (historico.length === 0) {
        container.innerHTML = "<p>Nenhum pomodoro salvo ainda.</p>";
        return;
    }

    // Agrupar por nome normalizado (trim + lower) para evitar duplicatas por caixa/espacos
    const agrupado = historico.reduce((acc, item) => {
        const nomeRaw = (item && item.nome) ? String(item.nome) : "Sem título";
        const key = nomeRaw.trim().toLowerCase();
        if (!acc[key]) acc[key] = { chave: key, nomeOriginal: nomeRaw.trim(), entradas: [] };
        acc[key].entradas.push(item);
        return acc;
    }, {});

    container.innerHTML = "";

    Object.values(agrupado).forEach(group => {
        const nome = group.nomeOriginal;
        const entradas = group.entradas;

        const wrapperGroup = document.createElement('div');
        wrapperGroup.classList.add('dropdown-wrapper');

        // Botão principal
        const button = document.createElement('button');
        button.classList.add('history-group-btn');

        let title = `📘 ${escapeHtml(nome)}`;
        if (entradas.length > 1) title += ` (${entradas.length})`;
        button.textContent = title;

        // Botão excluir grupo
        const deleteAllBtn = document.createElement('button');
        deleteAllBtn.classList.add('delete-all-btn');
        deleteAllBtn.textContent = '🗑️';

        deleteAllBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation(); // evita que o clique feche o slider

            if (!confirm(`Deseja excluir todas as entradas de "${nome}"?`)) return;

            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    alert("Usuário não autenticado");
                    return;
                }

                const response = await fetch(`http://localhost:3000/api/pomo/meus/nome/${encodeURIComponent(nome)}`, {
                    method: "DELETE",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                });


                const text = await response.text();
                let data;
                try { data = JSON.parse(text); } catch { data = { erro: text }; }

                if (!response.ok) {
                    alert(data.erro || "Erro ao excluir no servidor");
                    return;
                }

                // Atualiza localStorage
                const historicoAtual = getHistorico();
                const novoHistorico = historicoAtual.filter(h =>
                    String(h.nome || "").trim().toLowerCase() !== String(nome).trim().toLowerCase()
                );
                localStorage.setItem("pomodoroHistorico", JSON.stringify(novoHistorico));
                pomodoroHistory = novoHistorico;

                // Remove o grupo visualmente sem recarregar tudo
                wrapperGroup.remove();

                // Garante que o slider continue aberto
                const slider = document.querySelector('.slider');
                if (slider) {
                    slider.classList.add('ativo');
                    slider.style.display = 'block';
                }

                alert(`Todas as tarefas "${nome}" foram excluídas com sucesso!`);

            } catch (err) {
                console.error("Erro ao excluir pomodoros:", err);
                alert("Erro ao excluir pomodoros");
            }
        });




        const rightContainer = document.createElement('div');
        rightContainer.classList.add('right-container');
        rightContainer.appendChild(deleteAllBtn);
        button.appendChild(rightContainer);

        // Lista de entradas
        const list = document.createElement('div');
        list.classList.add('entry-list');
        list.style.display = 'none';

        entradas.forEach((item) => {
            const entryWrapper = document.createElement('div');
            entryWrapper.classList.add('entry-wrapper');

            const linha1 = document.createElement('div');
            linha1.classList.add('entry-date');
            linha1.textContent = escapeHtml(item?.data || "");

            const linha2 = document.createElement('div');
            linha2.classList.add('entry-line');

            const esquerda = document.createElement('div');
            esquerda.classList.add('entry-left');

            const img = document.createElement('img');
            img.src = '../assets/pomodoro/pomodoro.png';
            img.classList.add('entry-icon');

            const duracaoSpan = document.createElement('span');
            const duracaoSegundos = Number(item?.duracao ?? item?.duracaoSec ?? item?.duration ?? 0);
            const duracaoValida = Number.isFinite(duracaoSegundos) && duracaoSegundos > 0
                ? Math.max(0, Math.floor(duracaoSegundos))
                : 0;

            duracaoSpan.textContent = formatarTempo(duracaoValida);
            duracaoSpan.classList.add('entry-duration');

            esquerda.append(img, duracaoSpan);

            const deleteBtn = document.createElement('button');
            deleteBtn.classList.add('delete-entry-btn');
            deleteBtn.textContent = '🗑️';

            deleteBtn.addEventListener('click', async () => {
                if (!confirm(`Deseja excluir esta entrada de "${nome}"?`)) return;

                try {
                    const historicoAtual = getHistorico();

                    if (historicoAtual.length === 1) {
                        // Último item: limpa localStorage, lista visual e referência
                        localStorage.removeItem("pomodoroHistorico");
                        pomodoroHistory = [];
                        list.innerHTML = "";       // limpa a lista
                        entryWrapper.remove();      // remove o elemento da tela
                    } else {
                        // Mais de um item: remove apenas a selecionada
                        const token = localStorage.getItem("token");
                        if (token) {
                            const idParaDeletar = item.serverId || item.id;
                            await fetch(`http://localhost:3000/api/pomo/meu/${idParaDeletar}`, {
                                method: "DELETE",
                                headers: { "Authorization": `Bearer ${token}` }
                            });
                        }

                        const novoHistorico = historicoAtual.filter(h => h.id !== item.id);
                        localStorage.setItem("pomodoroHistorico", JSON.stringify(novoHistorico));
                        pomodoroHistory = novoHistorico;
                        entryWrapper.remove();
                    }

                    // Mantém slider aberto
                    const slider = document.querySelector('.slider');
                    if (slider) {
                        slider.classList.add('ativo');
                        slider.style.display = 'block';
                    }

                } catch (err) {
                    console.error("Erro ao excluir pomodoro:", err);
                    alert("Erro ao excluir pomodoro");
                }
            });



            linha2.append(esquerda, deleteBtn);
            entryWrapper.append(linha1, linha2);
            list.appendChild(entryWrapper);
        });


        button.addEventListener('click', () => {
            list.style.display = list.style.display === 'none' ? 'flex' : 'none';
        });

        wrapperGroup.append(button, list);
        container.appendChild(wrapperGroup);
    });


    // Se você usa sortable, chame aqui
    if (typeof ativarSortableHistorico === "function") {
        try { ativarSortableHistorico(); } catch (e) { console.warn(e); }
    }
}

function mostrarMensagem(nome) {
    const msg = document.createElement("div");
    msg.innerHTML = `🎉 Pomodoro <strong>${escapeHtml(nome)}</strong> concluído!`;
    Object.assign(msg.style, {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        background: "rgba(0,0,0,0.88)",
        color: "white",
        padding: "14px 22px",
        borderRadius: "12px",
        fontSize: "1.05rem",
        zIndex: 2000,
        boxShadow: "0 6px 18px rgba(0,0,0,0.4)",
        opacity: "1",
        transition: "opacity .6s ease"
    });
    document.body.appendChild(msg);
    setTimeout(() => { msg.style.opacity = "0"; setTimeout(() => msg.remove(), 600); }, 2200);
}

function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

/* ============================
Histórico slider (abrir/fechar)
============================ */
const openHistoryBtn = document.getElementById("openHistoryBtn");
const historySlider = document.getElementById("historySlider");

// Estado do slider
let historyOpen = false;

function toggleHistory() {
    historyOpen = !historyOpen;
    historySlider.classList.toggle("active", historyOpen);
    if (historyOpen) {
        mostrarHistorico();
    }
}

// Clique no ícone abre/fecha
openHistoryBtn.addEventListener("click", toggleHistory);

// Clique fora fecha
document.addEventListener("click", (e) => {
    if (
        historyOpen &&
        !historySlider.contains(e.target) &&
        e.target !== openHistoryBtn
    ) {
        historySlider.classList.remove("active");
        historyOpen = false;
    }
});


/* ============================
   Mudança de modo do botão central (pausa/pomodoro)
   ============================ */
function changeMode() {
    clickCount++;
    if (clickCount === 1) statusTextPomo.textContent = 'pausa curta';
    else if (clickCount === 2) statusTextPomo.textContent = 'pausa longa';
    else { statusTextPomo.textContent = 'pomodoro'; clickCount = 0; }
    atualizarAvisoTempo();
    segundos = 0;
    tempoEl.textContent = formatarTempo(segundos);
    clearInterval(timerInterval);
    playCheckbox.checked = false;
}

/* ============================
   YouTube player & busca (mantido)
   ============================ */
let player, playlist = [], currentIndex = 0, isPlaying = false;
// carrega API
const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
document.body.appendChild(tag);

window.onYouTubeIframeAPIReady = function () {
    player = new YT.Player('youtubePlayer', {
        height: '0',
        width: '0',
        playerVars: { autoplay: 0, controls: 0 },
        events: {
            'onStateChange': onPlayerStateChange,
            'onError': onPlayerError,
            'onReady': () => {
                document.getElementById('playPauseBtn').disabled = false;
                document.getElementById('nextBtn').disabled = false;
            }
        }
    });
};

// Tocar vídeo
function playVideo(index) {
    if (!player || !playlist[index]) return;
    currentIndex = index;
    const videoId = playlist[index].videoId;

    if (playlist[index].blocked) {
        alert("🚫 Este vídeo não pode ser reproduzido.");
        nextVideo();
        return;
    }

    if (typeof player.loadVideoById === 'function') {
        player.loadVideoById(videoId);
        isPlaying = true;
        updatePlayPauseBtn();
    }
}

function playPause() {
    if (!player) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
    isPlaying = !isPlaying;
    updatePlayPauseBtn();
}

// Próximo vídeo na fila
function nextVideo() {
    if (!playlist.length) return;
    currentIndex = (currentIndex + 1) % playlist.length;
    playVideo(currentIndex);
}

function prevVideo() {
    if (!playlist.length) return;
    currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    playVideo(currentIndex);
}


function updatePlayPauseBtn() {
    document.getElementById('playPauseBtn').textContent = isPlaying ? "⏸️" : "▶️";
}

// Detecta fim de vídeo
function onPlayerStateChange(e) {
    if (e.data === YT.PlayerState.ENDED) nextVideo();
    if (e.data === YT.PlayerState.PLAYING) startProgress();
    if (e.data === YT.PlayerState.PAUSED) stopProgress();
}

// 🔹 detecta erro de reprodução
function onPlayerError() {
    playlist[currentIndex].blocked = true;
    renderPlaylist();
    nextVideo();
}

function addToQueue(video) {
    playlist.push(video);
    renderPlaylist();

    if (playlist.length === 1) {
        playVideo(0); // toca automaticamente se for o primeiro da fila
    }
}

// renderiza lista
function renderPlaylist() {
    const container = document.getElementById('playlistContainer');
    container.innerHTML = '';

    playlist.forEach((item, i) => {
        const div = document.createElement('div');
        div.className = 'musica-item';
        if (item.blocked) div.classList.add('blocked');

        const title = document.createElement('span');
        title.textContent = item.title;
        if (!item.blocked) {
            title.style.cursor = 'pointer';
            title.addEventListener('click', () => playVideo(i));
        }

        const removeBtn = document.createElement('button');
        removeBtn.className = 'musica-remove';
        removeBtn.textContent = '✖';
        removeBtn.addEventListener('click', () => {
            playlist.splice(i, 1);
            if (i === currentIndex) nextVideo();
            renderPlaylist();
        });

        div.appendChild(title);
        div.appendChild(removeBtn);
        container.appendChild(div);
    });
}

// ------------------ PROGRESSO ------------------
function startProgress() {
    stopProgress();
    progressTimer = setInterval(updateProgress, 500);
}

function stopProgress() {
    if (progressTimer) clearInterval(progressTimer);
}

function updateProgress() {
    const duration = player.getDuration();
    const current = player.getCurrentTime();
    const percent = (current / duration) * 100;

    const progressBar = document.getElementById('progressBar');
    const currentTimeEl = document.getElementById('currentTime');
    const durationEl = document.getElementById('duration');

    progressBar.value = percent || 0;
    currentTimeEl.textContent = formatTime(current);
    durationEl.textContent = formatTime(duration);
}

function formatTime(s) {
    if (!s) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
}

// Arrastar o slider
document.getElementById('progressBar').addEventListener('input', (e) => {
    const duration = player.getDuration();
    const seekTo = (e.target.value / 100) * duration;
    player.seekTo(seekTo, true);
});

document.getElementById('playPauseBtn').addEventListener('click', playPause);
document.getElementById('nextBtn').addEventListener('click', nextVideo);
document.getElementById('prevBtn').addEventListener('click', prevVideo);

// busca
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const searchResults = document.getElementById('searchResults');

searchBtn.addEventListener('click', async () => {
    const query = searchInput.value.trim();
    if (!query) return;
    searchResults.innerHTML = 'Carregando...';

    try {
        const res = await fetch(`https://youtube.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=5&q=${encodeURIComponent(query)}&key=AIzaSyBlsSanS9Xd7CGxiE1K2Q81vmfumnZJNvQ`);
        const data = await res.json();
        searchResults.innerHTML = '';

        const videoIds = (data.items || []).map(item => item.id.videoId).join(',');
        const statusRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=status&id=${videoIds}&key=AIzaSyBlsSanS9Xd7CGxiE1K2Q81vmfumnZJNvQ`);
        const statusData = await statusRes.json();

        const embeddableMap = {};
        (statusData.items || []).forEach(item => {
            embeddableMap[item.id] = item.status?.embeddable ?? true;
        });

        (data.items || []).forEach(item => {
            const videoId = item.id.videoId;
            const embeddable = embeddableMap[videoId];

            const div = document.createElement('div');
            div.classList.add('subtarefa');
            div.textContent = item.snippet.title;
            div.style.cursor = embeddable ? 'pointer' : 'not-allowed';
            if (!embeddable) div.title = "🚫 Este vídeo não pode ser reproduzido (copyright ou bloqueio).";

            if (embeddable) {
                div.addEventListener('click', () => addToQueue({ videoId, title: item.snippet.title }));
            }

            searchResults.appendChild(div);
        });

    } catch (err) {
        searchResults.innerHTML = 'Erro na busca';
        console.error(err);
    }
});


/* ============================
   Eventos
   ============================ */
playCheckbox.addEventListener("change", () => {
    if (playCheckbox.checked) iniciarPomodoro();
    else pausarPomodoro();
});
stopBtn.addEventListener("click", pararPomodoro);
returnButton.addEventListener('click', changeMode);
proceedButton.addEventListener('click', changeMode);
document.getElementById('playPauseBtn').addEventListener('click', playPause);
document.getElementById('nextBtn').addEventListener('click', nextVideo);
document.getElementById('musicToggleBtn').addEventListener('click', () => document.getElementById('musicSidebar').classList.toggle('active'));

/* ============================
   Inicialização
   ============================ */
document.querySelectorAll('.resizable-slider').forEach(slider => {
    const handle = document.createElement('div');
    handle.style.width = '6px';
    handle.style.cursor = 'ew-resize';
    handle.style.position = 'absolute';
    handle.style.top = '0';
    handle.style.right = '0';
    handle.style.height = '100%';
    handle.style.zIndex = '2000';
    slider.style.position = 'fixed'; // garante posicionamento correto
    slider.appendChild(handle);

    // 🔹 Defina aqui seus limites
    const MIN_WIDTH = 250; // largura mínima em pixels
    const MAX_WIDTH = 700; // largura máxima opcional

    handle.addEventListener('mousedown', e => {
        e.preventDefault();
        document.body.style.userSelect = 'none';
        const startX = e.clientX;
        const startWidth = slider.offsetWidth;

        function onMouseMove(e) {
            let newWidth = startWidth + (e.clientX - startX);

            // 🔒 Aplicar limites
            if (newWidth < MIN_WIDTH) newWidth = MIN_WIDTH;
            if (newWidth > MAX_WIDTH) newWidth = MAX_WIDTH;

            slider.style.width = newWidth + 'px';
        }

        function onMouseUp() {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.userSelect = '';
        }

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });
});

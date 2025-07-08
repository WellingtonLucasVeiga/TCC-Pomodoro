function debounce(func, delay) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}

function inicializarListenerSalvar(tarefaElemento) {
    const tituloInput = tarefaElemento.querySelector('.taskTitle');
    const descricaoTextarea = tarefaElemento.querySelector('.taskDesc textarea');

    let timeout;

    const debounceSalvar = () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            const id = tarefaElemento.dataset.id || null;
            const titulo = tituloInput.value;
            const descricao = descricaoTextarea.value;
            const imagens = []; // Aqui você pode pegar as imagens reais depois

            salvarTarefa(id, { titulo, descricao, imagens });
        }, 1000);
    };

    tituloInput.addEventListener('input', debounceSalvar);
    descricaoTextarea.addEventListener('input', debounceSalvar);
}

function salvarTarefa(idTarefa, dados) {
    fetch('http://localhost:3000/api/salvar-tarefa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: idTarefa, ...dados }),
    })
        .then(res => res.json())
        .then(data => {
            if (!idTarefa && data.id) {
                const tarefa = document.querySelector(`.tarefa[data-id=""]`);
                if (tarefa) tarefa.dataset.id = data.id;
            }
            console.log('Tarefa salva:', data);
        })
        .catch(console.error);
}

document.querySelectorAll('.tarefa').forEach(tarefa => {
    let idTarefa = tarefa.dataset.id || '';

    const salvarComDelay = debounce(() => {
        const titulo = tarefa.querySelector('input[name="tituloTarefa"]').value;
        const descricao = tarefa.querySelector('.taskDesc textarea').value;

        salvarTarefa(idTarefa, { titulo, descricao });

    }, 1000);

    tarefa.querySelector('input[name="tituloTarefa"]').addEventListener('input', salvarComDelay);
    tarefa.querySelector('.taskDesc textarea').addEventListener('input', salvarComDelay);
});

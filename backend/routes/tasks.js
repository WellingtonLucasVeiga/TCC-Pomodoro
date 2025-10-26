// routes/tasks.js
import express from "express";
import { db } from "../db.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

function safeJsonParse(str) {
    try {
        if (!str) return [];
        return JSON.parse(str);
    } catch {
        return [];
    }
}


// Lista tarefas do usuário autenticado
router.get("/", authMiddleware, async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM tasks WHERE user_id = ?", [req.userId]);

        // transforma os campos JSON em arrays novamente
        const tasks = rows.map(t => ({
            ...t,
            imagens: safeJsonParse(t.imagens),
            subtarefas: safeJsonParse(t.subtarefas)
        }));


        res.json(tasks);
    } catch (err) {
        console.error("Erro ao buscar tarefas:", err);
        res.status(500).json({ message: "Erro interno ao buscar tarefas" });
    }

});


// Cria nova tarefa vazia
router.post("/", authMiddleware, async (req, res) => {
    console.log("Token recebido:", req.headers.authorization);
    try {
        const { titulo = "", descricao = "", imagens = [], subtarefas = [] } = req.body;

        const [result] = await db.query(
            "INSERT INTO tasks (user_id, titulo, descricao, imagens, subtarefas) VALUES (?, ?, ?, ?, ?)",
            [req.userId, titulo, descricao, JSON.stringify(imagens), JSON.stringify(subtarefas)]
        );

        res.json({ id: result.insertId });
    } catch (err) {
        console.error("Erro ao criar tarefa:", err);
        res.status(500).json({ message: "Erro interno ao criar tarefa" });
    }
});

// Concluir tarefa
router.post("/concluir", authMiddleware, async (req, res) => {
    const { id } = req.body;
    if (!id) return res.status(400).json({ erro: "ID da tarefa não fornecido" });

    try {
        await db.query("UPDATE tasks SET concluida = 1 WHERE id = ? AND user_id = ?", [id, req.userId]);
        res.json({ status: "concluida" });
    } catch (err) {
        console.error("Erro ao concluir tarefa:", err);
        res.status(500).json({ erro: "Erro interno ao concluir tarefa" });
    }
});

// Desfazer conclusão
router.post("/desfazer", authMiddleware, async (req, res) => {
    const { id } = req.body;
    if (!id) return res.status(400).json({ erro: "ID da tarefa não fornecido" });

    try {
        await db.query("UPDATE tasks SET concluida = 0 WHERE id = ? AND user_id = ?", [id, req.userId]);
        res.json({ status: "pendente" });
    } catch (err) {
        console.error("Erro ao desfazer conclusão:", err);
        res.status(500).json({ erro: "Erro interno ao desfazer conclusão" });
    }
});


export default router;

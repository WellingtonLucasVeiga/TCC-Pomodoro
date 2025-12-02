// routes/tasks.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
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

// Configuração do multer (define onde salvar e o nome do arquivo)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/"); // pasta onde vai salvar as imagens
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname)); // ex: 17284392.png
    }
});

const uploadDir = path.resolve("uploads");

// Lista tarefas do usuário autenticado
router.get("/", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id; // ← usa o mesmo nome definido no middleware
        console.log("🔹 Buscando tarefas do usuário:", userId);

        const [rows] = await db.query("SELECT * FROM tasks WHERE user_id = ? AND (concluida = 0 OR concluida IS NULL)", [userId]);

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


const upload = multer({ storage });

// === Rota para criar tarefa com upload de imagens ===
router.post("/", authMiddleware, upload.array("imagens", 5), async (req, res) => {
    console.log("Token recebido:", req.headers.authorization);

    try {
        const userId = req.user.id;
        if (!userId) {
            console.error("❌ Nenhum userId encontrado no token.");
            return res.status(401).json({ message: "Usuário não autenticado." });
        }

        // ✅ Extrai dados do corpo da requisição
        const { titulo = "", descricao = "", subtarefas = "[]" } = req.body;

        // ✅ Mapeia os caminhos das imagens salvas
        const imagens = req.files?.map(file => `/uploads/${file.filename}`) || [];

        // ✅ Insere no banco
        const [result] = await db.query(
            "INSERT INTO tasks (user_id, titulo, descricao, imagens, subtarefas) VALUES (?, ?, ?, ?, ?)",
            [userId, titulo, descricao, JSON.stringify(imagens), subtarefas]
        );

        res.json({
            id: result.insertId,
            status: "criado",
            imagens,
        });

    } catch (err) {
        console.error("Erro ao criar tarefa:", err);
        res.status(500).json({ message: "Erro interno ao criar tarefa", error: err.message });
    }
});



// Concluir tarefa
router.post("/concluir", authMiddleware, async (req, res) => {
    const { id } = req.body;
    const userId = req.user.id;
    if (!id) return res.status(400).json({ erro: "ID da tarefa não fornecido" });

    try {
        await db.query("UPDATE tasks SET concluida = 1 WHERE id = ? AND user_id = ?", [id, userId]);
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

// Atualiza tarefa existente
router.put("/:id", authMiddleware, upload.array("imagens"), async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;
    const { titulo, descricao, subtarefas } = req.body;

    console.log("🧠 Atualizando tarefa do usuário:", userId);

    try {
        const campos = [];
        const valores = [];

        if (titulo !== undefined) {
            campos.push("titulo = ?");
            valores.push(titulo);
        }

        if (descricao !== undefined) {
            campos.push("descricao = ?");
            valores.push(descricao);
        }

        if (subtarefas !== undefined) {
            campos.push("subtarefas = ?");
            valores.push(JSON.stringify(subtarefas));
        }

        // 🔹 Adiciona novas imagens se vierem no upload
        let novasImagens = [];
        if (req.files && req.files.length > 0) {
            novasImagens = req.files.map(f => `/uploads/${f.filename}`);
            campos.push("imagens = ?");
            valores.push(JSON.stringify(novasImagens));
        }

        if (campos.length === 0) {
            return res.status(400).json({ erro: "Nenhum campo para atualizar" });
        }

        valores.push(id, userId);

        const [result] = await db.query(
            `UPDATE tasks SET ${campos.join(", ")} WHERE id = ? AND user_id = ?`,
            valores
        );

        res.json({
            sucesso: true,
            alteradas: result.affectedRows,
            novasImagens
        });
    } catch (err) {
        console.error("Erro ao atualizar tarefa:", err);
        res.status(500).json({ erro: "Erro interno ao atualizar tarefa" });
    }
});




export default router;

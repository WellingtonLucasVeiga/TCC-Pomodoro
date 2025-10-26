// routes/pomo.js
import express from "express";
import { db } from "../db.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// Salvar novo pomodoro (autenticado)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { nome = "Sem título", duracaoSec } = req.body;
    if (typeof duracaoSec !== "number" || duracaoSec < 0) {
      return res.status(400).json({ erro: "Duração inválida" });
    }

    const user_id = req.userId;
    const data_criada = new Date();

    const [result] = await db.query(
      "INSERT INTO pomodoros (user_id, nome, duracaoSec, data_criada) VALUES (?, ?, ?, ?)",
      [user_id, nome, duracaoSec, data_criada]
    );

    res.json({ status: "criado", id: result.insertId, data_criada });
  } catch (err) {
    console.error("Erro ao salvar pomodoro:", err);
    res.status(500).json({ erro: "Erro ao salvar pomodoro" });
  }
});

// Listar pomodoros do usuário logado
router.get("/meus", authMiddleware, async (req, res) => {
  try {
    const user_id = req.userId;
    const [rows] = await db.query(
      "SELECT * FROM pomodoros WHERE user_id = ? ORDER BY data_criada DESC",
      [user_id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Erro ao buscar pomodoros:", err);
    res.status(500).json({ erro: "Erro ao buscar pomodoros" });
  }
});

// Excluir pomodoro individual pelo ID
router.delete("/meu/:id", authMiddleware, async (req, res) => {
  try {
    const user_id = req.userId;
    const { id } = req.params;

    const [result] = await db.query(
      "DELETE FROM pomodoros WHERE user_id = ? AND id = ?",
      [user_id, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Nenhum pomodoro encontrado com esse ID" });
    }

    res.json({ status: "excluído", id });
  } catch (err) {
    console.error("Erro ao excluir pomodoro:", err);
    res.status(500).json({ erro: "Erro ao excluir pomodoro" });
  }
});

// Excluir todos os pomodoros de um mesmo nome
router.delete("/meus/nome/:nome", authMiddleware, async (req, res) => {
  try {
    const user_id = req.userId;
    let { nome } = req.params;

    if (!nome) return res.status(400).json({ erro: "Nome é obrigatório" });

    // Normaliza o nome para evitar diferenças de caixa/espaços
    nome = nome.trim().toLowerCase();

    const [result] = await db.query(
      "DELETE FROM pomodoros WHERE user_id = ? AND LOWER(TRIM(nome)) = ?",
      [user_id, nome]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Nenhum pomodoro encontrado com esse nome" });
    }

    res.json({ status: "excluídos", nome, quantidade: result.affectedRows });
  } catch (err) {
    console.error("Erro ao excluir pomodoros por nome:", err);
    res.status(500).json({ erro: "Erro ao excluir pomodoros por nome" });
  }
});




export default router;

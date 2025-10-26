// routes/auth.js
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "../db.js";

const router = express.Router();

// Registro de usuário
router.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ message: "Usuário e senha são obrigatórios" });

    // Verifica se já existe
    const [existente] = await db.query("SELECT id FROM users WHERE username = ?", [username]);
    if (existente.length > 0)
      return res.status(400).json({ message: "Usuário já existe" });

    // Criptografa a senha
    const hash = await bcrypt.hash(password, 10);
    await db.query("INSERT INTO users (username, password) VALUES (?, ?)", [username, hash]);

    res.json({ message: "Usuário registrado com sucesso" });
  } catch (err) {
    console.error("Erro no registro:", err);
    res.status(500).json({ message: "Erro interno no registro", error: err.message });

  }
});

// Login de usuário
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await db.query("SELECT * FROM users WHERE username = ?", [username]);
    const user = rows[0];
    if (!user) return res.status(401).json({ message: "Usuário não encontrado" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: "Senha incorreta" });

    const token = jwt.sign({ id: user.id }, "chave_secreta", { expiresIn: "7d" });

    res.json({ token });
  } catch (err) {
    console.error("Erro no login:", err);
    res.status(500).json({ message: "Erro interno no registro", error: err.message });
  }
});

export default router;

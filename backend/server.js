import express from "express";
import cors from "cors";
import { db } from "./db.js";
import authRoutes from "./routes/auth.js";
import taskRoutes from "./routes/tasks.js";
import pomoRoutes from "./routes/pomo.js";


import path from "path";
import { fileURLToPath } from "url";

// Resolve o diretório atual do arquivo
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/tasks", taskRoutes);
app.use("/api/pomo", pomoRoutes);

app.use(express.static(path.join(__dirname, '../telas')));

app.use(express.static(path.join(__dirname, '../telas'))); // HTML principal
app.use('/assets', express.static(path.join(__dirname, '../assets'))); // Imagens e ícones
app.use('/js', express.static(path.join(__dirname, '../js'))); // Scripts JS
app.use("/uploads", express.static("uploads")); // permite acessar imagens pelo navegador

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../telas/index.html'));
});
app.listen(3000, () => console.log("Servidor rodando em http://localhost:3000"));

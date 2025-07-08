const express = require('express');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../telas')));
app.use('/assets', express.static(path.join(__dirname, '../assets'))); // Servidor usa pasta de assets

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'pomodoro',
};

// Conecta e cria tabela se não existir
async function initializeDB() {
    const conn = await mysql.createConnection(dbConfig);
    await conn.query(`
    CREATE TABLE IF NOT EXISTS tarefas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      titulo VARCHAR(255),
      descricao TEXT,
      imagens TEXT,
      dataAtualizado TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
    await conn.end();
}

initializeDB().catch(console.error);

app.get('/', (req, res) => {
    res.send('Servidor rodando!');
});

// Rota para salvar ou atualizar tarefa
app.post('/api/salvar-tarefa', async (req, res) => {
    const { id, titulo, descricao, imagens } = req.body;

    try {
        const conn = await mysql.createConnection(dbConfig);

        if (id) {
            // Atualizar tarefa existente
            await conn.query(
                'UPDATE tarefas SET titulo = ?, descricao = ?, imagens = ? WHERE id = ?',
                [titulo, descricao, imagens ? JSON.stringify(imagens) : null, id]
            );
            res.json({ status: 'atualizado' });
        } else {
            // Criar nova tarefa
            const [result] = await conn.query(
                'INSERT INTO tarefas (titulo, descricao, imagens) VALUES (?, ?, ?)',
                [titulo, descricao, imagens ? JSON.stringify(imagens) : null]
            );
            res.json({ status: 'criado', id: result.insertId });
        }

        await conn.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: 'Erro ao salvar tarefa' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));

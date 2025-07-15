const mysql = require('mysql2');
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public')); // para servir seu index.html

// Configuração do MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'pomodoro'
});

// Conectar ao MySQL
db.connect(err => {
  if (err) throw err;
  console.log('Conectado ao MySQL!');
});

// Rota para salvar a tarefa
app.post('/salvar-tempo', (req, res) => {
  const { titulo, tempo } = req.body;

  if (!titulo || tempo == null) {
    return res.status(400).json({ erro: 'Título ou tempo ausente' });
  }

  const sql = 'INSERT INTO tarefas (titulo, tempo) VALUES (?, ?)';
  db.query(sql, [titulo, tempo], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ erro: 'Erro ao salvar no banco' });
    }
    res.json({ sucesso: true });
  });
});

// Iniciar servidor
app.listen(3000, () => {
  console.log('Servidor rodando na porta 3000');
});

// middleware/auth.js
import jwt from "jsonwebtoken";

export function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ erro: "Token não fornecido" });

    const token = authHeader.split(" ")[1]; // "Bearer <token>"
    if (!token) return res.status(401).json({ erro: "Token inválido" });

    try {
        const payload = jwt.verify(token, "chave_secreta");
        req.userId = payload.id; // adiciona userId à requisição
        next();
    } catch (err) {
        return res.status(401).json({ erro: "Token inválido ou expirado" });
    }
}

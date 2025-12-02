// middleware/auth.js
import jwt from "jsonwebtoken";
    
export function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        console.log("❌ Nenhum token encontrado");
        return res.status(401).json({ erro: "Token não fornecido" });
    }

    const [bearer, token] = authHeader.split(" ");
    if (bearer !== "Bearer" || !token) {
        console.log("❌ Cabeçalho Authorization inválido:", authHeader);
        return res.status(401).json({ erro: "Token malformado" });
    }

    try {
        const payload = jwt.verify(token, "chave_secreta");
        req.user = { id: payload.id }; // <-- Certifique-se que seja "id" aqui
        console.log("✅ Usuário autenticado:", req.user);
        next();
    } catch (err) {
        console.log("❌ Erro ao verificar token:", err.message);
        return res.status(401).json({ erro: "Token inválido ou expirado" });
    }
}

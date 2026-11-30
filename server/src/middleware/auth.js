const { readBearer, findSession } = require('../security/tokens');

/**
 * Middleware das rotas protegidas: exige "Authorization: Bearer <token>"
 * válido e dentro da validade. Coloca o usuário em `req.user` e o token em
 * `req.token` (usado no logout).
 *
 * A mensagem é a mesma para token ausente, inválido ou vencido: quem tenta
 * adivinhar tokens não descobre qual foi o caso.
 */
function requireAuth(store) {
  return (req, res, next) => {
    const token = readBearer(req.headers.authorization);
    const userId = findSession(store.data.sessions, token);
    const user = userId && store.data.users.find((u) => u.id === userId);
    if (!user) return res.status(401).json({ error: 'Sua sessão expirou. Entre de novo.' });
    req.user = user;
    req.token = token;
    next();
  };
}

module.exports = { requireAuth };

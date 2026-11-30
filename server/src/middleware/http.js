/**
 * Middlewares gerais de HTTP (Etapa 8).
 */

/** Cabeçalhos de segurança básicos em toda resposta. */
function securityHeaders(req, res, next) {
  res.set({
    // O navegador não tenta "adivinhar" o tipo do conteúdo.
    'X-Content-Type-Options': 'nosniff',
    // Nenhuma página pode colocar a API dentro de um iframe.
    'X-Frame-Options': 'DENY',
    // Respostas com dados de conta não ficam guardadas em cache.
    'Cache-Control': 'no-store',
  });
  next();
}

/**
 * CORS: permite chamadas do app rodando no navegador (npm run web).
 * A origem liberada vem do .env (CORS_ORIGIN).
 */
function cors(origin) {
  return (req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  };
}

/** Uma linha por requisição no terminal. Nunca mostra corpo nem cabeçalhos (senha e token). */
function requestLog(logger) {
  return (req, res, next) => {
    logger.info(`${new Date().toLocaleTimeString()}  ${req.method} ${req.path}`);
    next();
  };
}

/** Rota que não existe. */
function notFound(req, res) {
  res.status(404).json({ error: 'Rota não encontrada.' });
}

/**
 * Erros não tratados. O detalhe vai só para o terminal; o app recebe uma
 * mensagem genérica (não expõe caminhos de arquivo nem pilha de chamadas).
 */
function errorHandler(logger) {
  // O Express só reconhece o tratador de erro com 4 parâmetros (mesmo sem usar `next`).
  return (err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Requisição inválida.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Requisição grande demais.' });
    logger.error(err);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  };
}

module.exports = { securityHeaders, cors, requestLog, notFound, errorHandler };

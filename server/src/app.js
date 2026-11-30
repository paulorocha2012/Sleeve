const express = require('express');
const { createLoginLimiter } = require('./security/loginLimiter');
const { securityHeaders, cors, requestLog, notFound, errorHandler } = require('./middleware/http');
const { authRoutes } = require('./routes/auth');
const { reviewRoutes } = require('./routes/reviews');

/**
 * Monta o app Express SEM ligar o servidor (Etapa 8).
 *
 * Separar "montar" (aqui) de "ligar" (index.js) permite que os testes criem
 * o app com um banco só na memória e façam requisições com o supertest, sem
 * abrir porta nenhuma nem mexer no data.json de verdade.
 *
 * Cada parte tem um arquivo:
 *   config.js            variáveis de ambiente (.env)
 *   store.js / seed.js   "banco" JSON e dados de exemplo
 *   validation.js        regras dos dados que chegam do app
 *   security/            senha (scrypt), tokens (hash + validade), limite de login
 *   middleware/          token obrigatório, cabeçalhos, CORS, erros
 *   routes/              /auth e /reviews
 */
function createApp({ store, config, logger = console }) {
  const app = express();
  const limiter = createLoginLimiter(config.login);

  app.disable('x-powered-by'); // não anuncia que é Express
  app.use(securityHeaders);
  app.use(cors(config.corsOrigin));
  app.use(express.json({ limit: '10kb' }));
  app.use(requestLog(logger));

  app.get('/health', (req, res) => res.json({ ok: true }));
  app.use('/auth', authRoutes({ store, config, limiter }));
  app.use('/reviews', reviewRoutes({ store }));

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };

const path = require('path');

/**
 * Configuração do servidor (Etapa 8).
 *
 * Nada sensível fica escrito no código: tudo vem de variáveis de ambiente,
 * lidas do arquivo `server/.env` (que NÃO vai para o Git — ver
 * `server/.env.example`, que é só o modelo, sem valores reais).
 *
 * `loadConfig(env)` recebe as variáveis como parâmetro para os testes
 * conseguirem montar configurações diferentes sem mexer no processo.
 */

function toInt(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} precisa ser um número inteiro positivo (veio "${value}").`);
  return n;
}

function loadConfig(env = process.env) {
  const tlsCert = env.TLS_CERT_FILE || null;
  const tlsKey = env.TLS_KEY_FILE || null;
  if (Boolean(tlsCert) !== Boolean(tlsKey)) {
    throw new Error('Para ligar o HTTPS defina TLS_CERT_FILE e TLS_KEY_FILE juntos.');
  }

  return {
    port: toInt(env.PORT, 3333, 'PORT'),
    /** Onde fica o "banco" JSON. Fora do Git (.gitignore). */
    dataFile: env.DATA_FILE ? path.resolve(env.DATA_FILE) : path.join(__dirname, '..', 'data.json'),
    /** Validade do token de sessão, em dias. */
    tokenTtlDays: toInt(env.TOKEN_TTL_DAYS, 30, 'TOKEN_TTL_DAYS'),
    /** Senha das contas de demonstração. Sem ela, as contas existem mas ninguém consegue entrar nelas. */
    demoPassword: env.DEMO_PASSWORD || null,
    /** Origem liberada no CORS (só importa para o app rodando no navegador). */
    corsOrigin: env.CORS_ORIGIN || '*',
    login: {
      maxAttempts: toInt(env.LOGIN_MAX_ATTEMPTS, 5, 'LOGIN_MAX_ATTEMPTS'),
      blockMinutes: toInt(env.LOGIN_BLOCK_MINUTES, 15, 'LOGIN_BLOCK_MINUTES'),
    },
    /** Certificado e chave para servir em HTTPS (opcional). */
    tls: tlsCert ? { certFile: path.resolve(tlsCert), keyFile: path.resolve(tlsKey) } : null,
  };
}

module.exports = { loadConfig };

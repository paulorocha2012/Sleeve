const fs = require('fs');
const crypto = require('crypto');
const { hashPassword } = require('./security/password');
const { pruneSessions } = require('./security/tokens');
const { seedData } = require('./seed');

/**
 * "Banco de dados" do Sleeve: um arquivo JSON (por padrão server/data.json,
 * fora do Git).
 *
 * Ao iniciar, lê o arquivo inteiro para a memória (`data`). Toda alteração
 * muda `data` e chama `save()`, que reescreve o arquivo. Se o arquivo não
 * existe (primeira vez), começa com os dados de exemplo (`seed.js`).
 *
 * Com `file: null` tudo fica só na memória — é assim que os testes usam.
 */
function createStore({ file, demoPassword }) {
  const exists = Boolean(file) && fs.existsSync(file);
  // Sem DEMO_PASSWORD, as contas de exemplo ganham uma senha aleatória que
  // ninguém conhece: o feed tem conteúdo, mas não dá para entrar nelas.
  const data = exists
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : seedData(hashPassword(demoPassword || crypto.randomBytes(24).toString('hex')));

  data.sessions = data.sessions || {};
  const pruned = pruneSessions(data.sessions);

  function save() {
    if (!file) return;
    // Grava num arquivo temporário e renomeia: se o processo cair no meio,
    // o data.json antigo continua inteiro.
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
  }

  if (!exists || pruned > 0) save();

  return { data, save, seeded: !exists };
}

module.exports = { createStore };

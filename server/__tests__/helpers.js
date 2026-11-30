const { loadConfig } = require('../src/config');
const { createStore } = require('../src/store');
const { createApp } = require('../src/app');

/** Senha das contas de exemplo nos testes (não é a do .env de ninguém). */
const DEMO_PASSWORD = 'senha-de-teste';

const silentLogger = { info: () => {}, error: () => {} };

/** App novo, com banco só na memória — cada teste começa do zero. */
function buildApp(env = {}) {
  const config = loadConfig({ DEMO_PASSWORD, ...env });
  const store = createStore({ file: null, demoPassword: config.demoPassword });
  const app = createApp({ store, config, logger: silentLogger });
  return { app, store, config };
}

const ALBUM = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  title: 'Disco de Teste',
  artist: 'Banda Exemplo',
  year: 2020,
  type: 'Álbum',
};

module.exports = { buildApp, DEMO_PASSWORD, ALBUM, silentLogger };

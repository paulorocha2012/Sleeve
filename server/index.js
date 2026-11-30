require('dotenv').config({ path: require('path').join(__dirname, '.env'), quiet: true });

const fs = require('fs');
const http = require('http');
const https = require('https');
const { loadConfig } = require('./src/config');
const { createStore } = require('./src/store');
const { createApp } = require('./src/app');

/**
 * Ponto de entrada do backend: lê o .env, abre o "banco" e liga o servidor.
 * Toda a lógica fica em src/ (ver src/app.js).
 *
 * HTTPS (Etapa 8): com TLS_CERT_FILE e TLS_KEY_FILE no .env o servidor sobe
 * em https; sem eles, em http — aceitável só em desenvolvimento, na rede
 * local. O app em produção recusa endereços http (src/services/apiUrl.ts).
 */
const config = loadConfig();
const store = createStore({ file: config.dataFile, demoPassword: config.demoPassword });
const app = createApp({ store, config });

const server = config.tls
  ? https.createServer({ cert: fs.readFileSync(config.tls.certFile), key: fs.readFileSync(config.tls.keyFile) }, app)
  : http.createServer(app);

server.listen(config.port, () => {
  const scheme = config.tls ? 'https' : 'http';
  console.log(`Servidor do Sleeve rodando em ${scheme}://localhost:${config.port}`);
  if (!config.tls) console.log('Aviso: sem certificado, rodando em http (só para desenvolvimento).');
  if (store.seeded && !config.demoPassword) {
    console.log('Aviso: DEMO_PASSWORD não definida no server/.env — as contas de demonstração foram criadas sem senha conhecida.');
  }
});

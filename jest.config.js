/**
 * Testes automatizados do Sleeve (Etapa 8). Dois "projetos" no mesmo Jest:
 *
 * - app:    React Native + Expo (preset jest-expo) — testes em src/**\/__tests__
 *           com a Testing Library (renderiza componentes/telas e simula toques).
 * - server: Node.js puro — testes em server/__tests__ com supertest
 *           (faz requisições HTTP no app Express sem abrir porta).
 *
 * A cobertura é medida sobre o projeto inteiro (telas incluídas) e o Jest
 * falha se ficar abaixo de 70%. Rodar: npm test  |  npm run test:coverage
 */
module.exports = {
  // Testes de telas inteiras esperam o MusicBrainz (1 requisição/s) e o debounce da busca.
  testTimeout: 30000,
  // Metade dos núcleos: com todos, os testes de tela ficam lentos demais e os avisos de ~3 s somem antes de serem conferidos.
  maxWorkers: '50%',
  projects: [
    {
      displayName: 'app',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/src/**/__tests__/**/*.test.{ts,tsx}'],
      setupFiles: ['<rootDir>/jest.setup.js'],
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
    },
    {
      displayName: 'server',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/server/__tests__/**/*.test.js'],
      transform: {},
    },
  ],
  collectCoverageFrom: [
    'App.tsx',
    'src/**/*.{ts,tsx}',
    'server/**/*.js',
    // Só tipos (nenhum código roda) e só cores/medidas:
    '!src/types/**',
    '!src/theme/**',
    // Ponto de entrada do servidor: só lê o .env e liga a porta (tudo o mais está em src/app.js).
    '!server/index.js',
    '!src/**/__tests__/**',
    '!server/__tests__/**',
    '!server/node_modules/**',
  ],
  reporters: ['default'],
  coverageReporters: ['text', 'text-summary', 'html', 'json-summary'],
  coverageThreshold: {
    global: { statements: 70, branches: 70, functions: 70, lines: 70 },
  },
};

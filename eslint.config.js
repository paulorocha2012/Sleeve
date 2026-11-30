// Análise estática do Sleeve (Etapa 8): ESLint com as regras oficiais do Expo
// (React, React Hooks, TypeScript, imports) + algumas regras extras do projeto.
// Rodar: npm run lint   (e npm run typecheck para o compilador do TypeScript)
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', '.expo/*', 'web-build/*', 'server/node_modules/*', 'docs/*'],
  },
  {
    rules: {
      // Nada de console.log esquecido; avisos e erros podem.
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // Evita comparação frouxa ("==") que converte tipos.
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Variável declarada e nunca usada (exceto as que começam com "_").
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
    },
  },
  {
    // Backend: Node.js com CommonJS. Lá o console é o log do servidor.
    files: ['server/**/*.js'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },
  {
    files: ['**/*.test.{js,ts,tsx}', '**/__tests__/**', 'jest.setup.js', 'test-utils/**'],
    languageOptions: { globals: { ...globals.jest, ...globals.node } },
  },
  {
    files: ['eslint.config.js', 'jest.config.js', 'babel.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
]);

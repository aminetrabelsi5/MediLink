/* Configuration d'ESLint (outil qui détecte les erreurs et le code inutile)
   Commande : npm run lint */
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'prototype/**', 'server/data/**'] },
  js.configs.recommended,
  {
    // Code du navigateur
    files: ['public/js/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.browser }
  },
  {
    // Code du serveur et des tests (Node.js)
    files: ['server/**/*.js', 'tests/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.node }
  },
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      eqeqeq: ['error', 'always', { null: 'ignore' }], // toujours === (sauf "x != null" qui teste null ET undefined)
      'prefer-const': 'error',
      'no-var': 'error'
    }
  }
];

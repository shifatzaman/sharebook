import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const functionLines = (max) => ['error', { max, skipBlankLines: true, skipComments: true }];

const browserStorage = ['localStorage', 'sessionStorage', 'indexedDB', 'cookieStore'];
const storageMessage = 'Nothing the user enters may be stored in the browser (docs/SPEC.md, Q1).';
const clockMessage = 'The engine never reads the clock; the caller passes dates in.';
const rawHtmlMessage = 'Render text as React text, never as HTML (docs/SPEC.md, Q2).';

export default defineConfig(
  globalIgnores(['.tools/', 'old_docs/', '**/dist/', 'test-results/']),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        project: [
          './tsconfig.json',
          './engine/tsconfig.json',
          './web/tsconfig.json',
          './server/tsconfig.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'max-lines-per-function': functionLines(50),
      'max-lines': ['error', 400],
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
    },
  },
  {
    files: ['web/src/**/*.tsx'],
    extends: [reactHooks.configs.flat.recommended],
    rules: { 'max-lines-per-function': functionLines(80) },
  },
  {
    files: ['web/src/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...browserStorage.map((name) => ({ name, message: storageMessage })),
      ],
      'no-restricted-properties': [
        'error',
        ...browserStorage.map((property) => ({ property, message: storageMessage })),
        { object: 'document', property: 'cookie', message: storageMessage },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message: rawHtmlMessage,
        },
        { selector: 'Property[key.name="dangerouslySetInnerHTML"]', message: rawHtmlMessage },
      ],
    },
  },
  {
    files: ['engine/src/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'Date', message: clockMessage }],
      'no-restricted-properties': [
        'error',
        { object: 'globalThis', property: 'Date', message: clockMessage },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./)|\\.\\.',
              message: 'The engine imports nothing outside itself.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.test.ts', 'web/e2e/**'],
    rules: { 'max-lines-per-function': 'off', 'max-lines': 'off' },
  },
  { files: ['**/*.js'], extends: [tseslint.configs.disableTypeChecked] },
);

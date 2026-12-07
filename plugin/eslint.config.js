import js from '@eslint/js';
import globals from 'globals';
import prettierRecommended from 'eslint-plugin-prettier/recommended';

export default [
    js.configs.recommended,
    // runs prettier as a lint rule and turns off rules that conflict with it
    prettierRecommended,
    {
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: { ...globals.node }
        },
        rules: {
            'func-style': ['error', 'declaration', { allowArrowFunctions: true }]
        }
    },
    {
        files: ['test/**/*.js'],
        languageOptions: { globals: { ...globals.mocha } },
        rules: { 'no-unused-expressions': 'off' }
    }
];

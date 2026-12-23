// Finds real mistakes in js/ (an undefined name, an unused one, a duplicate key),
// not matters of style. The files share one global scope through window.* and
// top-level declarations, so the names each one offers are collected first.
//   npm install eslint globals      (anywhere; CI does it, .github/workflows/check.yml)
//   npx eslint -c tools/site/eslint.config.mjs js
import globals from 'globals';
import { readdirSync, readFileSync } from 'node:fs';

const shared = {};
const root = new URL('../../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const add = (s, re) => { for (const m of s.matchAll(re)) shared[m[1]] = 'writable'; };
for (const f of readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js') && !f.endsWith('.min.js'))) {
  const s = read('js/' + f);
  add(s, /window\.([A-Za-z_$][\w$]*)\s*=(?!=)/g);
  add(s, /^(?:async )?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm);
}
add(read('index.html'), /^\s{0,2}(?:async )?(?:function|const|let|var)\s+([A-Za-z_$][\w$]*)/gm);
add(read('index.html'), /window\.([A-Za-z_$][\w$]*)\s*=(?!=)/g);

export default [
  // Vendored, or switched off (CLAUDE.md).
  { ignores: ['js/*.min.js', 'js/build-ai.js', 'js/matchmaking.js', 'js/party.js', 'js/donation.js'] },
  {
    files: ['js/*.js'],
    languageOptions: { sourceType: 'script', ecmaVersion: 2024,
      globals: { ...globals.browser, ...shared, QteRules: 'readonly', supabase: 'readonly', module: 'writable', require: 'readonly' } },
    rules: {
      'no-undef': 'error', 'no-dupe-keys': 'error', 'no-dupe-else-if': 'error', 'no-duplicate-case': 'error',
      'no-unreachable': 'error', 'no-func-assign': 'error', 'no-const-assign': 'error', 'no-self-assign': 'error',
      'no-unsafe-finally': 'error', 'use-isnan': 'error', 'valid-typeof': 'error', 'no-fallthrough': 'error',
      'no-cond-assign': ['error', 'except-parens'], 'no-constant-condition': ['error', { checkLoops: false }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', vars: 'local' }],
    },
  },
  // Byte for byte the copy the server runs: tidying it means deploying it again.
  { files: ['js/qte-rules.js'], rules: { 'no-unused-vars': 'off' } },
];

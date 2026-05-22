/** @type {import('eslint').Linter.Config} */
module.exports = {
  extends: ['next/core-web-vitals', 'next/typescript'],
  rules: {
    '@typescript-eslint/consistent-type-imports': 'error',
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
    ],
  },
  overrides: [
    {
      // Pure pipeline + AI subsystem + analytics: no I/O, no UI, no feature/app imports.
      // Enforces docs/architecture/BOUNDARY_RULES.md.
      files: ['src/core/exports/**/*.ts', 'src/core/ai/**/*.ts', 'src/core/analytics/**/*.ts'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              { group: ['@/features/*'], message: 'pure pipeline modules cannot import from features.' },
              { group: ['@/app/*'], message: 'pure pipeline modules cannot import from app.' },
              { group: ['@/core/db/*'], message: 'pure pipeline modules cannot import from core/db.' },
              { group: ['@/core/dexie/*'], message: 'pure pipeline modules cannot import from core/dexie.' },
            ],
          },
        ],
      },
    },
    {
      // Feature slices: forbid cross-slice imports. A slice may import from core/ and its own folder only.
      files: ['src/features/*/**/*.{ts,tsx}'],
      rules: {
        // Cross-feature imports are caught structurally: each slice's only siblings are core/ and shared components/.
        // We leave this as a documentation note rather than an automated rule for now (would need a custom plugin
        // to match path-relative). Revisit in Phase 2 if drift occurs.
      },
    },
  ],
};

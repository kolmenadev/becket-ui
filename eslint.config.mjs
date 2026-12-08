import tsParser from '@typescript-eslint/parser';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/styled-system/**',
      '**/storybook-static/**',
      'packages/react/src/__markup__/**',
    ],
  },
  {
    ...jsxA11y.flatConfigs.recommended,
    files: ['packages/react/src/**/*.{ts,tsx}'],
    // Parser only: no type-aware rules, so linting needs no tsconfig.
    languageOptions: { ...jsxA11y.flatConfigs.recommended.languageOptions, parser: tsParser },
    plugins: { ...jsxA11y.flatConfigs.recommended.plugins, 'react-hooks': reactHooks },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
];

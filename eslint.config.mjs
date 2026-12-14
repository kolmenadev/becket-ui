import tsParser from '@becket-ui/eslint-parser';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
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
    ...jsxA11y.configs.recommended,
    files: ['packages/react/src/**/*.{ts,tsx}'],
    // Parser only: no type-aware rules, so linting needs no tsconfig.
    languageOptions: { ...jsxA11y.configs.recommended.languageOptions, parser: tsParser },
    plugins: { ...jsxA11y.configs.recommended.plugins, 'react-hooks': reactHooks },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
];

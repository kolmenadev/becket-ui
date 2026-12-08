// The ESLint TypeScript parser needs TypeScript's JS compiler API, which TypeScript 7 doesn't ship.
// This private package depends on TypeScript 6, so pnpm gives the parser that as its peer (MAV-276).
// Remove it when typescript-eslint supports TypeScript 7.
export { default } from '@typescript-eslint/parser';

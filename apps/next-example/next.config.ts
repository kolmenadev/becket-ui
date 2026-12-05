import type { NextConfig } from 'next';

// Packed tarballs only, never an alias to monorepo src/: the example proves what consumers install.
export default {
  reactStrictMode: true,
} satisfies NextConfig;

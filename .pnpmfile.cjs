module.exports = {
  hooks: {
    readPackage(manifest) {
      // MAV-276: the ESLint TypeScript parser needs TypeScript's JS compiler API, which the root's
      // TypeScript 7 doesn't ship, so its packages get TypeScript 6 instead of the root's as a peer.
      // Remove when typescript-eslint supports TypeScript 7.
      if (
        !manifest.name.startsWith('@typescript-eslint/') ||
        !manifest.peerDependencies?.typescript
      )
        return manifest;
      const { typescript, ...peerDependencies } = manifest.peerDependencies;
      return {
        ...manifest,
        peerDependencies,
        dependencies: { ...manifest.dependencies, typescript: 'npm:@typescript/typescript6@6.0.2' },
      };
    },
  },
};

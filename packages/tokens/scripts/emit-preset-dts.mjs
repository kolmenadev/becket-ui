import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { Extractor, ExtractorConfig } from '@microsoft/api-extractor';

// Outside node_modules: API Extractor treats a module there as an external package and leaves
// `export * from './style-values'` in the rollup instead of inlining it.
const declarations = mkdtempSync(join(tmpdir(), 'becket-tokens-dts-'));
try {
  // tsc through node rather than node_modules/.bin, where Windows has tsc.cmd.
  if (
    spawnSync(
      process.execPath,
      [
        join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc'),
        ...['-p', 'tsconfig.json', '--emitDeclarationOnly', '--outDir', declarations],
      ],
      { stdio: 'inherit' },
    ).status !== 0
  ) {
    throw new Error('tsc could not emit the preset declarations');
  }

  // @becket-ui/react's prop types read the value lists from style-values: the preset's declarations
  // import @pandacss/dev, which apps without Panda don't install.
  for (const [entry, output] of [
    ['index', 'preset'],
    ['style-values', 'style-values'],
  ]) {
    if (
      !Extractor.invoke(
        ExtractorConfig.prepare({
          configObject: {
            projectFolder: process.cwd(),
            mainEntryPointFilePath: join(declarations, `preset/${entry}.d.ts`),
            compiler: { tsconfigFilePath: resolve('tsconfig.json'), skipLibCheck: true },
            apiReport: { enabled: false },
            docModel: { enabled: false },
            tsdocMetadata: { enabled: false },
            dtsRollup: { enabled: true, untrimmedFilePath: resolve(`dist/${output}.d.ts`) },
            newlineKind: 'lf',
            messages: {
              // The API report (api/config/tokens-preset.json) judges the exports; this only bundles
              // them.
              extractorMessageReporting: { default: { logLevel: 'none' } },
              tsdocMessageReporting: { default: { logLevel: 'none' } },
            },
          },
          configObjectFullPath: undefined,
          packageJsonFullPath: resolve('package.json'),
        }),
        { localBuild: true, showVerboseMessages: false },
      ).succeeded
    ) {
      throw new Error(`API Extractor could not roll up dist/${output}.d.ts`);
    }
  }
} finally {
  rmSync(declarations, { recursive: true, force: true });
}

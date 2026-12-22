import { fileURLToPath } from 'node:url';
import { Browser, computeExecutablePath, install } from '@puppeteer/browsers';
import { webdriverio } from '@vitest/browser-webdriverio';
import { build } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';

// Same pinned build as vitest.visual.config.ts, driven through WebdriverIO (no Playwright,
// MAV-143). Bumping the build changes the browser, so do it on purpose.
const chrome = {
  buildId: '156.0.8078.47',
  cacheDir: fileURLToPath(new URL('./.visual-browsers', import.meta.url)),
};
// Locally this is full Chrome for Testing, not the visual tier's chrome-headless-shell: CI runs full
// Chrome, and the two handle page focus differently (MAV-434 failed in CI and passed on the shell).
// CI uses the runner's Google Chrome and ChromeDriver instead. Ubuntu 24.04's AppArmor blocks the
// sandbox of a downloaded Chrome; the system Chrome ships a profile that allows it. These are
// behavior tests, not pixels, so the runner's Chrome version is fine there.
if (!process.env.CI) {
  await Promise.all(
    [Browser.CHROME, Browser.CHROMEDRIVER].map((browser) => install({ browser, ...chrome })),
  );
}

// Each instance that calls this launches its own Firefox, with its own pointer.
async function launchFirefox(prefs?: Record<string, number>) {
  return webdriverio({
    capabilities: {
      'moz:firefoxOptions': {
        prefs,
        // Pinned like Chrome, into the same cache; CI uses the runner's Firefox for the same
        // reason it uses the runner's Chrome.
        binary: process.env.CI
          ? '/usr/bin/firefox'
          : (await install({ browser: Browser.FIREFOX, ...chrome, buildId: 'stable_160.0' }))
              .executablePath,
      },
      // The runner image sets GECKOWEBDRIVER to the folder of its geckodriver. Locally
      // WebdriverIO downloads this version.
      'wdio:geckodriverOptions': process.env.CI
        ? { binary: `${process.env.GECKOWEBDRIVER}/geckodriver` }
        : { geckoDriverVersion: '0.37.1' },
    },
  });
}

export default defineConfig({
  // Same reason as vitest.config.ts: Panda's jsx factory in @becket-ui/tokens imports react.
  resolve: { dedupe: ['react', 'react-dom'] },
  test: {
    include: ['src/**/*.browser.test.tsx'],
    exclude: configDefaults.exclude,
    browser: {
      enabled: true,
      headless: true,
      viewport: { width: 1024, height: 768 },
      commands: {
        // Chrome emulates the media feature per test through CDP. Firefox has no such call in
        // WebDriver or BiDi, so the firefox-reduced-motion instance below launches with the
        // preference set.
        emulateReducedMotion: async ({ browser }, value: 'reduce' | 'no-preference') => {
          if (browser.capabilities.browserName?.includes('chrome')) {
            await browser.sendCommandAndGetResult('Emulation.setEmulatedMedia', {
              features: [{ name: 'prefers-reduced-motion', value }],
            });
          }
        },
        // Chrome only as well, with no Firefox preference to fall back on, so
        // forced-colors.browser.test.tsx runs in Chrome alone.
        emulateForcedColors: async ({ browser }, value: 'active' | '') => {
          if (browser.capabilities.browserName?.includes('chrome')) {
            await browser.sendCommandAndGetResult('Emulation.setEmulatedMedia', {
              features: [{ name: 'forced-colors', value }],
            });
          }
        },
        // A consumer's `vite build` with default settings, which rewrites `:dir()` to a list of `:lang()`.
        buildTokenCSS: async () => {
          const result = await build({
            configFile: false,
            logLevel: 'error',
            build: {
              write: false,
              rollupOptions: {
                input: fileURLToPath(new URL('../tokens/index.css', import.meta.url)),
              },
            },
          });
          // Without `watch` and with one output, build() returns that output; the type covers the rest.
          if (Array.isArray(result) || !('output' in result))
            throw new Error('Expected one output.');
          const css = result.output.find((file) => file.fileName.endsWith('.css'));
          if (css?.type !== 'asset') throw new Error('Expected a CSS file.');
          return css.source.toString();
        },
      },
      instances: [
        // The pages of one browser share its pointer: Menu's presses hovered the trigger of a
        // Tooltip test running beside them, which kept its tip open after Escape or Tab (MAV-196).
        // So Menu.browser.test.tsx runs in a Chrome and a Firefox of its own.
        ...[
          { exclude: [...configDefaults.exclude, 'src/components/Menu.browser.test.tsx'] },
          { name: 'chrome-menu', include: ['src/components/Menu.browser.test.tsx'] },
        ].map((files) => ({
          // as const: `browser` takes the literal union, and the mapped object would widen it to string.
          browser: 'chrome' as const,
          ...files,
          provider: webdriverio({
            capabilities: {
              'goog:chromeOptions': {
                binary: process.env.CI
                  ? '/usr/bin/google-chrome'
                  : computeExecutablePath({ browser: Browser.CHROME, ...chrome }),
              },
              'wdio:chromedriverOptions': {
                // The runner image sets CHROMEWEBDRIVER to the folder of the ChromeDriver that matches its Chrome.
                binary: process.env.CI
                  ? `${process.env.CHROMEWEBDRIVER}/chromedriver`
                  : computeExecutablePath({ browser: Browser.CHROMEDRIVER, ...chrome }),
              },
            },
          }),
        })),
        // MAV-188 asks for the key sequence in Firefox too.
        {
          browser: 'firefox',
          exclude: [
            ...configDefaults.exclude,
            'src/**/reduced-motion.browser.test.tsx',
            'src/components/Menu.browser.test.tsx',
          ],
          provider: await launchFirefox(),
        },
        {
          browser: 'firefox',
          name: 'firefox-menu',
          include: ['src/components/Menu.browser.test.tsx'],
          provider: await launchFirefox(),
        },
        // Safari exists only on macOS, through the system safaridriver (`sudo safaridriver --enable`
        // once). No Linux or Windows runner has it, so the instance is not registered there and the
        // chrome and firefox runs are unchanged. Reduced motion has no WebDriver switch in Safari, and
        // axe runs in Chrome, so those two files stay out.
        ...(process.platform === 'darwin'
          ? [
              {
                // as const: `browser` takes the literal union, and the conditional array would widen it to string.
                browser: 'safari' as const,
                // Safari has no headless mode, and the provider rejects the root headless: true.
                headless: false,
                exclude: [
                  ...configDefaults.exclude,
                  'src/**/reduced-motion.browser.test.tsx',
                  'src/stories.a11y.browser.test.tsx',
                ],
                provider: webdriverio({
                  capabilities: { browserName: 'safari' },
                  // Now and then safaridriver stops answering early in a session. The default waits
                  // 2 minutes, 4 times, for each command (MAV-576).
                  connectionRetryTimeout: 60_000,
                }),
              },
            ]
          : []),
        {
          browser: 'firefox',
          name: 'firefox-reduced-motion',
          include: ['src/**/reduced-motion.browser.test.tsx'],
          // The preference can't change per test, so only this instance sets it. The test asserts
          // the feature matches, so a dropped preference fails it.
          provider: await launchFirefox({ 'ui.prefersReducedMotion': 1 }),
        },
      ],
    },
  },
});

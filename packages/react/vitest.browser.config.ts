import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Browser, computeExecutablePath, install } from '@puppeteer/browsers';
import { webdriverio } from '@vitest/browser-webdriverio';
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
    [Browser.CHROME, Browser.CHROMEDRIVER].map((browser) => {
      // install() unzips with extract-zip, whose read stream (yauzl's fd-slicer) sets `destroyed`
      // before its last buffered chunk drains. Node 26's resume() skips a destroyed stream, so the
      // unzip stalls with nothing left to run and vitest exits 0 with no tests (MAV-438). A browser
      // already in the cache needs no unzip and runs on Node 26, so only a missing one fails.
      if (
        Number(process.versions.node.split('.')[0]) >= 26 &&
        !existsSync(computeExecutablePath({ browser, ...chrome }))
      ) {
        throw new Error(
          `Unzipping ${browser} ${chrome.buildId} hangs on Node ${process.versions.node} (MAV-438). Run this once on Node 22 or 24 to install it into ${chrome.cacheDir}; later runs on Node 26 reuse it. If an earlier run hung, delete its half-unzipped ${browser} folder there first.`,
        );
      }
      return install({ browser, ...chrome });
    }),
  );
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
      },
      instances: [
        {
          browser: 'chrome',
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
        },
        // MAV-188 asks for the key sequence in Firefox too.
        {
          browser: 'firefox',
          exclude: [...configDefaults.exclude, 'src/**/reduced-motion.browser.test.tsx'],
          provider: webdriverio({
            capabilities: {
              'moz:firefoxOptions': {
                // Pinned like Chrome, into the same cache; CI uses the runner's Firefox for the same
                // reason it uses the runner's Chrome.
                binary: process.env.CI
                  ? '/usr/bin/firefox'
                  : (
                      await install({
                        browser: Browser.FIREFOX,
                        ...chrome,
                        buildId: 'stable_160.0',
                      })
                    ).executablePath,
              },
              // The runner image sets GECKOWEBDRIVER to the folder of its geckodriver. Locally
              // WebdriverIO downloads this version.
              'wdio:geckodriverOptions': process.env.CI
                ? { binary: `${process.env.GECKOWEBDRIVER}/geckodriver` }
                : { geckoDriverVersion: '0.37.1' },
            },
          }),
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
                provider: webdriverio({ capabilities: { browserName: 'safari' } }),
              },
            ]
          : []),
        {
          browser: 'firefox',
          name: 'firefox-reduced-motion',
          include: ['src/**/reduced-motion.browser.test.tsx'],
          provider: webdriverio({
            capabilities: {
              'moz:firefoxOptions': {
                // The preference can't change per test, so only this instance sets it. The test
                // asserts the feature matches, so a dropped preference fails it.
                prefs: { 'ui.prefersReducedMotion': 1 },
                // Pinned like Chrome, into the same cache; CI uses the runner's Firefox for the same
                // reason it uses the runner's Chrome.
                binary: process.env.CI
                  ? '/usr/bin/firefox'
                  : (
                      await install({
                        browser: Browser.FIREFOX,
                        ...chrome,
                        buildId: 'stable_160.0',
                      })
                    ).executablePath,
              },
              // The runner image sets GECKOWEBDRIVER to the folder of its geckodriver. Locally
              // WebdriverIO downloads this version.
              'wdio:geckodriverOptions': process.env.CI
                ? { binary: `${process.env.GECKOWEBDRIVER}/geckodriver` }
                : { geckoDriverVersion: '0.37.1' },
            },
          }),
        },
      ],
    },
  },
});

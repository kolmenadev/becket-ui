import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@becket-ui/tokens/index.css';
import { defineBecketTheme } from '@becket-ui/tokens/theme';

afterEach(cleanup);

// Browsers serialize font-family with their own quoting, so families are compared without quotes or spaces.
function families(value: string) {
  return value.replaceAll(/["'\s]/g, '');
}

// An app's own CSS, rendered with the page so cleanup removes it.
function renderPage(css = '') {
  return render(
    <>
      <style>{css}</style>
      <p>Plain text</p>
      <code>code</code>
      <kbd>kbd</kbd>
      <samp>samp</samp>
      <pre>pre</pre>
      <section data-theme="light">
        <p>Text in a light region</p>
      </section>
    </>,
  );
}

describe('Fonts', () => {
  it("sets plain text in the theme's sans and code in its mono", () => {
    const { getByText } = renderPage();
    // style-check keep: read in both loops; inlined, every pass would resolve the root's style again.
    const root = getComputedStyle(document.documentElement);

    for (const text of ['Plain text', 'Text in a light region']) {
      expect(families(getComputedStyle(getByText(text)).fontFamily), text).toBe(
        families(root.getPropertyValue('--beckui--fonts-sans')),
      );
    }
    for (const text of ['code', 'kbd', 'samp', 'pre']) {
      expect(families(getComputedStyle(getByText(text)).fontFamily), text).toBe(
        families(root.getPropertyValue('--beckui--fonts-mono')),
      );
    }
  });

  it("follows a theme's fonts, in a nested data-theme region too", () => {
    const { getByText } = renderPage(
      defineBecketTheme({
        fonts: { sans: "'Open Sans', sans-serif", mono: "'Fira Code', monospace" },
      }),
    );

    for (const text of ['Plain text', 'Text in a light region']) {
      expect(families(getComputedStyle(getByText(text)).fontFamily), text).toBe(
        'OpenSans,sans-serif',
      );
    }
    expect(families(getComputedStyle(getByText('code')).fontFamily)).toBe('FiraCode,monospace');
  });

  it('lets an app set --global-font-body and --global-font-mono itself', () => {
    const { getByText } = renderPage(
      ':root { --global-font-body: Georgia, serif; --global-font-mono: Courier, monospace; }',
    );

    expect(families(getComputedStyle(getByText('Plain text')).fontFamily)).toBe('Georgia,serif');
    expect(families(getComputedStyle(getByText('code')).fontFamily)).toBe('Courier,monospace');
  });
});

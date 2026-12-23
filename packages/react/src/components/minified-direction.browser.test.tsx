import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { Breadcrumb, BreadcrumbItem } from './Breadcrumb';
import { ChevronRightIcon } from './Glyphs';
import { Select } from './Select';
import { Switch } from './Switch';

declare module 'vitest/browser' {
  // style-check keep: module augmentation; TypeScript merges it into Vitest's type for `commands`.
  interface BrowserCommands {
    buildTokenCSS: () => Promise<string>;
  }
}

afterEach(cleanup);

// index.css isn't imported here: its own `:dir()` rules would hide what the minifier broke.
beforeAll(async () => {
  const style = document.createElement('style');
  style.textContent = await commands.buildTokenCSS();
  // The case this file covers; without the rewrite the tests below would pass for another reason.
  expect(style.textContent).not.toContain(':dir(');
  document.head.append(style);
});

describe('direction in a minified build', () => {
  it.each([
    { page: 'rtl', dirs: ['rtl'], lang: 'en', end: 'left' },
    { page: 'ltr in rtl', dirs: ['rtl', 'ltr'], lang: 'en', end: 'right' },
    { page: 'rtl in ltr in rtl', dirs: ['rtl', 'ltr', 'rtl'], lang: 'en', end: 'left' },
    { page: 'ltr in an Arabic rtl page', dirs: ['rtl', 'ltr'], lang: 'ar', end: 'right' },
    { page: 'Arabic text with no dir', dirs: [], lang: 'ar', end: 'right' },
  ])(
    'puts the Select arrow and the on Switch thumb at the $end, and the arrows point that way: $page',
    ({ dirs, lang, end }) => {
      render(
        <div lang={lang}>
          {dirs.reduceRight(
            (children, dir) => (
              <div dir={dir}>{children}</div>
            ),
            <>
              <Select label="Fruit">
                <option>Apple</option>
              </Select>
              <Switch label="Alerts" defaultChecked />
              <ChevronRightIcon aria-label="Next" />
              <Breadcrumb>
                <BreadcrumbItem href="#home">Home</BreadcrumbItem>
                <BreadcrumbItem current>Docs</BreadcrumbItem>
              </Breadcrumb>
            </>,
          )}
        </div>,
      );

      // as: the input always renders the track after it, and the track always holds the thumb.
      const track = page.getByRole('switch', { name: 'Alerts' }).element()
        .nextElementSibling as Element;
      // as: see the track above.
      // style-check keep: read twice, for the left edge and the width.
      const thumb = (track.firstElementChild as Element).getBoundingClientRect();
      expect({
        arrow: getComputedStyle(
          page.getByLabelText('Fruit').element(),
        ).backgroundPositionX.includes('100%')
          ? 'right'
          : 'left',
        thumb:
          thumb.left + thumb.width / 2 >
          track.getBoundingClientRect().left + track.getBoundingClientRect().width / 2
            ? 'right'
            : 'left',
        // `!`: the glyph renders exactly one svg inside its icon span.
        chevron: getComputedStyle(
          page.getByRole('img', { name: 'Next' }).element().querySelector('svg')!,
        ).transform,
        separator: getComputedStyle(page.getByRole('listitem').nth(0).element(), '::after')
          .transform,
      }).toEqual({
        arrow: end,
        thumb: end,
        chevron: end === 'left' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'matrix(1, 0, 0, 1, 0, 0)',
        separator: end === 'left' ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'matrix(1, 0, 0, 1, 0, 0)',
      });
    },
  );
});

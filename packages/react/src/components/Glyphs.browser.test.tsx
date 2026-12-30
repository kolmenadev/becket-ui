import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '@becket-ui/tokens/index.css';

import { Breadcrumb, BreadcrumbItem } from './Breadcrumb';
import { CheckIcon, CloseIcon, ExternalLinkIcon } from './Glyphs';
import { Pagination } from './Pagination';

afterEach(cleanup);

describe('Glyphs', () => {
  // becket.mdc "Text direction": these point along the reading direction; Check and Close never do.
  it.each([
    { outer: 'ltr', dir: 'rtl', transform: 'matrix(-1, 0, 0, 1, 0, 0)' },
    { outer: 'ltr', dir: 'ltr', transform: 'matrix(1, 0, 0, 1, 0, 0)' },
    { outer: 'rtl', dir: 'ltr', transform: 'matrix(1, 0, 0, 1, 0, 0)' },
    { outer: 'rtl', dir: 'auto', transform: 'matrix(1, 0, 0, 1, 0, 0)' },
  ])(
    'turns the directional glyphs for dir="$dir" inside dir="$outer"',
    ({ outer, dir, transform }) => {
      render(
        <div dir={outer}>
          <div dir={dir}>
            <Pagination page={2} pageCount={3} href={(page) => `#page-${page}`} />
            <Breadcrumb>
              <BreadcrumbItem href="#home">Home</BreadcrumbItem>
              <BreadcrumbItem current>Docs</BreadcrumbItem>
            </Breadcrumb>
            <ExternalLinkIcon aria-label="Opens in a new tab" />
            <CheckIcon aria-label="Done" />
            <CloseIcon aria-label="Close" />
          </div>
        </div>,
      );

      // `!`: every glyph renders exactly one svg inside its icon span.
      expect(
        [
          page.getByRole('link', { name: 'Previous' }),
          page.getByRole('link', { name: 'Next' }),
          page.getByRole('img', { name: 'Opens in a new tab' }),
        ].map((parent) => getComputedStyle(parent.element().querySelector('svg')!).transform),
      ).toEqual([transform, transform, transform]);
      expect(
        getComputedStyle(
          page
            .getByRole('navigation', { name: 'Breadcrumb' })
            .getByRole('listitem')
            .nth(0)
            .element(),
          '::after',
        ).transform,
      ).toBe(transform);
      // `!`: as above.
      expect(
        ['Done', 'Close'].map(
          (name) =>
            getComputedStyle(page.getByRole('img', { name }).element().querySelector('svg')!)
              .transform,
        ),
      ).toEqual(['none', 'none']);
    },
  );

  it.each([
    { outer: 'rtl', dir: 'ltr', transform: 'matrix(1, 0, 0, 1, 0, 0)' },
    { outer: 'ltr', dir: 'rtl', transform: 'matrix(-1, 0, 0, 1, 0, 0)' },
  ])('follows its own dir="$dir" inside dir="$outer"', ({ outer, dir, transform }) => {
    render(
      <div dir={outer}>
        <ExternalLinkIcon dir={dir} aria-label="Opens in a new tab" />
        <Breadcrumb dir={dir}>
          <BreadcrumbItem href="#home">Home</BreadcrumbItem>
          <BreadcrumbItem current>Docs</BreadcrumbItem>
        </Breadcrumb>
      </div>,
    );

    expect(
      // `!`: the glyph renders exactly one svg inside its icon span.
      getComputedStyle(page.getByRole('img').element().querySelector('svg')!).transform,
    ).toBe(transform);
    expect(getComputedStyle(page.getByRole('listitem').nth(0).element(), '::after').transform).toBe(
      transform,
    );
  });
});

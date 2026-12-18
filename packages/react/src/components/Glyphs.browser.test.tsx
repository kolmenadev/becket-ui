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
    { dir: 'rtl', transform: 'matrix(-1, 0, 0, 1, 0, 0)' },
    { dir: 'ltr', transform: 'none' },
  ])('under dir="$dir", flips only the glyphs that point along the line', ({ dir, transform }) => {
    render(
      <div dir={dir}>
        <Pagination page={2} pageCount={3} href={(page) => `#page-${page}`} />
        <Breadcrumb>
          <BreadcrumbItem href="#home">Home</BreadcrumbItem>
          <BreadcrumbItem current>Docs</BreadcrumbItem>
        </Breadcrumb>
        <ExternalLinkIcon aria-label="Opens in a new tab" />
        <CheckIcon aria-label="Done" />
        <CloseIcon aria-label="Close" />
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
        page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('listitem').nth(1).element(),
        '::before',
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
  });
});

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { assertNoAxeViolations } from '@becket-ui/a11y';
import '@becket-ui/tokens/index.css';

import { Badge } from './Badge';
import { Box } from './Box';
import { Button } from './Button';
import { Card, CardBody } from './Card';
import { Dialog } from './Dialog';
import { Tag } from './Tag';

afterEach(cleanup);

describe('Button width', () => {
  it('sizes to its label instead of the 12.5rem field width', () => {
    render(<Button>Save</Button>);

    const { width } = page.getByRole('button', { name: 'Save' }).element().getBoundingClientRect();

    // 12.5rem is the `field` size the Button used to take.
    expect(width).toBeLessThan(12.5 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  });

  it('fills its container with fullWidth', () => {
    render(
      <div style={{ width: '480px' }}>
        <Button fullWidth>Save</Button>
      </div>,
    );

    const { width } = page.getByRole('button', { name: 'Save' }).element().getBoundingClientRect();

    expect(width).toBe(480);
  });

  it('keeps the 24px minimum target on a one-character button', () => {
    render(<Button aria-label="Close">×</Button>);

    const { width, height } = page.getByRole('button', { name: 'Close' }).element().getBoundingClientRect();

    expect(width).toBeGreaterThanOrEqual(24);
    expect(height).toBeGreaterThanOrEqual(24);
  });
});

describe('neutral Button ring', () => {
  it.each(['dark', 'light'])(
    'draws a 2px inset ring in borderControl on cards and in a dialog, at the primary Button size (%s)',
    async (theme) => {
      // Each neutral sits beside a primary: an open Dialog moves subpixel text widths for every Button in it.
      render(
        <div data-theme={theme}>
          <span data-testid="probe" style={{ color: 'var(--beckui--colors-border-control)' }} />
          <Card variant="subtle">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Card>
          <Card variant="elevated">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Card>
          <Dialog open onOpenChange={() => {}} title="Rename">
            <Button variant="neutral">Save</Button>
            <Button variant="primary">Save</Button>
          </Dialog>
        </div>,
      );

      const buttons = page.getByRole('button', { name: 'Save' }).elements();

      expect(buttons).toHaveLength(6);
      for (const index of [0, 2, 4]) {
        expect(getComputedStyle(buttons[index]).boxShadow).toBe(
          // The probe resolves the token to the color getComputedStyle writes into box-shadow.
          `${getComputedStyle(page.getByTestId('probe').element()).color} 0px 0px 0px 2px inset`,
        );
        expect(buttons[index].getBoundingClientRect().width).toBe(buttons[index + 1].getBoundingClientRect().width);
        expect(buttons[index].getBoundingClientRect().height).toBe(buttons[index + 1].getBoundingClientRect().height);
      }
    },
  );

  it('keeps the inset ring under the focus outline that every variant shows', () => {
    render(
      <>
        <span data-testid="probe" style={{ color: 'var(--beckui--colors-border-control)' }} />
        <Button variant="neutral" data-focus-visible>
          Neutral
        </Button>
        <Button variant="primary" data-focus-visible>
          Primary
        </Button>
      </>,
    );

    const neutral = getComputedStyle(page.getByRole('button', { name: 'Neutral' }).element());
    const primary = getComputedStyle(page.getByRole('button', { name: 'Primary' }).element());
    expect(neutral.boxShadow).toBe(`${getComputedStyle(page.getByTestId('probe').element()).color} 0px 0px 0px 2px inset`);
    expect([neutral.outlineStyle, neutral.outlineWidth, neutral.outlineOffset, neutral.outlineColor]).toEqual([
      primary.outlineStyle,
      '2px',
      '2px',
      primary.outlineColor,
    ]);
  });
});

describe('gradient Button hover', () => {
  it('changes the secondary gradient on hover', async () => {
    render(
      <Button variant="secondary" gradient>
        Save
      </Button>,
    );
    // style-check keep: read at rest and again on hover.
    const button = page.getByRole('button', { name: 'Save' }).element();
    // style-check keep: the resting value is read before the hover changes it.
    const rest = getComputedStyle(button).backgroundImage;

    await userEvent.hover(button);
    // The background transition doesn't cover images, so the hover value applies at once.
    expect(getComputedStyle(button).backgroundImage).not.toBe(rest);
    expect(getComputedStyle(button).backgroundImage).toMatch(/^linear-gradient/);
    // The pointer stays where it is, and would hover whatever the next test renders there.
    await userEvent.unhover(button);
  });
});

describe('danger Button', () => {
  it.each(['dark', 'light'])('draws its label and a 2px border in danger (%s)', (theme) => {
    render(
      <div data-theme={theme}>
        <span data-testid="probe" style={{ color: 'var(--beckui--colors-danger)' }} />
        <Button variant="danger">Delete</Button>
      </div>,
    );

    // style-check keep: compared twice, for the label and for the border.
    const danger = getComputedStyle(page.getByTestId('probe').element()).color;
    expect(getComputedStyle(page.getByRole('button', { name: 'Delete' }).element())).toMatchObject({
      color: danger,
      borderTopColor: danger,
      borderTopWidth: '2px',
      borderTopStyle: 'solid',
    });
  });

  it.each(['dark', 'light'])('fills on hover with a text label and keeps its danger border (%s)', async (theme) => {
    render(
      <div data-theme={theme}>
        <span
          data-testid="probe"
          style={{
            color: 'var(--beckui--colors-text)',
            backgroundColor: 'var(--beckui--colors-surface-hover)',
            borderTopColor: 'var(--beckui--colors-danger)',
          }}
        />
        <Button variant="danger">Delete</Button>
      </div>,
    );
    // style-check keep: hovered, read and unhovered.
    const button = page.getByRole('button', { name: 'Delete' });
    await userEvent.hover(button);

    const { color, backgroundColor, borderTopColor } = getComputedStyle(page.getByTestId('probe').element());
    // Polled: the colors transition.
    await expect
      .poll(() => getComputedStyle(button.element()))
      .toMatchObject({ color, backgroundColor, borderTopColor });
    // The pointer stays where it is, and would hover whatever the next test renders there.
    await userEvent.unhover(button);
  });

  it.each(['dark', 'light'])('has no axe violations on background and surface (%s)', async (theme) => {
    await assertNoAxeViolations(
      render(
        <div data-theme={theme}>
          <Box background="background" padding="md">
            <Button variant="danger">Delete</Button>
          </Box>
          <Box background="surface" padding="md">
            <Button variant="danger">Remove</Button>
          </Box>
        </div>,
      ).container,
      { environment: 'browser', failOn: ['critical', 'serious'] },
    );
  });
});

describe('outline gradient', () => {
  it.each(['dark', 'light'])(
    'shows the surface inside the edge of a Button, Tag and Badge on surface and surfaceRaised (%s)',
    async (theme) => {
      render(
        <div data-theme={theme} data-testid="surfaces">
          <Box background="surface" padding="md">
            <Button variant="outline" gradient>
              Save
            </Button>
            <Tag as="button" variant="outline" gradient>
              New
            </Tag>
            <Badge as="button" variant="outline" gradient>
              Beta
            </Badge>
          </Box>
          <Card variant="elevated">
            <CardBody>
              <Button variant="outline" gradient>
                Edit
              </Button>
              <Tag as="button" variant="outline" gradient>
                Hot
              </Tag>
              <Badge as="button" variant="outline" gradient>
                Pro
              </Badge>
            </CardBody>
          </Card>
        </div>,
      );
      await document.fonts.ready;

      // style-check keep: the screenshot and every sample below are measured against this box.
      const surfaces = page.getByTestId('surfaces').element();
      const image = new Image();
      image.src = `data:image/png;base64,${await page.screenshot({ element: surfaces, save: false })}`;
      await image.decode();
      // as: a new OffscreenCanvas always has a 2d context.
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d') as OffscreenCanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      // The screenshot is in device pixels, the layout in CSS pixels.
      // style-check keep: read inside the loop's callback, so inlined it would be measured for every sample.
      const scale = image.width / surfaces.getBoundingClientRect().width;

      for (const name of ['Save', 'New', 'Beta', 'Edit', 'Hot', 'Pro']) {
        const { left, top, height } = page.getByRole('button', { name, exact: true }).element().getBoundingClientRect();
        // 4px in from the start: past the 2px edge, before the text. 4px out: the surface beside it.
        const samples = [left + 4, left - 4].map((x) =>
          context
            .getImageData(
              Math.round((x - surfaces.getBoundingClientRect().left) * scale),
              Math.round((top + height / 2 - surfaces.getBoundingClientRect().top) * scale),
              1,
              1,
            )
            .data.join(),
        );
        expect(samples[0], name).toBe(samples[1]);
      }
    },
  );
});

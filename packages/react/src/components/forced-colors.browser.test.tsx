import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';
import { Link } from './Link';
import { Pagination } from './Pagination';
import { Radio, RadioGroup } from './Radio';
import { Select } from './Select';
import { Switch } from './Switch';
import { Tag } from './Tag';
import { TextField } from './TextField';
import { ToastProvider, useToast } from './Toast';
import { Tooltip } from './Tooltip';

declare module 'vitest/browser' {
  // style-check keep: module augmentation; TypeScript merges it into Vitest's type for `commands`.
  interface BrowserCommands {
    emulateForcedColors: (value: 'active' | '') => Promise<void>;
  }
}

afterEach(cleanup);

// style-check keep: useToast needs a component inside the provider, so the call can't be inlined.
function ShowToast() {
  const { show } = useToast();
  return <Button onClick={() => show({ title: 'Saved', duration: null })}>Show toast</Button>;
}

// Only Chrome can emulate forced colors over WebDriver.
describe.runIf(server.browser === 'chrome')('forced-colors: active', () => {
  it('shows a ring on keyboard focus and no outline at rest', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    render(
      <>
        <Button>Save</Button>
        <TextField label="Name" />
        <Link href="#docs">Docs</Link>
        <Checkbox label="Agree" />
        <Switch label="Alerts" />
      </>,
    );
    // style-check keep: read at rest and again after each Tab.
    const rings = [
      page.getByRole('button', { name: 'Save' }).element(),
      page.getByRole('textbox', { name: 'Name' }).element(),
      page.getByRole('link', { name: 'Docs' }).element(),
      // as: the input is clipped to 1px and always renders the drawn box after it, which carries the ring.
      page.getByRole('checkbox', { name: 'Agree' }).element().nextElementSibling as Element,
      // as: the input is transparent and always renders the track after it, which carries the ring.
      page.getByRole('switch', { name: 'Alerts' }).element().nextElementSibling as Element,
    ];

    expect(rings.map((ring) => getComputedStyle(ring).outlineWidth)).toEqual(Array(5).fill('0px'));
    for (const ring of rings) {
      await userEvent.tab();
      // Button and TextField animate the width, so wait for it to settle.
      await expect.poll(() => getComputedStyle(ring).outlineWidth).toBe('2px');
      expect(getComputedStyle(ring).outlineStyle).toBe('solid');
      expect(getComputedStyle(ring).outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    }
  });

  it('rings a Dialog or Drawer panel that takes focus', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    for (const Overlay of [Dialog, Drawer]) {
      // A key press first, so the script focus on open counts as keyboard focus.
      await userEvent.keyboard('{Shift}');
      const { unmount } = render(
        <Overlay defaultOpen title="Filters">
          No field here, so the panel takes focus.
        </Overlay>,
      );
      const panel = page.getByRole('dialog', { name: 'Filters' });
      await expect.element(panel).toHaveFocus();
      expect(getComputedStyle(panel.element()).outlineWidth).toBe('2px');
      expect(getComputedStyle(panel.element()).outlineStyle).toBe('solid');
      expect(getComputedStyle(panel.element()).outlineColor).not.toBe('rgba(0, 0, 0, 0)');
      unmount();
    }
  });

  it('draws a border on primary, secondary and neutral buttons, with and without gradient', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        {/* as const: Button's variant takes only these literals. */}
        {(['primary', 'secondary', 'neutral'] as const).flatMap((variant) =>
          [false, true].map((gradient) => (
            <Button key={`${variant}-${gradient}`} variant={variant} gradient={gradient}>
              {gradient ? `${variant} gradient` : variant}
            </Button>
          )),
        )}
      </>,
    );

    // Forced colors drop the fill, the gradient and the neutral inset shadow, so only a border is left.
    expect(
      page
        .getByRole('button')
        .elements()
        .map(
          (button) =>
            `${button.textContent} ${getComputedStyle(button).borderStyle} ${getComputedStyle(button).borderWidth}`,
        ),
    ).toEqual([
      'primary solid 1px',
      'primary gradient solid 1px',
      'secondary solid 1px',
      'secondary gradient solid 1px',
      'neutral solid 1px',
      'neutral gradient solid 1px',
    ]);
  });

  it('keeps the danger Button border', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(<Button variant="danger">Delete</Button>);

    expect(getComputedStyle(page.getByRole('button', { name: 'Delete' }).element())).toMatchObject({
      borderStyle: 'solid',
      borderWidth: '2px',
    });
  });

  it('keeps the outline gradient edge of a Button, Tag and Badge', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Button variant="outline" gradient>
          Save
        </Button>
        <Tag as="button" variant="outline" gradient>
          New
        </Tag>
        <Badge as="button" variant="outline" gradient>
          Beta
        </Badge>
      </>,
    );

    // Forced colors drop the gradient and repaint the transparent border the edge sits on.
    expect(
      ['Save', 'New', 'Beta'].map((name) => {
        // style-check keep: read three times for the style, width and color.
        const style = getComputedStyle(page.getByRole('button', { name, exact: true }).element());
        return `${name} ${style.borderStyle} ${style.borderWidth} ${style.borderTopColor === 'rgba(0, 0, 0, 0)' ? 'transparent' : 'painted'}`;
      }),
    ).toEqual(['Save solid 2px painted', 'New solid 2px painted', 'Beta solid 2px painted']);
  });

  it('draws a border on the icon-only close and dismiss buttons', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Alert onDismiss={() => {}} labels={{ dismiss: 'Dismiss alert' }}>
          Saved.
        </Alert>
        <ToastProvider labels={{ dismiss: 'Dismiss toast' }}>
          <ShowToast />
        </ToastProvider>
      </>,
    );
    // Before the modals open, which make the rest of the page inert.
    await userEvent.click(page.getByRole('button', { name: 'Show toast' }));
    render(
      <>
        <Dialog open onOpenChange={() => {}} title="Rename" closeLabel="Close dialog">
          Body
        </Dialog>
        <Drawer open onOpenChange={() => {}} title="Filters" closeLabel="Close drawer">
          Body
        </Drawer>
      </>,
    );

    // Only the glyph is drawn otherwise, and forced colors show no hover fill either.
    expect(
      ['Dismiss alert', 'Dismiss toast', 'Close dialog', 'Close drawer'].map((name) => {
        // style-check keep: read twice for the style and the width.
        const style = getComputedStyle(
          page.getByRole('button', { name, includeHidden: true }).element(),
        );
        return `${name} ${style.borderStyle} ${style.borderWidth}`;
      }),
    ).toEqual([
      'Dismiss alert solid 1px',
      'Dismiss toast solid 1px',
      'Close dialog solid 1px',
      'Close drawer solid 1px',
    ]);
  });

  it('fills the current page link and rings it on keyboard focus', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Pagination page={1} pageCount={3} href={(number) => `#page-${number}`} />
        {/* Resolves the Highlight system color of the emulated palette. */}
        <span data-testid="highlight" style={{ color: 'Highlight' }} />
      </>,
    );
    // style-check keep: compared four times.
    const highlight = getComputedStyle(page.getByTestId('highlight').element()).color;
    // style-check keep: read at rest and again after Tab.
    const current = page.getByRole('link', { name: 'Page 1' }).element();
    expect(getComputedStyle(current).backgroundColor).toBe(highlight);
    expect(getComputedStyle(current).outlineWidth).toBe('0px');

    await userEvent.tab();
    expect(document.activeElement).toBe(current);
    expect(getComputedStyle(current).backgroundColor).toBe(highlight);
    expect(getComputedStyle(current).outlineWidth).toBe('2px');
    expect(getComputedStyle(current).outlineStyle).toBe('solid');
    expect(getComputedStyle(current).outlineOffset).toBe('2px');
    // Same ring color as the other links, which forced colors repaint to Highlight.
    expect(getComputedStyle(current).outlineColor).toBe(highlight);
  });

  it('keeps the current page filled while another page link has focus', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Pagination page={1} pageCount={3} href={(number) => `#page-${number}`} />
        <span data-testid="highlight" style={{ color: 'Highlight' }} />
      </>,
    );
    // style-check keep: compared three times.
    const highlight = getComputedStyle(page.getByTestId('highlight').element()).color;
    // style-check keep: checked three times.
    const second = page.getByRole('link', { name: 'Page 2' }).element();

    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement).toBe(second);
    expect(getComputedStyle(page.getByRole('link', { name: 'Page 1' }).element())).toMatchObject({
      backgroundColor: highlight,
      outlineWidth: '0px',
    });
    expect(getComputedStyle(second).backgroundColor).not.toBe(highlight);
    expect(getComputedStyle(second)).toMatchObject({
      outlineWidth: '2px',
      outlineStyle: 'solid',
      outlineOffset: '2px',
      outlineColor: highlight,
    });
  });

  it('draws the Switch with system colors and keeps the track border', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Switch label="Off" />
        <Switch label="On" defaultChecked />
        {/* System colors compute to the active palette, so compare against spans painted with them. */}
        {['Canvas', 'CanvasText', 'Highlight', 'HighlightText'].map((keyword) => (
          <span key={keyword} data-testid={keyword} style={{ backgroundColor: keyword }} />
        ))}
      </>,
    );
    const systemColor = (keyword: string) =>
      getComputedStyle(page.getByTestId(keyword).element()).backgroundColor;
    // Distinct pairs, so a palette that forced every fill to Canvas can't pass below. HighlightText
    // can equal Canvas, so it's checked against Highlight only.
    expect(new Set(['Canvas', 'CanvasText', 'Highlight'].map(systemColor)).size).toBe(3);
    expect(systemColor('HighlightText')).not.toBe(systemColor('Highlight'));

    expect(
      ['Off', 'On'].map((name) => {
        const track = page.getByRole('switch', { name }).element().nextElementSibling;
        // style-check keep: the null check narrows thumb for TypeScript, which an inline optional chain can't.
        const thumb = track?.firstElementChild;
        if (!track || !thumb) throw new Error('The switch track and thumb did not render');
        return {
          track: getComputedStyle(track).backgroundColor,
          border: `${getComputedStyle(track).borderTopStyle} ${getComputedStyle(track).borderTopWidth}`,
          thumb: getComputedStyle(thumb).backgroundColor,
        };
      }),
    ).toEqual([
      { track: systemColor('Canvas'), border: 'solid 1px', thumb: systemColor('CanvasText') },
      { track: systemColor('Highlight'), border: 'solid 1px', thumb: systemColor('HighlightText') },
    ]);
  });

  it('draws the checked and indeterminate marks as shapes that differ from their fill', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Checkbox label="Checked" defaultChecked />
        <Checkbox
          label="Indeterminate"
          ref={(input) => {
            if (input) input.indeterminate = true;
          }}
        />
        <RadioGroup legend="Plan" defaultValue="pro">
          <Radio value="pro" label="Pro" />
        </RadioGroup>
      </>,
    );

    for (const control of [
      page.getByRole('checkbox', { name: 'Checked' }).element(),
      page.getByRole('checkbox', { name: 'Indeterminate' }).element(),
      page.getByRole('radio', { name: 'Pro' }).element(),
    ]) {
      // as: the input is clipped to 1px and always renders the drawn indicator after it.
      const indicator = control.nextElementSibling as Element;
      const mark = getComputedStyle(indicator, '::after');
      // A text glyph gets a Canvas backplate over the fill, which hid it (MAV-465).
      expect(['none', '""']).toContain(mark.content);
      expect(parseFloat(mark.width)).toBeGreaterThan(0);
      expect(parseFloat(mark.height)).toBeGreaterThan(0);
      expect(mark.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(mark.backgroundColor).not.toBe(getComputedStyle(indicator).backgroundColor);
    }
  });

  it('keeps the edge of an invalid Checkbox visible', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Checkbox label="Accept terms" invalid />
        <span data-testid="canvas" style={{ backgroundColor: 'Canvas' }} />
      </>,
    );
    // as: the input is clipped to 1px and always renders the drawn box after it.
    const box = page.getByRole('checkbox', { name: 'Accept terms' }).element()
      .nextElementSibling as Element;
    expect(getComputedStyle(box)).toMatchObject({ borderTopStyle: 'solid', borderTopWidth: '2px' });
    expect(getComputedStyle(box).borderTopColor).not.toBe(
      getComputedStyle(page.getByTestId('canvas').element()).backgroundColor,
    );
  });

  it('gives Select its native arrow back, which the dropped gradients drew', async () => {
    render(
      <Select label="Fruit">
        <option>Apple</option>
      </Select>,
    );
    expect(getComputedStyle(page.getByLabelText('Fruit').element()).appearance).toBe('none');

    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    expect(getComputedStyle(page.getByLabelText('Fruit').element()).appearance).toBe('auto');
  });

  it('outlines the open tooltip with a system-color border on the system background', async () => {
    await commands.emulateForcedColors('active');
    onTestFinished(() => commands.emulateForcedColors(''));
    render(
      <>
        <Tooltip content="Short glossary hint." defaultOpen>
          <Button>Save</Button>
        </Tooltip>
        {/* Resolves the CanvasText and Canvas system colors of the emulated palette. */}
        <span data-testid="system" style={{ color: 'CanvasText', backgroundColor: 'Canvas' }} />
      </>,
    );

    await expect.element(page.getByRole('tooltip')).toBeVisible();
    expect(getComputedStyle(page.getByRole('tooltip').element())).toMatchObject({
      borderTopWidth: '1px',
      borderTopStyle: 'solid',
      borderTopColor: getComputedStyle(page.getByTestId('system').element()).color,
      color: getComputedStyle(page.getByTestId('system').element()).color,
      backgroundColor: getComputedStyle(page.getByTestId('system').element()).backgroundColor,
    });
  });
});

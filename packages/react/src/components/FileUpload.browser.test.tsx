import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '@becket-ui/tokens/index.css';

import { Button } from './Button';
import { FileUpload } from './FileUpload';

afterEach(cleanup);

describe('FileUpload', () => {
  it('clears a rejected pick from the input, and puts the same rejection in the alert as a new list', async () => {
    render(<FileUpload label="Document" accept=".pdf" />);
    const input = document.querySelector('input[type="file"]');
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
    // style-check keep: inlining would change behavior: both rounds must pick the same File.
    const image = new File(['png'], 'photo.png', { type: 'image/png' });
    const alert = page.getByRole('alert');

    // The same file picked twice, as the browser does it: a real FileList, then a change event.
    let previous: Element | null = null;
    for (let round = 0; round < 2; round += 1) {
      const transfer = new DataTransfer();
      transfer.items.add(image);
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await expect.poll(() => alert.element().querySelector('ul')).not.toBe(previous);
      await expect.element(alert).toHaveTextContent("photo.png isn't an accepted file type.");
      // The input is empty again, so picking the same file fires a change event.
      expect(input.files).toHaveLength(0);
      previous = alert.element().querySelector('ul');
    }
  });

  it('marks only the rejected file, below the helper text, and leaves the zone and input valid', async () => {
    render(<FileUpload label="Document" helperText="PDF only." accept=".pdf" multiple />);
    const input = document.querySelector('input[type="file"]');
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
    const zone = page.getByRole('group').element();
    // style-check keep: inlining would change behavior: it has to be read before the pick.
    const validBorder = getComputedStyle(zone).borderColor;
    const transfer = new DataTransfer();
    transfer.items.add(new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf' }));
    transfer.items.add(new File(['png'], 'photo.png', { type: 'image/png' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    const alert = page.getByRole('alert');
    await expect.element(alert).toHaveTextContent("photo.png isn't an accepted file type.");
    // Accepted in the same pick, so already listed once the rejection shows.
    expect(page.getByRole('list', { name: 'Selected files' }).element().textContent).toContain(
      'report.pdf',
    );
    expect(getComputedStyle(zone).borderColor).toBe(validBorder);
    await expect
      .element(page.getByLabelText('Document', { exact: true }))
      .not.toHaveAttribute('aria-invalid');
    expect(alert.element().querySelector('li svg')?.getBoundingClientRect().width).toBeGreaterThan(
      0,
    );
    expect(
      page.getByText('PDF only.').element().getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(alert.element().getBoundingClientRect().top);
  });

  it('draws the danger edge when the app sets invalid', () => {
    const { unmount } = render(<FileUpload label="Document" helperText="PDF only." />);
    // style-check keep: inlining would change behavior: it has to be read before the unmount.
    const validBorder = getComputedStyle(page.getByRole('group').element()).borderColor;
    unmount();
    render(<FileUpload label="Document" helperText="PDF only." invalid />);
    expect(getComputedStyle(page.getByRole('group').element()).borderColor).not.toBe(validBorder);
  });

  it.each(['dark', 'light'])(
    'fills the picker button on hover as an outline Button does (%s)',
    async (theme) => {
      render(
        <div data-theme={theme}>
          <FileUpload label="Document" />
          <Button variant="outline">Save</Button>
        </div>,
      );
      // The visible button is the input's second label.
      const trigger = page.getByText('Choose file', { exact: true });
      const button = page.getByRole('button', { name: 'Save' });
      await userEvent.hover(trigger);
      // style-check keep: inlining would change behavior: read before the pointer moves to the Button.
      const triggerFill = [
        getComputedStyle(trigger.element()).backgroundColor,
        getComputedStyle(trigger.element()).color,
      ].join(' ');
      await userEvent.hover(button);
      // Button animates its fill for 0.2s; the trigger doesn't.
      await expect
        .poll(() =>
          [
            getComputedStyle(button.element()).backgroundColor,
            getComputedStyle(button.element()).color,
          ].join(' '),
        )
        .toBe(triggerFill);
      expect(triggerFill).not.toBe(
        [
          getComputedStyle(trigger.element()).backgroundColor,
          getComputedStyle(trigger.element()).color,
        ].join(' '),
      );
    },
  );
});

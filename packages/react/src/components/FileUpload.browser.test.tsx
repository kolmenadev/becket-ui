import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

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
});

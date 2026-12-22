import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '@becket-ui/tokens/index.css';

import { Combobox } from './Combobox';
import { TextField } from './TextField';
import { Textarea } from './Textarea';

afterEach(cleanup);

describe('read-only fields', () => {
  it.each(['dark', 'light'])(
    'fill and outline differ from an editable field, and the value keeps the text color (%s)',
    (theme) => {
      render(
        <div data-theme={theme}>
          <TextField label="Editable name" defaultValue="Ada" />
          <TextField label="Read-only name" defaultValue="Ada" readOnly />
          <Textarea label="Editable note" defaultValue="Ada" />
          <Textarea label="Read-only note" defaultValue="Ada" readOnly />
          <Combobox label="Editable country" defaultValue={{ value: 'JP', label: 'Japan' }} />
          <Combobox
            label="Read-only country"
            defaultValue={{ value: 'JP', label: 'Japan' }}
            readOnly
          />
        </div>,
      );

      // as const: getByRole takes only ARIA role literals. The label alone also names Combobox's
      // listbox.
      for (const [role, name] of [
        ['textbox', 'name'],
        ['textbox', 'note'],
        ['combobox', 'country'],
      ] as const) {
        // style-check keep: compared three times.
        const editable = getComputedStyle(
          page.getByRole(role, { name: `Editable ${name}` }).element(),
        );
        // style-check keep: compared three times.
        const readOnly = getComputedStyle(
          page.getByRole(role, { name: `Read-only ${name}` }).element(),
        );
        expect(readOnly.backgroundColor).not.toBe(editable.backgroundColor);
        expect(readOnly.borderColor).not.toBe(editable.borderColor);
        expect(readOnly.color).toBe(editable.color);
      }
    },
  );

  it('rings a read-only field on keyboard focus, as an editable one', async () => {
    render(
      <>
        <TextField label="Name" defaultValue="Ada" readOnly />
        <Textarea label="Note" defaultValue="Ada" readOnly />
        <Combobox label="Country" defaultValue={{ value: 'JP', label: 'Japan' }} readOnly />
      </>,
    );

    for (const field of [
      page.getByRole('textbox', { name: 'Name' }).element(),
      page.getByRole('textbox', { name: 'Note' }).element(),
      page.getByRole('combobox', { name: 'Country' }).element(),
    ]) {
      await userEvent.tab();
      expect(document.activeElement).toBe(field);
      // The fields animate the width, so wait for it to settle.
      await expect.poll(() => getComputedStyle(field).outlineWidth).toBe('2px');
      expect(getComputedStyle(field).outlineStyle).toBe('solid');
    }
  });
});

// @vitest-environment node
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Field, FieldHelper, FieldInput, FieldLabel, FieldSelect, FieldTextarea } from './Field';
import { Select } from './Select';
import { Textarea } from './Textarea';
import { TextField } from './TextField';

// renderToString runs no effects, so what it writes is what a page shows before, or without, JS.
function describedBy(element: ReactElement, control: 'input' | 'select' | 'textarea') {
  const html = renderToString(element);
  return { html, ids: html.match(new RegExp(`<${control}[^>]*aria-describedby="([^"]*)"`))?.[1] };
}

describe('Field server HTML', () => {
  it('links helperText to the input', () => {
    const { html, ids } = describedBy(<TextField label="Email" helperText="We never share it" />, 'input');
    expect(ids).toMatch(/-helper$/);
    expect(html).toContain(`id="${ids}"`);
    expect(html).toMatch(new RegExp(`id="${ids}"[^>]*>We never share it<`));
  });

  it('links helperText shown as the error when invalid', () => {
    const { html, ids } = describedBy(<TextField label="Email" invalid helperText="Required" />, 'input');
    expect(ids).toMatch(/-error$/);
    expect(html).toMatch(new RegExp(`id="${ids}" role="alert"`));
  });

  it('lists the error before the helper', () => {
    const { ids } = describedBy(
      <TextField label="Email" invalid helperText="Hint" errorText="Required" />,
      'input',
    );
    expect(ids?.split(' ').map((id) => id.replace(/.*-/, ''))).toEqual(['error', 'helper']);
  });

  it('writes no aria-describedby without a helper', () => {
    expect(describedBy(<TextField label="Email" />, 'input').ids).toBeUndefined();
  });

  it.each([
    [
      'FieldInput',
      'input',
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldInput />
        <FieldHelper>Hint</FieldHelper>
      </Field>,
    ],
    [
      'FieldSelect',
      'select',
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldSelect>
          <option>One</option>
        </FieldSelect>
        <FieldHelper>Hint</FieldHelper>
      </Field>,
    ],
    [
      'FieldTextarea',
      'textarea',
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldTextarea />
        <FieldHelper>Hint</FieldHelper>
      </Field>,
    ],
    [
      'Select',
      'select',
      <Select label="Name" helperText="Hint">
        <option>One</option>
      </Select>,
    ],
    ['Textarea', 'textarea', <Textarea label="Name" helperText="Hint" />],
    // as const: each row stays a [name, control, element] tuple, so `control` keeps its literal type for describedBy.
  ] as const)('links a direct helper in %s', (_, control, element) => {
    const { html, ids } = describedBy(element, control);
    expect(ids).toMatch(/-helper$/);
    expect(html).toMatch(new RegExp(`id="${ids}"[^>]*>Hint<`));
  });
});

import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Field, FieldControl, FieldError, FieldHelper, FieldInput, FieldLabel } from './Field';
import { Radio, RadioGroup } from './Radio';
import { TextField } from './TextField';

describe('Field describedBy', () => {
  it('still links a FieldHelper nested below a direct child', () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldInput />
        <div>
          <FieldHelper>Hint</FieldHelper>
        </div>
      </Field>,
    );
    expect(
      // `as string`: getElementById takes a string, and a missing attribute makes textContent undefined, failing the assertion.
      document.getElementById(screen.getByLabelText('Name').getAttribute('aria-describedby') as string)
        ?.textContent,
    ).toBe('Hint');
  });

  it.each([
    ['a helper', <TextField label="Email" helperText="We never share it" />],
    ['an error', <TextField label="Email" invalid helperText="Hint" errorText="Required" />],
    ['no helper', <TextField label="Email" />],
    [
      'a FieldHelper child',
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldInput />
        <FieldHelper>Hint</FieldHelper>
      </Field>,
    ],
  ])('hydrates the server HTML of a field with %s without a mismatch', async (_, element) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(element);
    render(element, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    await assertNoAxeViolations(container);
  });

  it('omits aria-describedby when TextField has no helper', () => {
    render(<TextField label="Offset" />);
    expect(screen.getByLabelText('Offset').getAttribute('aria-describedby')).toBeNull();
  });

  it('points at FieldHelper when valid with helperText', () => {
    render(<TextField label="Offset" helperText="Optional hint" />);
    const describedBy = screen.getByLabelText('Offset').getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    // `as string`: getElementById takes a string, and the assertion above fails on a missing attribute.
    expect(document.getElementById(describedBy as string)?.textContent).toBe('Optional hint');
  });

  it('points at FieldError when invalid with helperText', () => {
    render(<TextField label="Email" invalid helperText="Enter a valid email address" />);
    const describedBy = screen.getByLabelText('Email').getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    // `as string`: same as above.
    const node = document.getElementById(describedBy as string);
    expect(node?.getAttribute('role')).toBe('alert');
    expect(node?.textContent).toBe('Enter a valid email address');
  });

  it('does not give RadioGroup a dangling describedBy', () => {
    render(
      <Field>
        <RadioGroup legend="Side">
          <Radio value="yes" label="Yes" />
        </RadioGroup>
      </Field>,
    );
    expect(screen.getByRole('group', { name: 'Side' }).getAttribute('aria-describedby')).toBeNull();
  });
});

describe('Field error messages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('warns once in development when an invalid field has no message', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // In development, StrictMode runs effects twice on mount; the warning must still fire once.
    render(
      <StrictMode>
        <TextField label="Email" invalid />
      </StrictMode>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('invalid field has no error message');
  });

  it('does not warn when an invalid field has a message', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<TextField label="Email" invalid helperText="Enter a valid email address" />);
    render(
      <Field invalid>
        <FieldLabel>Name</FieldLabel>
        <FieldInput />
        <FieldError>Enter your name</FieldError>
      </Field>,
    );
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('shows helper and error together, error first in aria-describedby', () => {
    render(<TextField label="Email" invalid helperText="Hint" errorText="Required" />);
    const helper = screen.getByText('Hint');
    expect(helper.getAttribute('role')).toBeNull();
    expect(screen.getByRole('alert').textContent).toBe('Required');
    expect(screen.getByLabelText('Email').getAttribute('aria-describedby')).toBe(
      `${screen.getByRole('alert').id} ${helper.id}`,
    );
  });

  it('keeps helperText as the only alert when invalid without errorText', () => {
    render(<TextField label="Email" invalid helperText="Required" />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert').textContent).toBe('Required');
    expect(screen.getByLabelText('Email').getAttribute('aria-describedby')).toBe(
      screen.getByRole('alert').id,
    );
  });

  it('shows only the hint when errorText is given but the field is valid', () => {
    render(<TextField label="Email" helperText="Hint" errorText="Required" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Required')).toBeNull();
    expect(screen.getByText('Hint')).toBeTruthy();
  });

  it('marks FieldError with a hidden glyph and keeps the message as its text', () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <FieldInput />
        <FieldHelper>Work address</FieldHelper>
        <FieldError>Enter a valid email address</FieldError>
      </Field>,
    );
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Enter a valid email address');
    expect(alert.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
  });

  it('renders dangerouslySetInnerHTML as the FieldError message, after the glyph', () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <FieldInput />
        <FieldError dangerouslySetInnerHTML={{ __html: 'Enter a <strong>valid</strong> email' }} />
      </Field>,
    );
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Enter a valid email');
    expect(alert.querySelector('strong')?.textContent).toBe('valid');
    expect(alert.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
  });

  it('keeps helperText as the alert when errorText is false', () => {
    render(<TextField label="Email" invalid helperText="Required" errorText={false} />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert').textContent).toBe('Required');
  });

  it('renders an invalid field without throwing when process is undefined', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Unbundled ESM in a browser has no process; stub it away for this render only.
    vi.stubGlobal('process', undefined);
    try {
      render(<TextField label="Email" invalid />);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(screen.getByRole('textbox', { name: 'Email' })).toBeTruthy();
  });

  it('treats helperText={false} as no message: no alert, and the dev warning fires', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<TextField label="Email" invalid helperText={false} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(
      screen.getByRole('textbox', { name: 'Email' }).getAttribute('aria-describedby'),
    ).toBeNull();
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

describe('FieldControl', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders like FieldInput and warns once', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <>
        <Field>
          <FieldLabel>Old</FieldLabel>
          <FieldControl />
        </Field>
        <Field>
          <FieldLabel>Again</FieldLabel>
          <FieldControl />
        </Field>
        <Field>
          <FieldLabel>New</FieldLabel>
          <FieldInput />
        </Field>
      </>,
    );
    expect(screen.getByLabelText('Old').className).toBe(screen.getByLabelText('New').className);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Removed in 1.0'));
  });
});

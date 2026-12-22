import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('gets its accessible name from the label', async () => {
    render(<Checkbox label="Accept terms" />);
    expect(screen.getByRole('checkbox', { name: 'Accept terms' })).toBeTruthy();
    await assertNoAxeViolations(
      screen.getByRole('checkbox', { name: 'Accept terms' }).parentElement ?? document.body,
    );
  });

  it('names the checkbox from the label only and describes it with the description', async () => {
    render(<Checkbox label="Accept terms" description="You can unsubscribe anytime." />);
    const checkbox = screen.getByRole('checkbox', { name: 'Accept terms' });
    // `as string`: getElementById takes a string, and a missing attribute fails the assertion anyway.
    expect(
      document.getElementById(checkbox.getAttribute('aria-describedby') as string)?.textContent,
    ).toBe('You can unsubscribe anytime.');
    await userEvent.click(screen.getByText('You can unsubscribe anytime.'));
    expect(checkbox).toHaveProperty('checked', true);
  });

  it('keeps a consumer aria-label as the name, and merges a consumer aria-labelledby', () => {
    const { rerender } = render(<Checkbox label="Visible" aria-label="Spoken" />);
    expect(screen.getByRole('checkbox', { name: 'Spoken' }).hasAttribute('aria-labelledby')).toBe(
      false,
    );

    rerender(<Checkbox label="Visible" aria-labelledby="mine" />);
    expect(screen.getByRole('checkbox').getAttribute('aria-labelledby')?.split(' ')).toHaveLength(
      2,
    );
  });

  it('is skipped by tab and a click does not check it when disabled', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Checkbox label="Accept terms" disabled />
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
    await user.click(screen.getByRole('checkbox', { name: 'Accept terms' }));
    expect(screen.getByRole('checkbox', { name: 'Accept terms' })).toHaveProperty('checked', false);
    await assertNoAxeViolations(
      screen.getByRole('checkbox', { name: 'Accept terms' }).parentElement ?? document.body,
    );
  });

  it('forwards required to the input', () => {
    render(<Checkbox label="Accept terms" required />);
    expect(screen.getByRole('checkbox', { name: 'Accept terms' })).toHaveProperty('required', true);
  });

  it('submits its name and value when checked', async () => {
    const user = userEvent.setup();
    render(
      <form
        aria-label="Terms"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <Checkbox label="Accept terms" name="terms" value="yes" />
        <button type="submit">Send</button>
      </form>,
    );

    await user.click(screen.getByRole('checkbox', { name: 'Accept terms' }));
    expect(screen.getByRole('checkbox', { name: 'Accept terms' })).toHaveProperty('checked', true);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    const form = screen.getByRole('form', { name: 'Terms' });
    if (!(form instanceof HTMLFormElement)) {
      throw new Error('Terms is not a form element');
    }
    expect(new FormData(form).get('terms')).toBe('yes');
  });

  it('keeps a consumer aria-describedby next to its own description id', () => {
    render(<Checkbox label="Terms" description="Read them." aria-describedby="mine" />);
    const ids = screen.getByRole('checkbox').getAttribute('aria-describedby')?.split(' ');
    expect(ids).toHaveLength(2);
    expect(ids).toContain('mine');
  });

  it('marks the box invalid without an error message', async () => {
    render(<Checkbox label="Accept terms" invalid />);
    expect(
      screen.getByRole('checkbox', { name: 'Accept terms' }).getAttribute('aria-invalid'),
    ).toBe('true');
    await assertNoAxeViolations(
      screen.getByRole('checkbox', { name: 'Accept terms' }).parentElement ?? document.body,
    );
  });

  it('describes the box with the description and then errorText, which implies invalid', async () => {
    render(
      <Checkbox
        label="Accept terms"
        description="You can unsubscribe anytime."
        errorText="Accept the terms to continue."
      />,
    );
    const checkbox = screen.getByRole('checkbox', { name: 'Accept terms' });
    expect(checkbox.getAttribute('aria-invalid')).toBe('true');
    expect(
      checkbox
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent),
    ).toEqual(['You can unsubscribe anytime.', 'Accept the terms to continue.']);
    // The warning glyph marks the error without color, as in FieldError.
    expect(screen.getByRole('alert').querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toBe('Accept the terms to continue.');
    await assertNoAxeViolations(checkbox.parentElement ?? document.body);
  });

  it.each([
    [
      'invalid and aria-invalid={false}',
      <Checkbox label="Accept terms" invalid aria-invalid={false} />,
    ],
    [
      'invalid and aria-invalid={undefined}',
      <Checkbox label="Accept terms" invalid aria-invalid={undefined} />,
    ],
    [
      'errorText and aria-invalid={false}',
      <Checkbox label="Accept terms" errorText="Accept the terms." aria-invalid={false} />,
    ],
    ['only aria-invalid', <Checkbox label="Accept terms" aria-invalid />],
  ])('stays invalid with %s', (_, checkbox) => {
    render(checkbox);
    expect(screen.getByRole('checkbox').getAttribute('aria-invalid')).toBe('true');
  });

  it('renders no error and stays valid when errorText is false or empty', () => {
    const { rerender } = render(<Checkbox label="Accept terms" errorText={false} />);
    expect(screen.getByRole('checkbox').hasAttribute('aria-invalid')).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();

    rerender(<Checkbox label="Accept terms" errorText="" />);
    expect(screen.getByRole('checkbox').hasAttribute('aria-invalid')).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

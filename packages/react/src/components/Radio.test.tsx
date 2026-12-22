import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Field, FieldError, FieldHelper } from './Field';
import { Radio, RadioGroup } from './Radio';

describe('Radio', () => {
  it('gets each accessible name from the label', async () => {
    render(
      <RadioGroup legend="Plan" name="plan">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    expect(screen.getByRole('group', { name: 'Plan' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Free' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Pro' })).toBeTruthy();
    await assertNoAxeViolations(screen.getByRole('group', { name: 'Plan' }));
  });

  it('shares one name and checks the radio that is clicked', async () => {
    // jsdom leaves the checked radio in place on ArrowDown: window.CSS is missing, so user-event's
    // walk throws, and a native keydown does not move the selection either.
    render(
      <RadioGroup legend="Plan" name="plan" defaultValue="free">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Free' }).getAttribute('name')).toBe('plan');
    expect(screen.getByRole('radio', { name: 'Pro' }).getAttribute('name')).toBe('plan');
    expect(screen.getByRole('radio', { name: 'Free' })).toHaveProperty('checked', true);
    await userEvent.setup().click(screen.getByRole('radio', { name: 'Pro' }));
    expect(screen.getByRole('radio', { name: 'Pro' })).toHaveProperty('checked', true);
    expect(screen.getByRole('radio', { name: 'Free' })).toHaveProperty('checked', false);
  });

  it('sets aria-invalid on the group and each radio when invalid', async () => {
    render(
      <RadioGroup legend="Plan" name="plan" invalid>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    expect(screen.getByRole('group', { name: 'Plan' }).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Free' }).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Pro' }).getAttribute('aria-invalid')).toBe('true');
    await assertNoAxeViolations(screen.getByRole('group', { name: 'Plan' }));
  });

  it('describes the group with helperText then errorText, and errorText makes it invalid', async () => {
    render(
      <RadioGroup legend="Plan" helperText="You can change it later." errorText="Pick a plan.">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    const group = screen.getByRole('group', { name: 'Plan' });
    expect(
      group
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent),
    ).toEqual(['You can change it later.', 'Pick a plan.']);
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Free' }).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toBe('Pick a plan.');
    await assertNoAxeViolations(group);
  });

  it.each([false, ''])('counts errorText={%j} as no error', (errorText) => {
    render(
      <RadioGroup legend="Plan" errorText={errorText}>
        <Radio value="free" label="Free" />
      </RadioGroup>,
    );
    expect(screen.getByRole('group', { name: 'Plan' }).hasAttribute('aria-invalid')).toBe(false);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps working inside a Field with a FieldError', async () => {
    render(
      <Field invalid>
        <RadioGroup legend="Plan">
          <Radio value="free" label="Free" />
        </RadioGroup>
        <FieldError>Pick a plan.</FieldError>
      </Field>,
    );
    const group = screen.getByRole('group', { name: 'Plan' });
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(
      group
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent),
    ).toEqual(['Pick a plan.']);
    await assertNoAxeViolations(group);
  });

  it('describes the error once inside an invalid Field, without the missing-message warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field invalid>
        <RadioGroup legend="Plan" errorText="Pick a plan.">
          <Radio value="free" label="Free" />
        </RadioGroup>
      </Field>,
    );
    expect(
      screen
        .getByRole('group', { name: 'Plan' })
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent),
    ).toEqual(['Pick a plan.']);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('gives its own messages their own ids next to a FieldHelper and a FieldError', () => {
    render(
      <Field invalid>
        <RadioGroup legend="Plan" helperText="You can change it later." errorText="Pick a plan.">
          <Radio value="free" label="Free" />
        </RadioGroup>
        <FieldHelper>Billed monthly.</FieldHelper>
        <FieldError>Your trial has ended.</FieldError>
      </Field>,
    );
    const ids =
      screen.getByRole('group', { name: 'Plan' }).getAttribute('aria-describedby')?.split(' ') ??
      [];
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'Your trial has ended.',
      'Billed monthly.',
      'You can change it later.',
      'Pick a plan.',
    ]);
    expect(ids.every((id) => document.querySelectorAll(`[id="${id}"]`).length === 1)).toBe(true);
  });

  it('gives its error its own id next to a FieldError in a Field that is not invalid', () => {
    render(
      <Field>
        <RadioGroup legend="Plan" errorText="Pick a plan.">
          <Radio value="free" label="Free" />
        </RadioGroup>
        <FieldError>Your trial has ended.</FieldError>
      </Field>,
    );
    expect(
      document.getElementById(
        screen.getByRole('group', { name: 'Plan' }).getAttribute('aria-describedby') ?? '',
      )?.textContent,
    ).toBe('Pick a plan.');
    expect(
      [...document.querySelectorAll('[id]')].every(
        (element, _, all) => all.filter((each) => each.id === element.id).length === 1,
      ),
    ).toBe(true);
  });

  it('is skipped by tab and a click does not change the selection when disabled', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <RadioGroup legend="Plan" name="plan" disabled defaultValue="free">
          <Radio value="free" label="Free" />
          <Radio value="pro" label="Pro" />
        </RadioGroup>
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
    await user.click(screen.getByRole('radio', { name: 'Pro' }));
    expect(screen.getByRole('radio', { name: 'Free' })).toHaveProperty('checked', true);
    expect(screen.getByRole('radio', { name: 'Pro' })).toHaveProperty('checked', false);
    await assertNoAxeViolations(screen.getByRole('group', { name: 'Plan' }));
  });

  it('forwards required to the radio', () => {
    render(
      <RadioGroup legend="Plan" name="plan">
        <Radio value="free" label="Free" required />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Free' })).toHaveProperty('required', true);
  });

  it('submits the selected name and value', async () => {
    render(
      <form
        aria-label="Billing"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <RadioGroup legend="Billing" name="billing" defaultValue="yearly">
          <Radio value="monthly" label="Monthly" />
          <Radio value="yearly" label="Yearly" />
        </RadioGroup>
        <button type="submit">Send</button>
      </form>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'Send' }));
    const form = screen.getByRole('form', { name: 'Billing' });
    if (!(form instanceof HTMLFormElement)) {
      throw new Error('Billing is not a form element');
    }
    expect(new FormData(form).get('billing')).toBe('yearly');
  });

  it('names a radio from its label only and describes it with the description', () => {
    render(
      <RadioGroup legend="Plan" defaultValue="monthly">
        <Radio value="monthly" label="Monthly" description="Pay each month." />
      </RadioGroup>,
    );
    // `as string`: getElementById takes a string, and a missing attribute fails the assertion anyway.
    expect(
      document.getElementById(
        screen.getByRole('radio', { name: 'Monthly' }).getAttribute('aria-describedby') as string,
      )?.textContent,
    ).toBe('Pay each month.');
  });

  it("keeps a consumer aria-describedby next to a radio's own description id", () => {
    render(
      <RadioGroup legend="Billing">
        <Radio
          value="monthly"
          label="Monthly"
          description="Pay each month."
          aria-describedby="mine"
        />
      </RadioGroup>,
    );
    const ids = screen.getByRole('radio').getAttribute('aria-describedby')?.split(' ');
    expect(ids).toHaveLength(2);
    expect(ids).toContain('mine');
  });
});

// The server HTML is set as innerHTML and never hydrated, so these forms are what a page submits with JS off.
function submitWithoutJS(group: ReactElement) {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(<form>{group}</form>);
  // `as HTMLFormElement`: renderToString wrote the form above, so the selector always matches.
  const form = container.querySelector('form') as HTMLFormElement;
  // style-check keep: evaluation order; the form is read before the container is removed below.
  const result = {
    data: new FormData(form),
    names: [...form.querySelectorAll('input')].map((input) => input.name),
    checked: [...form.querySelectorAll('input:checked')].map((input) =>
      input.getAttribute('value'),
    ),
    disabled: [...form.querySelectorAll('input')].map((input) => input.hasAttribute('disabled')),
  };
  container.remove();
  return result;
}

describe('Radio server HTML without JS', () => {
  it('submits the defaultValue', () => {
    const { data } = submitWithoutJS(
      <RadioGroup legend="Plan" name="plan" defaultValue="pro">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
        <Radio value="team" label="Team" />
      </RadioGroup>,
    );
    expect(data.get('plan')).toBe('pro');
  });

  it('submits a controlled value', () => {
    const { data } = submitWithoutJS(
      <RadioGroup legend="Plan" name="plan" value="team" onValueChange={() => {}}>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
        <Radio value="team" label="Team" />
      </RadioGroup>,
    );
    expect(data.get('plan')).toBe('team');
  });

  it('gives every radio one shared generated name', () => {
    const { names } = submitWithoutJS(
      <RadioGroup legend="Plan">
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    expect(names[0]).not.toBe('');
    expect(new Set(names).size).toBe(1);
  });

  it('submits nothing from a disabled group', () => {
    const { data, names, checked, disabled } = submitWithoutJS(
      <RadioGroup legend="Plan" name="plan" defaultValue="pro" disabled>
        <Radio value="free" label="Free" />
        <Radio value="pro" label="Pro" />
      </RadioGroup>,
    );
    // Name and checked state are still rendered, so `disabled` is what keeps the value out.
    expect(names).toEqual(['plan', 'plan']);
    expect(checked).toEqual(['pro']);
    expect(disabled).toEqual([true, true]);
    expect(data.has('plan')).toBe(false);
  });
});

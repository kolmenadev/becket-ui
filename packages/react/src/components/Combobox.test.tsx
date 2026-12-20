import { useState } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Combobox, type ComboboxOption } from './Combobox';

const fruits: ComboboxOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'apricot', label: 'Apricot', disabled: true },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
];

const products: ComboboxOption[] = [
  { value: 'BLT-M6', label: 'BLT-M6', description: 'Hex bolt, M6' },
  { value: 'NUT-M6', label: 'NUT-M6', description: 'Hex nut, M6' },
  { value: 'WSH-M6', label: 'WSH-M6', description: 'Flat washer, M6' },
];

function input() {
  return screen.getByRole('combobox', { name: 'Fruit' });
}

function activeOption() {
  const id = input().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
}

function status() {
  return screen.getByRole('status');
}

describe('Combobox', () => {
  it('wires the ARIA 1.2 combobox attributes to its listbox', async () => {
    const { container } = render(
      <Combobox label="Fruit" helperText="Pick one." options={fruits} />,
    );
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().getAttribute('autocomplete')).toBe('off');
    expect(
      document.getElementById(input().getAttribute('aria-controls') ?? '')?.getAttribute('role'),
    ).toBe('listbox');
    expect(screen.getByText('Pick one.').id).toBe(input().getAttribute('aria-describedby'));
    await assertNoAxeViolations(container);
  });

  it('filters as you type, ignoring case and accents', async () => {
    const { container } = render(
      <Combobox label="Fruit" options={[...fruits, { value: 'acai', label: 'Açaí' }]} />,
    );
    await userEvent.setup().type(input(), 'ACA');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Açaí']);
    expect(status().textContent).toBe('1 result');
    await assertNoAxeViolations(container);
  });

  it('moves the active option with the arrows, wrapping and skipping disabled options', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" options={fruits} />);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(activeOption()?.textContent).toBe('Apple');
    expect(activeOption()?.getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Banana');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Apple');
    await user.keyboard('{ArrowUp}');
    expect(activeOption()?.textContent).toBe('Cherry');
    expect(
      screen
        .getAllByRole('option')
        .filter((option) => option.getAttribute('aria-selected') === 'true'),
    ).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Apricot' }).getAttribute('aria-disabled')).toBe(
      'true',
    );
  });

  it('opens from the input with Up on the last option, and with Alt+Down on none', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" options={fruits} />);
    await user.click(input());
    await user.keyboard('{ArrowUp}');
    expect(activeOption()?.textContent).toBe('Cherry');
    await user.keyboard('{Escape}');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(activeOption()).toBeNull();
  });

  it('chooses the active option with Enter and shows its label', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox label="Fruit" name="fruit" options={fruits} onValueChange={onValueChange} />);
    await user.type(input(), 'ban');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith(fruits[2]);
    expect(input()).toHaveProperty('value', 'Banana');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(
      document.querySelector<HTMLInputElement>('input[type="hidden"][name="fruit"]')?.value,
    ).toBe('banana');
    // Reopened on a chosen option, the list isn't filtered by its label, and marks the choice.
    await user.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('chooses with a click without moving focus out of the input', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" options={fruits} />);
    await user.type(input(), 'c');
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    expect(input()).toHaveProperty('value', 'Cherry');
    expect(document.activeElement).toBe(input());
  });

  it('closes on Escape, and a second Escape clears the text and the choice', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        defaultValue={fruits[0]}
        onValueChange={onValueChange}
      />,
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input()).toHaveProperty('value', 'Apple');
    await user.keyboard('{Escape}');
    expect(input()).toHaveProperty('value', '');
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it('sends Home and End to the text, as in the APG editable combobox', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" options={fruits} />);
    await user.type(input(), 'an');
    await user.keyboard('{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Banana');
    await user.keyboard('{Home}');
    expect(activeOption()).toBeNull();
    expect(input()).toHaveProperty('selectionStart', 0);
    await user.keyboard('{ArrowDown}{End}');
    expect(activeOption()).toBeNull();
    expect(input()).toHaveProperty('selectionStart', 2);
  });

  it('closes on Tab, moves on, and puts back the chosen label', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Combobox label="Fruit" options={fruits} defaultValue={fruits[3]} />
        <button type="button">Next</button>
      </>,
    );
    await user.clear(input());
    await user.type(input(), 'ban');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
    expect(input()).toHaveProperty('value', 'Cherry');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('names two-line options with both lines', async () => {
    render(<Combobox label="Fruit" options={products} />);
    await userEvent.setup().type(input(), 'washer');
    // A browser adds the space because the recipe's flex column blockifies both lines; jsdom 28
    // loads no stylesheet, so the spans stay inline and the name has none.
    expect(screen.getByRole('option', { name: /^WSH-M6 ?Flat washer, M6$/ })).toBeTruthy();
  });

  it('shows suggestions in a labelled group above the results', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Combobox
        label="Fruit"
        options={fruits}
        suggestions={fruits.slice(3)}
        labels={{ suggestions: 'Recently used' }}
      />,
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    const [suggested, results] = screen.getAllByRole('group');
    expect(suggested && within(suggested).getAllByRole('option')[0]?.textContent).toBe('Cherry');
    expect(screen.getByRole('group', { name: 'Recently used' })).toBe(suggested);
    expect(screen.getByRole('group', { name: 'Results' })).toBe(results);
    // Cherry appears once, in the suggestions.
    expect(screen.getAllByRole('option', { name: 'Cherry' })).toHaveLength(1);
    expect(activeOption()?.textContent).toBe('Cherry');
    await assertNoAxeViolations(container);
  });

  it('says politely when nothing matches, repeating the query', async () => {
    render(<Combobox label="Fruit" options={fruits} />);
    await userEvent.setup().type(input(), 'Mexco');
    await waitFor(() => expect(status().textContent).toBe('No results for “Mexco”'));
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('announces the no-results message once typing pauses, not on every key', () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    render(<Combobox label="Fruit" options={fruits} />);
    for (const text of ['M', 'Me', 'Mex', 'Mexc', 'Mexco']) {
      fireEvent.change(input(), { target: { value: text } });
      // On screen at once; only the announcement waits.
      expect(screen.getByText(`No results for “${text}”`)).toBeTruthy();
      act(() => vi.advanceTimersByTime(299));
      expect(status().textContent).toBe('');
    }
    act(() => vi.advanceTimersByTime(1));
    expect(status().textContent).toBe('No results for “Mexco”');
  });

  it('announces empty server results when onSearch arrives during the typing pause', async () => {
    const { rerender } = render(<Combobox label="Fruit" options={fruits} />);
    fireEvent.change(input(), { target: { value: 'M' } });
    rerender(<Combobox label="Fruit" searchDelay={0} onSearch={async () => []} />);
    fireEvent.change(input(), { target: { value: 'Mexco' } });
    await waitFor(() => expect(status().textContent).toBe('No results for “Mexco”'));
  });

  it.each([
    { state: 'waiting', searchDelay: 60_000 },
    { state: 'running', searchDelay: 0 },
  ])(
    'filters options again when onSearch goes while a search is $state',
    async ({ searchDelay }) => {
      const onSearch = vi.fn(() => new Promise<never>(() => {}));
      const { rerender } = render(
        <Combobox label="Fruit" searchDelay={searchDelay} onSearch={onSearch} />,
      );
      fireEvent.change(input(), { target: { value: 'b' } });
      if (searchDelay === 0) await waitFor(() => expect(onSearch).toHaveBeenCalled());
      expect(status().textContent).toBe('Searching…');
      rerender(<Combobox label="Fruit" options={fruits} searchDelay={0} />);
      fireEvent.change(input(), { target: { value: 'Mexco' } });
      await waitFor(() => expect(status().textContent).toBe('No results for “Mexco”'));
      expect(screen.queryByText('Searching…')).toBeNull();
    },
  );

  it('drops a failed search when onSearch goes', async () => {
    const { rerender } = render(
      <Combobox label="Fruit" searchDelay={0} onSearch={() => Promise.reject(new Error('down'))} />,
    );
    fireEvent.change(input(), { target: { value: 'b' } });
    await waitFor(() => expect(status().textContent).toBe("Couldn't load results"));
    rerender(<Combobox label="Fruit" options={fruits} searchDelay={0} />);
    fireEvent.change(input(), { target: { value: 'Mexco' } });
    await waitFor(() => expect(status().textContent).toBe('No results for “Mexco”'));
  });

  it("doesn't bring back an earlier query's server results after a local edit", async () => {
    const { rerender } = render(
      <Combobox label="Fruit" searchDelay={0} onSearch={async () => products} />,
    );
    fireEvent.change(input(), { target: { value: 'M6' } });
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    rerender(<Combobox label="Fruit" options={fruits} searchDelay={0} />);
    fireEvent.change(input(), { target: { value: 'ban' } });
    expect(screen.getByRole('option', { name: 'Banana' })).toBeTruthy();
    rerender(<Combobox label="Fruit" searchDelay={0} onSearch={async () => products} />);
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('searches for the current text when onSearch comes back after a local edit', async () => {
    const onSearch = vi.fn(async (query: string) => (query === 'M6' ? products : []));
    const { rerender } = render(
      <Combobox label="Fruit" searchDelay={60_000} onSearch={onSearch} />,
    );
    fireEvent.change(input(), { target: { value: 'M6' } });
    rerender(<Combobox label="Fruit" options={fruits} searchDelay={0} />);
    fireEvent.change(input(), { target: { value: 'M6 ' } });
    await waitFor(() => expect(status().textContent).toBe('No results for “M6”'));
    rerender(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} />);
    expect(status().textContent).toBe('Searching…');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch.mock.calls[0]?.[0]).toBe('M6');
  });

  it('keeps the answer when onSearch goes and comes back without an edit', async () => {
    const onSearch = vi.fn(async () => products);
    const { rerender } = render(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} />);
    fireEvent.change(input(), { target: { value: 'M6' } });
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    rerender(<Combobox label="Fruit" options={fruits} searchDelay={0} />);
    rerender(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} />);
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it("doesn't send the label of a value the app sets while a search waits", () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const onSearch = vi.fn(async () => products);
    const { rerender } = render(
      <Combobox label="Fruit" searchDelay={50} onSearch={onSearch} value={null} />,
    );
    fireEvent.change(input(), { target: { value: 'ban' } });
    rerender(<Combobox label="Fruit" searchDelay={50} onSearch={onSearch} value={fruits[0]} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(onSearch).not.toHaveBeenCalled();
    expect(input()).toHaveProperty('value', fruits[0].label);
    expect(status().textContent).toBe('');
  });

  it.each(['chosen', 'left', 'set by the app', 'under a raised minimum'])(
    'drops the server results once the typed text is %s',
    async (ending) => {
      const onSearch = vi.fn(async () => products);
      const { rerender } = render(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} />);
      if (ending === 'set by the app')
        rerender(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} value={null} />);
      fireEvent.change(input(), { target: { value: 'M6' } });
      await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
      if (ending === 'chosen') fireEvent.click(screen.getByRole('option', { name: /NUT-M6/ }));
      if (ending === 'left') fireEvent.blur(input());
      if (ending === 'set by the app')
        rerender(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} value={fruits[0]} />);
      if (ending === 'under a raised minimum')
        rerender(<Combobox label="Fruit" searchDelay={0} onSearch={onSearch} minQueryLength={3} />);
      fireEvent.keyDown(input(), { key: 'ArrowDown' });
      expect(screen.queryAllByRole('option')).toHaveLength(0);
    },
  );

  it('keeps and searches for the typed text when the app clears the choice on every edit', async () => {
    const onSearch = vi.fn(async () => products);
    // style-check keep: a controlled parent has to be a component to hold the state.
    function ClearedOnEdit() {
      const [fruit, setFruit] = useState<ComboboxOption | null>(fruits[0] ?? null);
      return (
        <Combobox
          label="Fruit"
          searchDelay={0}
          onSearch={onSearch}
          value={fruit}
          onValueChange={setFruit}
          onInputChange={() => setFruit(null)}
        />
      );
    }
    render(<ClearedOnEdit />);
    fireEvent.change(input(), { target: { value: 'Apple M6' } });
    expect(input()).toHaveProperty('value', 'Apple M6');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    expect(onSearch.mock.calls).toEqual([['Apple M6', { signal: expect.any(AbortSignal) }]]);
    fireEvent.blur(input());
    expect(input()).toHaveProperty('value', '');
  });

  it('announces a translated no-results message built from the query', async () => {
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        labels={{ empty: (query) => `Nada para «${query}»` }}
      />,
    );
    await userEvent.setup().type(input(), 'Mexco');
    await waitFor(() => expect(status().textContent).toBe('Nada para «Mexco»'));
  });

  it('debounces onSearch, shows loading, then the server results', async () => {
    const onSearch = vi.fn(async (query: string) =>
      products.filter((product) => product.description?.toLowerCase().includes(query)),
    );
    render(<Combobox label="Fruit" onSearch={onSearch} searchDelay={50} />);
    await userEvent.setup().type(input(), 'nut');
    expect(status().textContent).toBe('Searching…');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch.mock.calls[0]?.[0]).toBe('nut');
    expect(status().textContent).toBe('1 result');
  });

  it('ignores an older answer that arrives after a newer one', async () => {
    const user = userEvent.setup();
    const answers: Record<string, (options: ComboboxOption[]) => void> = {};
    const signals: Record<string, AbortSignal> = {};
    render(
      <Combobox
        label="Fruit"
        searchDelay={0}
        onSearch={(query, { signal }) => {
          signals[query] = signal;
          return new Promise((resolve) => {
            answers[query] = resolve;
          });
        }}
      />,
    );
    await user.type(input(), 'h');
    await waitFor(() => expect(answers.h).toBeTruthy());
    await user.type(input(), 'e');
    await waitFor(() => expect(answers.he).toBeTruthy());
    expect(signals.h?.aborted).toBe(true);
    answers.he?.(products.slice(0, 1));
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    answers.h?.(products);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'BLT-M6Hex bolt, M6',
    ]);
  });

  it('drops a pending search when an option is chosen or the input blurs', async () => {
    const user = userEvent.setup();
    const answers: Record<string, (options: ComboboxOption[]) => void> = {};
    const signals: Record<string, AbortSignal> = {};
    render(
      <Combobox
        label="Fruit"
        searchDelay={0}
        suggestions={[{ value: 'paris', label: 'Paris' }]}
        onSearch={(query, { signal }) => {
          signals[query] = signal;
          return new Promise((resolve) => {
            answers[query] = resolve;
          });
        }}
      />,
    );
    await user.type(input(), 'par');
    await waitFor(() => expect(answers.par).toBeTruthy());
    await user.click(screen.getByRole('option', { name: 'Paris' }));
    expect(signals.par?.aborted).toBe(true);
    answers.par?.(products);
    await new Promise((resolve) => setTimeout(resolve, 10));
    await user.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Paris']);

    await user.clear(input());
    await user.type(input(), 'lon');
    await waitFor(() => expect(answers.lon).toBeTruthy());
    await user.tab();
    expect(signals.lon?.aborted).toBe(true);
  });

  it('clears on the first Escape when the popup is not on screen', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" searchDelay={0} minQueryLength={2} onSearch={async () => []} />);
    await user.type(input(), 'a');
    await user.keyboard('{Escape}');
    expect(input()).toHaveProperty('value', '');
  });

  it('reports a failed search and skips queries under minQueryLength', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn(async () => {
      throw new Error('down');
    });
    render(
      <Combobox
        label="Fruit"
        searchDelay={0}
        minQueryLength={2}
        onSearch={onSearch}
        labels={{ error: 'Search is unavailable' }}
      />,
    );
    await user.type(input(), 'a');
    expect(onSearch).not.toHaveBeenCalled();
    await user.type(input(), 'b');
    await waitFor(() => expect(status().textContent).toBe('Search is unavailable'));
    expect(
      screen.getByText('Search is unavailable', { selector: '[aria-hidden="true"]' }),
    ).toBeTruthy();
  });

  it('says nothing about results before a query reaches minQueryLength', async () => {
    const onSearch = vi.fn(async () => products);
    render(<Combobox label="Fruit" searchDelay={0} minQueryLength={3} onSearch={onSearch} />);
    await userEvent.setup().type(input(), 'ab');
    expect(onSearch).not.toHaveBeenCalled();
    expect(status().textContent).toBe('');
    expect(screen.queryByText(/^No results/)).toBeNull();
  });

  it('still counts the suggestions it shows before a query reaches minQueryLength', async () => {
    const onSearch = vi.fn(async () => products);
    render(
      <Combobox
        label="Fruit"
        searchDelay={0}
        minQueryLength={3}
        onSearch={onSearch}
        suggestions={[fruits[0]]}
      />,
    );
    await userEvent.setup().type(input(), 'ap');
    expect(onSearch).not.toHaveBeenCalled();
    expect(screen.getByRole('option', { name: 'Apple' })).toBeTruthy();
    expect(status().textContent).toBe('1 result');
  });

  it('keeps its value when read-only: no list, no choosing, no clearing', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        defaultValue={fruits[0]}
        onValueChange={onValueChange}
        readOnly
      />,
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{Escape}{Escape}');
    await user.click(screen.getByRole('button', { name: 'Show options', hidden: true }));
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input()).toHaveProperty('value', 'Apple');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('names the listbox from aria-labelledby when there is no label', async () => {
    const { container } = render(
      <>
        <span id="fruit-heading">Fruit</span>
        <Combobox aria-labelledby="fruit-heading" options={fruits} />
      </>,
    );
    await userEvent.setup().type(input(), 'a');
    expect(screen.getByRole('listbox', { name: 'Fruit' })).toBeTruthy();
    await assertNoAxeViolations(container);
  });

  it('can be controlled', async () => {
    // style-check keep: a controlled parent has to be a component to hold the state.
    function Controlled() {
      const [fruit, setFruit] = useState<ComboboxOption | null>(fruits[0] ?? null);
      return (
        <>
          <Combobox label="Fruit" options={fruits} value={fruit} onValueChange={setFruit} />
          <button type="button" onClick={() => setFruit(fruits[3] ?? null)}>
            Pick cherry
          </button>
        </>
      );
    }
    render(<Controlled />);
    expect(input()).toHaveProperty('value', 'Apple');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pick cherry' }));
    expect(input()).toHaveProperty('value', 'Cherry');
  });

  it('is skipped by Tab when disabled, and shows invalid and required', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <button type="button">Before</button>
        <Combobox label="Fruit" options={fruits} disabled />
        <Combobox label="Color" options={fruits} invalid required helperText="Pick a color." />
      </>,
    );
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Color' }));
    const color = screen.getByRole('combobox', { name: 'Color' });
    expect(color.getAttribute('aria-invalid')).toBe('true');
    expect(color).toHaveProperty('required', true);
    expect(screen.getByRole('alert').textContent).toBe('Pick a color.');
    await assertNoAxeViolations(container);
  });

  it('shows options as given with filter={false}, and reports every change of the text', async () => {
    const onInputChange = vi.fn();
    render(
      <Combobox label="Fruit" options={fruits} filter={false} onInputChange={onInputChange} />,
    );
    await userEvent.setup().type(input(), 'ch');
    expect(onInputChange.mock.calls).toEqual([['c'], ['ch']]);
    expect(screen.getAllByRole('option')).toHaveLength(fruits.length);
  });

  it('matches with a filter of your own', async () => {
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        filter={(option, query) => option.label.toLowerCase().startsWith(query.toLowerCase())}
      />,
    );
    await userEvent.setup().type(input(), 'a');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Apple',
      'Apricot',
    ]);
  });

  it('announces the loading message while isLoading', async () => {
    render(
      <Combobox label="Fruit" options={[]} isLoading labels={{ loading: 'Loading fruit…' }} />,
    );
    await userEvent.setup().type(input(), 'a');
    expect(status().textContent).toBe('Loading fruit…');
  });

  it("takes its strings from labels, with a count in the consumer's plural rules", async () => {
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        labels={{
          toggle: 'Mostrar opciones',
          count: (count) =>
            new Intl.PluralRules('es').select(count) === 'one'
              ? `${count} resultado`
              : `${count} resultados`,
        }}
      />,
    );
    const user = userEvent.setup();
    await user.type(input(), 'ch');
    expect(status().textContent).toBe('1 resultado');
    await user.clear(input());
    await user.type(input(), 'a');
    expect(status().textContent).toBe('3 resultados');
    expect(screen.getByRole('button', { name: 'Mostrar opciones' })).toBeTruthy();
  });

  it('drops the active option when new options leave it out, so Enter chooses nothing', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Combobox label="Fruit" options={fruits} filter={false} onValueChange={onValueChange} />,
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Cherry');
    rerender(
      <Combobox
        label="Fruit"
        options={fruits.slice(0, 1)}
        filter={false}
        onValueChange={onValueChange}
      />,
    );
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(input().getAttribute('aria-activedescendant')).toBeNull();
    expect(
      screen
        .getAllByRole('option')
        .filter((option) => option.getAttribute('aria-selected') === 'true'),
    ).toHaveLength(0);
    await user.keyboard('{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the active option on the same option when new options move it', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox label="Fruit" options={fruits} filter={false} />);
    await user.click(input());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Banana');
    rerender(<Combobox label="Fruit" options={fruits.toReversed()} filter={false} />);
    expect(activeOption()?.textContent).toBe('Banana');
    await user.keyboard('{Enter}');
    expect(input()).toHaveProperty('value', 'Banana');
  });

  it('does not choose an active option with Enter once new options disable it', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Combobox label="Fruit" options={fruits} filter={false} onValueChange={onValueChange} />,
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(activeOption()?.textContent).toBe('Apple');
    rerender(
      <Combobox
        label="Fruit"
        options={fruits.map((fruit) =>
          fruit.value === 'apple' ? { ...fruit, disabled: true } : fruit,
        )}
        filter={false}
        onValueChange={onValueChange}
      />,
    );
    expect(input().getAttribute('aria-activedescendant')).toBeNull();
    await user.keyboard('{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('closes the list when it turns read-only or disabled while open', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Combobox label="Fruit" options={fruits} onValueChange={onValueChange} />,
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show options' }));
    expect(screen.getAllByRole('option')).toHaveLength(4);
    rerender(<Combobox label="Fruit" options={fruits} onValueChange={onValueChange} readOnly />);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    rerender(<Combobox label="Fruit" options={fruits} onValueChange={onValueChange} disabled />);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    rerender(<Combobox label="Fruit" options={fruits} onValueChange={onValueChange} />);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('starts again from the first option after turning read-only while open', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Combobox label="Fruit" options={fruits} />);
    await user.click(input());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    rerender(<Combobox label="Fruit" options={fruits} readOnly />);
    rerender(<Combobox label="Fruit" options={fruits} />);
    await user.keyboard('{ArrowDown}');
    expect(input().getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0].id);
  });

  it('drops typed text that was never chosen when it turns disabled', async () => {
    const { rerender } = render(<Combobox label="Fruit" options={fruits} />);
    await userEvent.setup().type(input(), 'ban');
    rerender(<Combobox label="Fruit" options={fruits} disabled />);
    rerender(<Combobox label="Fruit" options={fruits} />);
    expect(input()).toHaveProperty('value', '');
  });

  it('drops a search that was pending when it turned disabled', async () => {
    const answers: ((options: ComboboxOption[]) => void)[] = [];
    const handleSearch = () =>
      new Promise<ComboboxOption[]>((resolve) => {
        answers.push(resolve);
      });
    const { rerender } = render(<Combobox label="Fruit" onSearch={handleSearch} searchDelay={0} />);
    await userEvent.setup().type(input(), 'n');
    await waitFor(() => expect(answers).toHaveLength(1));
    rerender(<Combobox label="Fruit" onSearch={handleSearch} searchDelay={0} disabled />);
    await act(async () => answers[0]?.(products));
    rerender(<Combobox label="Fruit" onSearch={handleSearch} searchDelay={0} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show options' }));
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(status().textContent).not.toBe('Searching…');
  });

  it('opens and closes from the button while focus stays in the input', async () => {
    const user = userEvent.setup();
    render(<Combobox label="Fruit" options={fruits} />);
    const toggle = screen.getByRole('button', { name: 'Show options' });
    await user.click(toggle);
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await user.click(toggle);
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps helperText as the hint and shows errorText as the error', async () => {
    const { container } = render(
      <Combobox
        label="Fruit"
        options={fruits}
        invalid
        helperText="Pick the one you eat most."
        errorText="Choose a fruit."
      />,
    );
    expect(screen.getByText('Pick the one you eat most.')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Choose a fruit.');
    await assertNoAxeViolations(container);
  });

  it('submits the chosen value, not the typed text', async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Order">
        <Combobox label="Fruit" name="fruit" options={fruits} />
      </form>,
    );
    await user.type(input(), 'cher');
    await user.keyboard('{ArrowDown}{Enter}');
    const form = screen.getByRole('form', { name: 'Order' });
    if (!(form instanceof HTMLFormElement)) throw new Error('Order is not a form element');
    expect([...new FormData(form).entries()]).toEqual([['fruit', 'cherry']]);
  });

  it('belongs to the form named by `form`, so its validation and Enter reach it', () => {
    render(
      <>
        <form id="order" aria-label="Order" />
        <Combobox label="Fruit" name="fruit" form="order" required options={fruits} />
      </>,
    );
    expect(input()).toHaveProperty('form', screen.getByRole('form', { name: 'Order' }));
  });

  it('does not submit text that was never chosen: Enter puts the chosen label back', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Combobox label="Fruit" name="fruit" options={fruits} defaultValue={fruits[2]} />
        <button type="submit">Send</button>
      </form>,
    );
    await user.click(input());
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await user.type(input(), '{Control>}a{/Control}Lon');
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(input()).toHaveProperty('value', 'Banana');
    await user.type(input(), '{Control>}a{/Control}{Backspace}');
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(input()).toHaveProperty('value', '');
  });

  it('ignores Enter, Escape and the arrows while an IME is composing', async () => {
    const onValueChange = vi.fn();
    render(
      <Combobox
        label="Fruit"
        options={fruits}
        defaultValue={fruits[0]}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.setup().click(input());
    for (const key of ['ArrowDown', 'Enter', 'Escape']) {
      fireEvent.keyDown(input(), { key, isComposing: true });
    }
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().getAttribute('aria-activedescendant')).toBeNull();
    expect(input()).toHaveProperty('value', 'Apple');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('holds Enter on whitespace-only text, and compares the label as written', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { rerender } = render(
      <form onSubmit={onSubmit}>
        <Combobox label="Fruit" required options={fruits} />
        <button type="submit">Send</button>
      </form>,
    );
    await user.type(input(), '   {Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input()).toHaveProperty('value', '');

    const spaced = { value: 'spaced', label: ' Spaced ' };
    rerender(
      <form onSubmit={onSubmit}>
        <Combobox label="Fruit" options={[spaced]} defaultValue={spaced} key="spaced" />
        <button type="submit">Send</button>
      </form>,
    );
    await user.click(input());
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('ignores the Enter that commits a composition in Safari (keyCode 229, not composing)', async () => {
    const onValueChange = vi.fn();
    render(<Combobox label="Fruit" options={fruits} onValueChange={onValueChange} />);
    await userEvent.setup().type(input(), 'ba');
    fireEvent.keyDown(input(), { key: 'Enter', keyCode: 229, isComposing: false });
    expect(input()).toHaveProperty('value', 'ba');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

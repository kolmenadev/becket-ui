'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from 'react';
import { combobox as comboboxRecipe } from '@becket-ui/tokens/recipes';

import { assignRef } from '../helpers/nativeDialog';
import { Field, FieldInput, FieldLabel, FieldMessages } from './Field';
import { CheckIcon, ChevronDownIcon } from './Glyphs';
import type { TextFieldProps } from './TextField';
import { VisuallyHidden } from './VisuallyHidden';

/** @public */
export type ComboboxOption = {
  /** Submitted with the form and used to tell options apart. */
  value: string;
  /** First line, and the text the input shows once the option is chosen. */
  label: string;
  /** Second line, e.g. a description under a code. Matched by the built-in filter too. */
  description?: string;
  disabled?: boolean;
};

/** @public */
export type ComboboxProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'size' | 'value' | 'defaultValue' | 'onChange' | 'type' | 'role' | 'children'
> &
  Pick<TextFieldProps, 'label' | 'helperText' | 'errorText' | 'size' | 'invalid' | 'fullWidth'> & {
    /** The options. Filtered as the user types, unless `filter={false}`. Ignored when `onSearch` is set: its answers replace them. */
    options?: ComboboxOption[];
    /** A labelled group above the options, e.g. recent or frequent picks. Always filtered locally. */
    suggestions?: ComboboxOption[];
    /** The chosen option (controlled). `null` for none. */
    value?: ComboboxOption | null;
    defaultValue?: ComboboxOption | null;
    onValueChange?: (option: ComboboxOption | null) => void;
    /** Every change of the typed text, e.g. to load `options` yourself (then set `filter={false}`). */
    onInputChange?: (query: string) => void;
    /**
     * Server-side search. Called `searchDelay` ms after typing stops, with a signal that aborts when
     * a newer search starts; an answer to an older query is ignored even if it isn't aborted.
     */
    onSearch?: (query: string, options: { signal: AbortSignal }) => Promise<ComboboxOption[]>;
    /** Debounce for `onSearch` and for announcing that nothing matches, in milliseconds. Default 300. */
    searchDelay?: number;
    /** Shortest query `onSearch` is called with. Default 1. */
    minQueryLength?: number;
    /** Replaces the built-in match (label, description or value contains the text, ignoring case and accents). `false` shows `options` as given. */
    filter?: false | ((option: ComboboxOption, query: string) => boolean);
    /** Shows the loading message, when you load `options` yourself. */
    isLoading?: boolean;
    /** Visible and announced text. Defaults are English. */
    labels?: {
      /** Name of the suggestions group. */
      suggestions?: string;
      /** Name of the options group, shown only next to suggestions. */
      results?: string;
      loading?: string;
      /** Shown when nothing matches, with the text the user typed, so a typo shows. */
      empty?: (query: string) => string;
      /** Shown when `onSearch` rejects. */
      error?: string;
      /** Announced to screen readers as results change; pick the plural with `Intl.PluralRules`. */
      count?: (count: number) => string;
      /** Accessible name of the button that opens the list. */
      toggle?: string;
    };
  };

/**
 * A text input with a list of options to pick from (ARIA 1.2 combobox, list autocomplete with manual selection).
 * Typing filters the list or searches a server; a hidden input submits the chosen option's `value`
 * under `name`.
 * @public
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      label,
      helperText,
      errorText,
      size = 'md',
      invalid = false,
      fullWidth = false,
      options = [],
      suggestions = [],
      value,
      defaultValue = null,
      onValueChange,
      onInputChange,
      onSearch,
      searchDelay = 300,
      minQueryLength = 1,
      filter,
      isLoading = false,
      labels,
      id,
      name,
      form,
      disabled,
      readOnly,
      onKeyDown,
      onBlur,
      ...props
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so `id ?? useId()` isn't allowed.
    const autoID = useId();
    const inputID = id ?? autoID;
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const current = value !== undefined ? value : uncontrolledValue;
    const [query, setQuery] = useState(current?.label ?? '');
    const [isOpen, setIsOpen] = useState(false);
    const [hasTyped, setHasTyped] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    // Kept by value, not position, so new `options` can't move it onto an option the user never
    // reached.
    const [activeValue, setActiveValue] = useState<string | null>(null);
    const [results, setResults] = useState<ComboboxOption[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasError, setHasError] = useState(false);
    // Read-only or disabled closes the list, also when that changes while it's open. Closed, not
    // hidden: disabling drops focus without a blur, so a hidden list would come back unfocused.
    if (isOpen && (readOnly || disabled)) {
      setIsOpen(false);
      setActiveValue(null);
    }
    // The same missing blur would leave typed text that isn't a choice in the field, where it
    // satisfies `required`. A read-only input keeps focus, so its own blur still handles this.
    if (disabled && hasTyped) {
      setHasTyped(false);
      setQuery(current?.label ?? '');
      setIsSearching(false);
      setHasError(false);
    }
    const search = useRef<{ timer?: ReturnType<typeof setTimeout>; controller?: AbortController }>(
      {},
    );
    const styles = comboboxRecipe();

    // A new controlled value shows its label. Keyed by `value`, so a parent that recreates the same
    // option on every render doesn't reset what the user is typing.
    const [shownValue, setShownValue] = useState(current?.value ?? null);
    if ((current?.value ?? null) !== shownValue) {
      setShownValue(current?.value ?? null);
      setQuery(current?.label ?? '');
    }

    // style-check keep: cancels a pending search timer and request when the combobox unmounts.
    useEffect(
      () => () => {
        clearTimeout(search.current.timer);
        search.current.controller?.abort();
      },
      [],
    );

    // style-check keep: cancels the search timer and request (outside React) once disabled, where
    // no blur runs to do it; an aborted search's answer is ignored.
    useEffect(() => {
      if (!disabled) return;
      clearTimeout(search.current.timer);
      search.current.controller?.abort();
    }, [disabled]);

    // Matching starts once the user types; opening the list on a chosen option shows all of them.
    const [shownSuggestions, matchingOptions] = [suggestions, options].map((list) =>
      list.filter((option) => {
        if (!hasTyped || query.trim() === '') return true;
        if (filter) return filter(option, query);
        const [text, ...fields] = [
          query.trim(),
          option.label,
          option.description ?? '',
          option.value,
        ].map((each) =>
          each
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase(),
        );
        return fields.some((field) => field.includes(text));
      }),
    );
    const shownResults = (
      onSearch ? (isSearching ? [] : results) : filter === false ? options : matchingOptions
    ).filter((option) => !shownSuggestions.some((suggestion) => suggestion.value === option.value));
    const shownOptions = [...shownSuggestions, ...shownResults];
    // -1 once the active option is gone or disabled, so neither aria-activedescendant nor Enter can
    // reach it.
    const activeIndex = shownOptions.findIndex(
      (option) => option.value === activeValue && !option.disabled,
    );
    // A query under minQueryLength never reaches onSearch, so there's no answer to report yet.
    const isBelowMinimum = onSearch !== undefined && query.trim().length < minQueryLength;
    const message =
      isLoading || isSearching
        ? (labels?.loading ?? 'Searching…')
        : hasError
          ? (labels?.error ?? "Couldn't load results")
          : shownOptions.length === 0 && hasTyped && query.trim() !== '' && !isBelowMinimum
            ? (labels?.empty?.(query.trim()) ?? `No results for “${query.trim()}”`)
            : '';
    const isExpanded = isOpen && shownOptions.length > 0;
    const optionID = (index: number) => `${inputID}-option-${index}`;

    // style-check keep: keeps the active option in view inside the scrolling popup (DOM).
    useEffect(() => {
      if (activeIndex < 0) return;
      // jsdom has no scrollIntoView.
      document.getElementById(optionID(activeIndex))?.scrollIntoView?.({
        block: 'nearest',
      });
    }, [activeIndex, inputID]);

    const choose = (option: ComboboxOption | null) => {
      // A search for the text the user just replaced mustn't land on the chosen label.
      clearTimeout(search.current.timer);
      search.current.controller?.abort();
      setIsSearching(false);
      setHasError(false);
      if (value === undefined) setUncontrolledValue(option);
      if ((option?.value ?? null) !== (current?.value ?? null)) onValueChange?.(option);
      setShownValue(option?.value ?? null);
      setQuery(option?.label ?? '');
      setIsOpen(false);
      setHasTyped(false);
      setActiveValue(null);
    };

    const renderOption = (option: ComboboxOption, index: number) => (
      <div
        // Suggestions are left out of the results, so a value is on screen once.
        key={option.value}
        id={optionID(index)}
        role="option"
        aria-selected={index === activeIndex}
        aria-disabled={option.disabled || undefined}
        className={styles.option}
        // Keeps focus in the input, so choosing doesn't blur it.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!option.disabled) choose(option);
        }}
      >
        <span className={styles.optionText}>
          <span className={styles.optionLabel}>{option.label}</span>
          {option.description && (
            <span className={styles.optionDescription}>{option.description}</span>
          )}
        </span>
        {current?.value === option.value && <CheckIcon size="sm" className={styles.optionCheck} />}
      </div>
    );

    return (
      <Field id={inputID} size={size} invalid={invalid} fullWidth={fullWidth}>
        {label != null ? <FieldLabel id={`${inputID}-label`}>{label}</FieldLabel> : null}
        <div className={styles.control}>
          <FieldInput
            ref={(node) => {
              inputRef.current = node;
              assignRef(ref, node);
            }}
            {...props}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={isExpanded}
            aria-controls={`${inputID}-listbox`}
            aria-activedescendant={
              isExpanded && activeIndex >= 0 ? optionID(activeIndex) : undefined
            }
            form={form}
            disabled={disabled}
            readOnly={readOnly}
            value={query}
            onChange={(event) => {
              const text = event.target.value;
              setQuery(text);
              setIsOpen(true);
              setHasTyped(true);
              setActiveValue(null);
              onInputChange?.(text);
              // Both kinds of search start clean: an app can add or drop onSearch while one is pending.
              clearTimeout(search.current.timer);
              search.current.controller?.abort();
              setHasError(false);
              setIsSearching(false);
              setIsTyping(!onSearch);
              if (!onSearch) {
                // The last server answer was for other text, so it can't come back with onSearch.
                setResults([]);
                search.current.timer = setTimeout(() => setIsTyping(false), searchDelay);
                return;
              }
              if (text.trim().length < minQueryLength) {
                setResults([]);
                return;
              }
              setIsSearching(true);
              search.current.timer = setTimeout(async () => {
                const controller = new AbortController();
                search.current.controller = controller;
                try {
                  // style-check keep: the answer has to be read before the abort check that guards it.
                  const found = await onSearch(text.trim(), { signal: controller.signal });
                  if (controller.signal.aborted) return;
                  setResults(found);
                } catch {
                  if (controller.signal.aborted) return;
                  setResults([]);
                  setHasError(true);
                }
                setIsSearching(false);
              }, searchDelay);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              // Read-only shows the chosen option but doesn't open the list, choose or clear. While an
              // IME composes, those keys belong to the composition; Safari reports the Enter that
              // commits it after compositionend, with isComposing false and keyCode 229.
              // keyCode is deprecated, but it is the only signal for that Enter.
              if (
                event.defaultPrevented ||
                readOnly ||
                event.nativeEvent.isComposing ||
                event.nativeEvent.keyCode === 229
              )
                return;
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                setIsOpen(true);
                // Alt+Down opens the list without moving into it.
                if (event.altKey) return;
                // style-check keep: read on every pass of the map below.
                const delta = event.key === 'ArrowDown' ? 1 : -1;
                // From the input, Down goes to the first option and Up to the last; both wrap
                // and skip disabled options.
                // style-check keep: worked out once, then read on every pass of the map below.
                const start =
                  activeIndex >= 0 ? activeIndex : delta === 1 ? -1 : shownOptions.length;
                setActiveValue(
                  [...shownOptions.keys()]
                    .map(
                      (offset) =>
                        shownOptions[
                          (start + delta * (offset + 1) + 2 * shownOptions.length) %
                            shownOptions.length
                        ],
                    )
                    .find((option) => option && !option.disabled)?.value ?? null,
                );
                return;
              }
              if (event.key === 'Enter' && isExpanded && shownOptions[activeIndex]) {
                event.preventDefault();
                choose(shownOptions[activeIndex]);
                return;
              }
              // Text that isn't the chosen label is never submitted: Enter resets it like blur does and
              // holds the submit, because the reset isn't in the DOM yet when the browser validates.
              // Enter on the chosen label (or on an empty, unchosen field) submits as usual.
              if (event.key === 'Enter' && query !== (current?.label ?? '')) {
                event.preventDefault();
                choose(query.trim() === '' ? null : current);
                return;
              }
              if (event.key === 'Escape') {
                // Popup on screen: close and keep the text. Otherwise clear the text and the choice;
                // `isOpen` alone isn't enough, it stays true while nothing is visible.
                if (isOpen && (shownOptions.length > 0 || message !== '')) {
                  event.preventDefault();
                  setIsOpen(false);
                  setActiveValue(null);
                  return;
                }
                setIsOpen(false);
                if (query !== '' || current) {
                  event.preventDefault();
                  choose(null);
                }
                return;
              }
              // Home, End and the side arrows edit the text: visual focus goes back to the input.
              if (['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key))
                setActiveValue(null);
            }}
            onBlur={(event) => {
              onBlur?.(event);
              setIsOpen(false);
              setActiveValue(null);
              setHasTyped(false);
              // Text that isn't a choice doesn't stay: empty clears the value, anything else
              // goes back to the chosen option's label.
              if (query.trim() === '') {
                choose(null);
                return;
              }
              clearTimeout(search.current.timer);
              search.current.controller?.abort();
              setIsSearching(false);
              setHasError(false);
              setQuery(current?.label ?? '');
            }}
          />
          <button
            type="button"
            // The input is the tab stop; the button is for pointers (APG combobox).
            tabIndex={-1}
            aria-label={labels?.toggle ?? 'Show options'}
            aria-expanded={isExpanded}
            aria-controls={`${inputID}-listbox`}
            disabled={disabled || readOnly}
            className={styles.toggle}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setIsOpen(!isOpen);
              setActiveValue(null);
              inputRef.current?.focus();
            }}
          >
            <ChevronDownIcon size="sm" />
          </button>
          <div
            className={styles.popup}
            hidden={!isOpen || (shownOptions.length === 0 && message === '')}
            onMouseDown={(event) => event.preventDefault()}
          >
            {/* Read from the status region below; shown here for sighted users. */}
            {message !== '' && (
              <div className={styles.message} aria-hidden="true">
                {message}
              </div>
            )}
            <div
              id={`${inputID}-listbox`}
              role="listbox"
              aria-labelledby={label != null ? `${inputID}-label` : props['aria-labelledby']}
              aria-label={label != null ? undefined : props['aria-label']}
              hidden={!isExpanded}
              className={styles.listbox}
            >
              {/* Options render only while open, so a long list costs nothing until it's used. */}
              {!isExpanded ? null : shownSuggestions.length > 0 ? (
                <>
                  <div
                    role="group"
                    aria-labelledby={`${inputID}-suggestions`}
                    className={styles.group}
                  >
                    <div
                      role="presentation"
                      id={`${inputID}-suggestions`}
                      className={styles.groupLabel}
                    >
                      {labels?.suggestions ?? 'Suggested'}
                    </div>
                    {shownSuggestions.map(renderOption)}
                  </div>
                  {shownResults.length > 0 && (
                    <div
                      role="group"
                      aria-labelledby={`${inputID}-results`}
                      className={styles.group}
                    >
                      <div
                        role="presentation"
                        id={`${inputID}-results`}
                        className={styles.groupLabel}
                      >
                        {labels?.results ?? 'Results'}
                      </div>
                      {shownResults.map((option, index) =>
                        renderOption(option, shownSuggestions.length + index),
                      )}
                    </div>
                  )}
                </>
              ) : (
                shownResults.map(renderOption)
              )}
            </div>
          </div>
        </div>
        <VisuallyHidden role="status">
          {/* Under minQueryLength only the suggestions can be on screen; they're still counted. */}
          {/* The no-results message repeats the query, so it waits for a pause in the typing: a new
              one on every key would talk over the user. With onSearch, "Searching…" covers the wait. */}
          {isOpen && !(isTyping && !isLoading && shownOptions.length === 0)
            ? message ||
              (hasTyped && (!isBelowMinimum || shownOptions.length > 0)
                ? (labels?.count?.(shownOptions.length) ??
                  `${shownOptions.length} ${new Intl.PluralRules('en').select(shownOptions.length) === 'one' ? 'result' : 'results'}`)
                : '')
            : ''}
        </VisuallyHidden>
        {name != null && (
          <input
            type="hidden"
            name={name}
            form={form}
            value={current?.value ?? ''}
            disabled={disabled}
          />
        )}
        <FieldMessages helperText={helperText} errorText={errorText} />
      </Field>
    );
  },
);

Combobox.displayName = 'Combobox';

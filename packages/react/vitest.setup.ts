import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// jsdom has no HTMLDialogElement.close. Like a browser, it clears `open` and fires `close` in a later task.
if (typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.close !== 'function') {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    setTimeout(() => this.dispatchEvent(new Event('close')));
  };
}

// jsdom has no Popover API, and its `:popover-open` never matches, so its UA rule keeps every
// popover at `display: none`. An attribute stands in for the open state, with a rule that shows it;
// `!important`, because jsdom lets its more specific UA rule win over a plain author rule.
if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.togglePopover !== 'function'
) {
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style>[popover][data-jsdom-popover-open] { display: block !important; }</style>',
  );
  HTMLElement.prototype.togglePopover = function togglePopover(this: HTMLElement, force?: boolean) {
    return this.toggleAttribute('data-jsdom-popover-open', force);
  };
}

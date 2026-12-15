import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

// jsdom has no HTMLDialogElement.close. Like a browser, it clears `open` and fires `close` in a later task.
if (
  typeof HTMLDialogElement !== 'undefined' &&
  typeof HTMLDialogElement.prototype.close !== 'function'
) {
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    setTimeout(() => this.dispatchEvent(new Event('close')));
  };
}

// jsdom has no Popover API. Like a browser, togglePopover fires `toggle` in a later task. Light
// dismiss, Escape, invokers and placement are real-browser behavior, tested in *.browser.test.tsx.
// jsdom's `:popover-open` never matches either, so its UA rule keeps every popover at
// `display: none`: an attribute stands in for the open state, with a rule that shows it;
// `!important`, because jsdom lets its more specific UA rule win over a plain author rule.
if (
  typeof HTMLElement !== 'undefined' &&
  typeof HTMLElement.prototype.togglePopover !== 'function'
) {
  document.head.insertAdjacentHTML(
    'beforeend',
    '<style>[popover][data-jsdom-popover-open] { display: block !important; }</style>',
  );
  const openPopovers = new WeakSet<HTMLElement>();
  HTMLElement.prototype.togglePopover = function togglePopover(this: HTMLElement, force?: unknown) {
    const wasOpen = openPopovers.has(this);
    const isOpen = typeof force === 'boolean' ? force : !wasOpen;
    if (isOpen === wasOpen) return isOpen;
    if (isOpen) openPopovers.add(this);
    else openPopovers.delete(this);
    this.toggleAttribute('data-jsdom-popover-open', isOpen);
    setTimeout(() =>
      this.dispatchEvent(
        Object.assign(new Event('toggle'), {
          oldState: wasOpen ? 'open' : 'closed',
          newState: isOpen ? 'open' : 'closed',
        }),
      ),
    );
    return isOpen;
  };
}

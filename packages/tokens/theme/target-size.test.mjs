import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// WCAG 2.5.8 wants a 24 CSS px target. The floor is a literal so density can't lower it, and it
// stays on controls that already measure more. Reads the built CSS, so shared styles spread into
// recipes count.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'), 'utf8');

test('every interactive recipe declares a 24px minimum height', () => {
  assert.deepEqual(
    [
      '.beckui--button',
      '.beckui--textField',
      '.beckui--select',
      '.beckui--combobox__toggle',
      '.beckui--textarea',
      '.beckui--textarea--size_sm',
      '.beckui--tabs__tab',
      '.beckui--menu__trigger',
      '.beckui--menu__item',
      '.beckui--switch__root',
      '.beckui--checkbox__root',
      '.beckui--radio__root',
      '.beckui--fileUpload__remove',
      '.beckui--alert__dismiss',
    ].filter(
      (className) =>
        ![...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(
          ([, selector, declarations]) =>
            selector.trim() === className && /(^|[\s;])min-height: 24px;/.test(declarations),
        ),
    ),
    [],
  );
});

test('Button, the Menu trigger, the FileUpload remove button, the Alert dismiss button and the Combobox toggle also declare a 24px minimum width', () => {
  assert.deepEqual(
    [
      '.beckui--button',
      '.beckui--menu__trigger',
      '.beckui--fileUpload__remove',
      '.beckui--alert__dismiss',
      '.beckui--combobox__toggle',
    ].filter(
      (className) =>
        ![...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(
          ([, selector, declarations]) =>
            selector.trim() === className && /(^|[\s;])min-width: 24px;/.test(declarations),
        ),
    ),
    [],
  );
});

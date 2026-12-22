// Runs in <head>, before the page paints, so a reader who chose the light theme never sees a dark
// flash. Plain script: hydrating two buttons with React would send the browser React itself.
// style-check keep: read and written by every handler below.
const root = document.documentElement;
// build.mjs hides the theme button until this is here, because it does nothing without JavaScript.
root.dataset.js = '';

function showTheme(theme: string) {
  root.dataset.theme = theme;
  for (const button of document.querySelectorAll('[data-theme-switch]')) {
    button.setAttribute('aria-pressed', String(theme === 'light'));
  }
}

// localStorage throws when the browser blocks site data; the switch still works on the open page.
try {
  if (localStorage.theme === 'light') {
    showTheme('light');
    // The buttons exist by now, and a quick reader may already have switched back.
    document.addEventListener('DOMContentLoaded', () => showTheme(root.dataset.theme ?? 'light'));
  }
} catch {}

document.addEventListener('click', async ({ target }) => {
  const button = target instanceof Element ? target.closest('button') : null;
  if (button?.matches('[data-theme-switch]')) {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    // The new theme spreads from the button, as light does from its source.
    const { left, top, width, height } = button.getBoundingClientRect();
    root.style.setProperty('--light-x', `${left + width / 2}px`);
    root.style.setProperty('--light-y', `${top + height / 2}px`);
    if (document.startViewTransition) document.startViewTransition(() => showTheme(theme));
    else showTheme(theme);
    try {
      localStorage.theme = theme;
    } catch {}
    return;
  }
  const block = button?.closest<HTMLElement>('[data-prompt]');
  if (!block) return;
  let isCopied = true;
  try {
    await navigator.clipboard.writeText(block.querySelector('pre')?.textContent ?? '');
  } catch {
    // Denied by the browser, or a page served without HTTPS, where there is no clipboard.
    isCopied = false;
  }
  block.toggleAttribute('data-is-copied', isCopied);
  block
    .querySelector('[role="status"]')
    ?.replaceChildren((isCopied ? block.dataset.copied : block.dataset.copyFailed) ?? '');
});

// Plain script: hydrating one button with React would send the browser React itself.
for (const block of document.querySelectorAll<HTMLElement>('[data-prompt]')) {
  block.querySelector('button')?.addEventListener('click', async () => {
    let isCopied = true;
    try {
      await navigator.clipboard.writeText(block.querySelector('pre')?.textContent ?? '');
    } catch {
      // Denied by the browser, or a page served without HTTPS, where there is no clipboard.
      isCopied = false;
    }
    block
      .querySelector('[role="status"]')
      ?.replaceChildren((isCopied ? block.dataset.copied : block.dataset.copyFailed) ?? '');
  });
}

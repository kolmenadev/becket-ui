import type { CSSProperties } from 'react';

// Layout-story chips. Inline styles with token variables, not css(): Panda doesn't read stories or
// their helpers, so a css() class here would never reach index.css (MAV-396). Cream ink on
// `neutral.800` (not inherited `text` on 500–700).
export const demoChip: CSSProperties = {
  color: 'var(--beckui--colors-neutral-50)',
  background: 'var(--beckui--colors-neutral-800)',
  padding: 'var(--beckui--spacing-2)',
  minWidth: 'var(--beckui--sizes-13)',
  height: 'var(--beckui--sizes-8)',
};

export const demoChipMd: CSSProperties = { ...demoChip, height: 'var(--beckui--sizes-13)' };

export const demoChipLg: CSSProperties = { ...demoChip, height: 'var(--beckui--sizes-21)' };

export const demoChipWide: CSSProperties = { ...demoChip, width: 'var(--beckui--sizes-21)' };

export const demoChipBlock: CSSProperties = {
  color: 'var(--beckui--colors-neutral-50)',
  background: 'var(--beckui--colors-neutral-800)',
  padding: 'var(--beckui--spacing-2)',
  width: 'var(--beckui--sizes-21)',
  height: 'var(--beckui--sizes-8)',
};

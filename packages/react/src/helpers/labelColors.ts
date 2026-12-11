import type { CSSProperties } from 'react';

const labelColorVars = {
  background: '--beckui-label-bg',
  border: '--beckui-label-border',
  color: '--beckui-label-color',
  gradient: '--beckui-label-gradient',
};

/**
 * Downstream apps pass CSS values (tokens, vars, or literals) for label surfaces.
 * @public
 */
export type LabelCustomColors = {
  background?: string;
  border?: string;
  color?: string;
  gradient?: string;
};

/**
 * `success`, `warning`, `danger` and `info` are status: they never use a brand color.
 * @public
 */
export type LabelVariant =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'outline'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

/**
 * @deprecated Use `LabelVariant`. Removed in 1.0.
 * @public
 */
// style-check keep: public API alias, removed in MAV-288
export type LabelVisual = LabelVariant;

// style-check keep: inlined, the table would be rebuilt on every render
const variantDefaults: Record<LabelVariant, LabelCustomColors> = {
  primary: {
    background: 'var(--beckui--colors-primary)',
    color: 'var(--beckui--colors-text-on-brand)',
    border: 'transparent',
  },
  secondary: {
    background: 'var(--beckui--colors-secondary)',
    color: 'var(--beckui--colors-text-on-brand)',
    border: 'transparent',
  },
  neutral: {
    background: 'var(--beckui--colors-fill-neutral)',
    color: 'var(--beckui--colors-text-on-neutral)',
    // In dark the fill is the surface color; the border shows where the label is.
    border: 'var(--beckui--colors-border-control)',
  },
  outline: {
    background: 'transparent',
    color: 'var(--beckui--colors-accent)',
    border: 'var(--beckui--colors-accent)',
  },
  // Status fills flip with the theme, so the ink is the canvas color: the pair is the same one
  // contrast.test.mjs checks for status text on background (4.5:1 in dark and light).
  success: {
    background: 'var(--beckui--colors-success)',
    color: 'var(--beckui--colors-background)',
    border: 'transparent',
  },
  warning: {
    background: 'var(--beckui--colors-warning)',
    color: 'var(--beckui--colors-background)',
    border: 'transparent',
  },
  danger: {
    background: 'var(--beckui--colors-danger)',
    color: 'var(--beckui--colors-background)',
    border: 'transparent',
  },
  info: {
    background: 'var(--beckui--colors-info)',
    color: 'var(--beckui--colors-background)',
    border: 'transparent',
  },
};

// style-check keep: inlined, the table would be rebuilt on every render
const gradientDefaults: Record<LabelVariant, string> = {
  primary: 'var(--beckui--gradients-primary)',
  secondary: 'var(--beckui--gradients-secondary)',
  neutral: 'var(--beckui--gradients-neutral)',
  outline: 'var(--beckui--gradients-primary)',
  // Brand gradients would read as brand, so a status chip stays one flat status color.
  success: 'linear-gradient(var(--beckui--colors-success), var(--beckui--colors-success))',
  warning: 'linear-gradient(var(--beckui--colors-warning), var(--beckui--colors-warning))',
  danger: 'linear-gradient(var(--beckui--colors-danger), var(--beckui--colors-danger))',
  info: 'linear-gradient(var(--beckui--colors-info), var(--beckui--colors-info))',
};

export function resolveLabelColorVars({
  variant,
  gradient,
  customColors,
}: {
  variant: LabelVariant;
  gradient: boolean;
  customColors?: LabelCustomColors;
}): CSSProperties {
  const merged: LabelCustomColors = { ...variantDefaults[variant], ...customColors };

  const vars: Record<string, string | undefined> = {
    [labelColorVars.background]: merged.background,
    [labelColorVars.border]: merged.border,
    [labelColorVars.color]: merged.color,
  };

  if (gradient) {
    vars[labelColorVars.gradient] = customColors?.gradient ?? gradientDefaults[variant];
  }

  // as: CSSProperties has no keys for custom properties (--beckui-label-*); the entries are all strings.
  return Object.fromEntries(
    Object.entries(vars).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ) as CSSProperties;
}

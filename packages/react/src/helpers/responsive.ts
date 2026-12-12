import type { gapValues } from '@becket-ui/tokens/style-values';

import { warnDeprecated } from './deprecate';

/**
 * Responsive props, mobile-first: a breakpoint's value applies from its min-width up.
 *
 * Prefer **object syntax** with a `base`/`mobile` value: each value names the breakpoint it
 * applies from. Arrays are supported but harder to read, since a value's breakpoint is only its
 * position in the array.
 */

/**
 * Breakpoint names, smallest first; `base` applies at every width.
 * @public
 */
export type Breakpoint = 'base' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * @deprecated Use `base`, `md`, `lg` or `xl`. Removed in 1.0.
 * @public
 */
// style-check keep: public API alias, removed in MAV-288
export type SemanticBreakpoint = 'mobile' | 'tablet' | 'desktop' | 'largeDesktop';

/**
 * @deprecated Use `Breakpoint` (`base`, `md`, `lg` or `xl` for device words). Removed in 1.0.
 * @public
 */
// style-check keep: public API alias, removed in MAV-288
export type BreakpointAlias = Breakpoint | SemanticBreakpoint;

/**
 * Breakpoint-only keys for responsive object props; the device words stay accepted until 1.0.
 * @public
 */
export type BreakpointMap<T> = Partial<Record<Breakpoint | SemanticBreakpoint, T>>;

/**
 * One value, an object keyed by breakpoint, or an array (index 0 = base, 1 = sm, 2 = md, …).
 * @public
 */
// Breakpoint keys only: index.css ships no class for Panda's other conditions (`_hover`, `_dark`…),
// so those keys typechecked and rendered nothing (MAV-395).
export type ResponsiveValue<T> = T | Array<T | null | undefined> | BreakpointMap<T>;

// as const: public API; consumers get the breakpoint names as literal types, not string[].
/** @public */
export const breakpointNames = ['base', 'sm', 'md', 'lg', 'xl', '2xl'] as const satisfies readonly Breakpoint[];

/**
 * @deprecated Use `breakpointNames`. Removed in 1.0.
 * @public
 */
// style-check keep: public API, deprecated alias removed in MAV-288 (D19 B)
export const BREAKPOINTS = breakpointNames;

// as const: public API, same reason as breakpointNames.
/**
 * @deprecated Use the token breakpoints `base`, `md`, `lg`, `xl`. Removed in 1.0.
 * @public
 */
// style-check keep: public API, deprecated until 1.0 with no replacement (MAV-191, MAV-288)
export const SEMANTIC_BREAKPOINTS = [
  'mobile',
  'tablet',
  'desktop',
  'largeDesktop',
] as const satisfies readonly SemanticBreakpoint[];

// as const keeps each value a literal Breakpoint.
/**
 * @deprecated Use the token breakpoints `base`, `md`, `lg`, `xl`. Removed in 1.0.
 * @public
 */
// style-check keep: public API, deprecated until 1.0 with no replacement (MAV-191, MAV-288)
export const SEMANTIC_TO_BREAKPOINT = {
  mobile: 'base',
  tablet: 'md',
  desktop: 'lg',
  largeDesktop: 'xl',
} as const satisfies Record<SemanticBreakpoint, Breakpoint>;

/**
 * Becket-authored spacing steps (Fibonacci + zero). as const: SpacingStep below is derived from them.
 * @public
 */
export const spacingSteps = [0, 1, 2, 3, 5, 8, 13, 21, 34] as const;

/**
 * @deprecated Use `spacingSteps`. Removed in 1.0.
 * @public
 */
// style-check keep: public API, deprecated alias removed in MAV-288 (D19 B)
export const SPACING_SCALE = spacingSteps;

/** @public */
export type SpacingStep = (typeof spacingSteps)[number];

/**
 * Semantic aliases preferred in apps.
 * @public
 */
export type SpacingSemantic = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * The numbers among a list of string values: `'0' | '1' | 'auto'` gives `0 | 1`.
 * @public
 */
export type NumericForm<T> = T extends `${infer N extends number}` ? N : never;

/**
 * `gap` values that index.css ships a class for, as strings or numbers.
 * @public
 */
export type SpacingScale = (typeof gapValues)[number] | NumericForm<(typeof gapValues)[number]>;

/**
 * Gap prop: one value, or one per breakpoint.
 * @public
 */
export type GapValue = ResponsiveValue<SpacingScale>;

export function isSemanticBreakpoint(key: string): key is SemanticBreakpoint {
  // as: includes() on a literal tuple only accepts its own literals, and key is any string.
  return (SEMANTIC_BREAKPOINTS as readonly string[]).includes(key);
}

export function isTokenBreakpoint(key: string): key is Breakpoint {
  // as: includes() on a literal tuple only accepts its own literals, and key is any string.
  return (breakpointNames as readonly string[]).includes(key);
}

/**
 * Resolve `desktop` → `lg`, leave `md` unchanged.
 * @deprecated Use the responsive props of `Stack`, `Flex` or `Grid`. Removed in rc.1 (MAV-288).
 * @internal
 */
export function resolveBreakpointAlias(key: string): string {
  if (!isSemanticBreakpoint(key)) return key;
  warnDeprecated(
    `breakpoint.${key}`,
    `Breakpoint \`${key}\` is deprecated; use \`${SEMANTIC_TO_BREAKPOINT[key]}\`. Removed in 1.0.`,
  );
  return SEMANTIC_TO_BREAKPOINT[key];
}

/**
 * Expand semantic keys in a responsive object to token breakpoints.
 * Token keys already present win (not overwritten by semantic aliases).
 * Non-objects / arrays pass through.
 * @deprecated Use the responsive props of `Stack`, `Flex` or `Grid`. Removed in rc.1 (MAV-288).
 * @internal
 */
export function normalizeResponsiveValue<T>(value: T): T {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  // as: value is narrowed to a non-array object above; its keys are the breakpoint names and Panda condition keys.
  const input = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  // Pass 1: token keys
  for (const [key, entry] of Object.entries(input)) {
    if (isTokenBreakpoint(key) || key === 'base') {
      out[key] = normalizeResponsiveValue(entry);
    }
  }
  // Pass 2: semantic → token if token slot empty
  for (const [key, entry] of Object.entries(input)) {
    if (!isSemanticBreakpoint(key)) {
      if (!isTokenBreakpoint(key) && key !== 'base') {
        // Unknown keys (e.g. _hover) — keep as-is for Panda
        out[key] = normalizeResponsiveValue(entry);
      }
      continue;
    }
    // resolveBreakpointAlias also warns that the device word is deprecated.
    const token = resolveBreakpointAlias(key);
    if (out[token] === undefined) {
      out[token] = normalizeResponsiveValue(entry);
    }
  }
  // as: out holds the same keys as value with each entry normalized, which is the shape T had.
  return out as T;
}

/**
 * Coerce gap values so `gap={3}` and `gap="3"` both resolve to token key `"3"`.
 * Walks responsive objects/arrays. Leaves semantic tokens unchanged.
 * Expands semantic breakpoint keys (`mobile` → `base`, etc.).
 * @deprecated Use the responsive props of `Stack`, `Flex` or `Grid`. Removed in rc.1 (MAV-288).
 * @internal
 */
export function normalizeGapValue<T>(gap: T): T {
  if (typeof gap === 'number' && Number.isFinite(gap)) {
    // as: a number becomes its string token key; T is the loose gap type, which accepts both.
    return String(gap) as T;
  }
  if (Array.isArray(gap)) {
    // as: an array of gap values maps to an array of gap values, the same T.
    return gap.map((item) => normalizeGapValue(item)) as T;
  }
  if (gap && typeof gap === 'object') {
    const out: Record<string, unknown> = {};
    // as: gap is a non-array object here, so normalizing returns an object keyed by breakpoint.
    for (const [key, value] of Object.entries(normalizeResponsiveValue(gap) as Record<string, unknown>)) {
      out[key] = normalizeGapValue(value);
    }
    // as: the same keys with each gap value normalized, which is the shape T had.
    return out as T;
  }
  return gap;
}

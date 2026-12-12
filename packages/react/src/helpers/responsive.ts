import type { gapValues } from '@becket-ui/tokens/style-values';

/**
 * Responsive props, mobile-first: a breakpoint's value applies from its min-width up.
 *
 * Prefer **object syntax** with a `base` value: each value names the breakpoint it
 * applies from. Arrays are supported but harder to read, since a value's breakpoint is only its
 * position in the array.
 */

/**
 * Breakpoint names, smallest first; `base` applies at every width.
 * @public
 */
export type Breakpoint = 'base' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Breakpoint keys for responsive object props.
 * @public
 */
export type BreakpointMap<T> = Partial<Record<Breakpoint, T>>;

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
 * Becket-authored spacing steps (Fibonacci + zero). as const: SpacingStep below is derived from them.
 * @public
 */
export const spacingSteps = [0, 1, 2, 3, 5, 8, 13, 21, 34] as const;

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

// `gap={3}` and `gap="3"` both resolve to the token key `"3"`, through responsive objects and arrays.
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
    for (const [key, value] of Object.entries(gap)) {
      out[key] = normalizeGapValue(value);
    }
    // as: the same keys with each gap value normalized, which is the shape T had.
    return out as T;
  }
  return gap;
}

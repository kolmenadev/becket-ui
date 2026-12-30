import { defineSlotRecipe } from '@pandacss/dev';

export const steps: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'steps',
  description: 'A display-only list of the steps in a process and where the user is',
  slots: ['root', 'step', 'marker', 'content', 'title', 'description'],
  base: {
    root: {
      display: 'flex',
      gap: 'sm',
      margin: 0,
      padding: 0,
      listStyle: 'none',
      fontFamily: 'sans',
      lineHeight: 'normal',
      counterReset: 'becket-step',
    },
    step: {
      position: 'relative',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 'sm',
      counterIncrement: 'becket-step',
      color: 'muted',
      '&[data-status="current"], &[data-status="complete"]': { color: 'text' },
    },
    marker: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      width: 'var(--beckui-steps-marker)',
      height: 'var(--beckui-steps-marker)',
      borderRadius: 'full',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'border',
      fontWeight: 'medium',
      fontVariantNumeric: 'tabular-nums',
      // The step's number, unless a glyph (the completed check) fills the marker.
      '&:empty::before': { content: 'counter(becket-step)' },
      // A thicker ring and bold number tell the current step apart without color (WCAG 1.4.1); the
      // 3px is the widest border the scale allows. The marker is border-box and fixed-size, so the
      // wider ring doesn't move the layout. The border is Highlight so forced colors don't paint it
      // like the others.
      '[data-status="current"] > &': {
        borderWidth: '3px',
        fontWeight: 'bold',
        borderColor: 'indicator',
        _highContrast: { borderColor: 'Highlight' },
      },
      // The selected fill Tabs, Checkbox and Radio use, with its own ink.
      '[data-status="complete"] > &': {
        backgroundColor: 'indicator',
        borderColor: 'indicator',
        color: 'textOnIndicator',
      },
    },
    content: { display: 'flex', flexDirection: 'column', gap: '1', minWidth: 0 },
    title: { fontWeight: 'medium', '[data-status="current"] &': { fontWeight: 'bold' } },
    // Relative to the list's size: a Step has no context to read Steps' `size` from.
    description: { color: 'muted', fontSize: 'text-sm' },
  },
  variants: {
    orientation: {
      // A line after every step but the last, on the marker's centre line; done steps colour it.
      horizontal: {
        root: {
          flexDirection: 'row',
          // The list is its own container, so below the sm breakpoint its steps stack the way
          // `vertical` draws them, in CSS alone (WCAG 1.4.10). A container is sized as if it were
          // empty, so the width keeps it from collapsing in a flex row; wrapping lets each step
          // take a line of its own.
          containerType: 'inline-size',
          width: '100%',
          // A parent sized to its content, such as a default Card, would size it as if empty too,
          // and 100% of that is nothing: there the list counts as the breakpoint's width, where its
          // steps still sit side by side. On a narrower screen that width would scroll the page, so
          // there it counts as half the screen, with its steps stacked. A grid or flex parent may
          // still shrink the list below either width.
          containIntrinsicInlineSize: 'token(breakpoints.sm)',
          '@media (width < token(breakpoints.sm))': { containIntrinsicInlineSize: '50vw' },
          minWidth: 0,
          flexWrap: 'wrap',
          '& > li': { flex: '1' },
          '& > li:not(:last-child)::after': {
            content: '""',
            flex: '1',
            alignSelf: 'flex-start',
            marginTop: 'calc(var(--beckui-steps-marker) / 2)',
            borderTopWidth: '2px',
            borderTopStyle: 'solid',
            borderColor: 'border',
          },
          '& > li[data-status="complete"]:not(:last-child)::after': {
            borderColor: 'indicator',
          },
          '@container (width < token(breakpoints.sm))': {
            '& > li': { flexBasis: '100%', paddingBottom: 'md' },
            '& > li:not(:last-child)::after': {
              position: 'absolute',
              // The row's flex-start would shrink the line to its empty content.
              alignSelf: 'stretch',
              top: 'var(--beckui-steps-marker)',
              bottom: 0,
              insetInlineStart: 'calc(var(--beckui-steps-marker) / 2 - 1px)',
              marginTop: 0,
              borderTopWidth: 0,
              borderInlineStartWidth: '2px',
              borderInlineStartStyle: 'solid',
            },
          },
        },
      },
      vertical: {
        root: {
          flexDirection: 'column',
          '& > li': { paddingBottom: 'md' },
          '& > li:not(:last-child)::after': {
            content: '""',
            position: 'absolute',
            top: 'var(--beckui-steps-marker)',
            bottom: 0,
            insetInlineStart: 'calc(var(--beckui-steps-marker) / 2 - 1px)',
            borderInlineStartWidth: '2px',
            borderInlineStartStyle: 'solid',
            borderColor: 'border',
          },
          '& > li[data-status="complete"]:not(:last-child)::after': {
            borderColor: 'indicator',
          },
        },
      },
    },
    size: {
      // Consecutive Fibonacci sizes for a box that stands on its own: 20 and 32px at a 16px root.
      sm: {
        root: { '--beckui-steps-marker': '{sizes.5}', fontSize: 'sm' },
      },
      md: {
        root: { '--beckui-steps-marker': '{sizes.8}', fontSize: 'md' },
      },
    },
  },
  defaultVariants: { orientation: 'horizontal', size: 'md' },
});

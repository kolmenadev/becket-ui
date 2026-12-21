import { defineSlotRecipe } from '@pandacss/dev';

export const avatar: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'avatar',
  description: 'Person image with an initials fallback',
  slots: ['root', 'image', 'initials', 'glyph'],
  base: {
    root: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      overflow: 'hidden',
      borderRadius: 'full',
      bg: 'fillNeutral',
      color: 'textOnNeutral',
      // Initials scale with the circle at 2:5, a Fibonacci ratio.
      fontSize: 'calc(var(--beckui-avatar-size) * 2 / 5)',
      fontWeight: 'medium',
      width: 'var(--beckui-avatar-size)',
      height: 'var(--beckui-avatar-size)',
      userSelect: 'none',
    },
    image: { width: '100%', height: '100%', objectFit: 'cover' },
    initials: { lineHeight: 1 },
    glyph: {
      display: 'none',
      width: 'calc(var(--beckui-avatar-size) * 2 / 3)',
      height: 'calc(var(--beckui-avatar-size) * 2 / 3)',
    },
  },
  variants: {
    size: {
      // Consecutive Fibonacci steps: 20, 32, 52 and 84px at a 16px root.
      // No initials at sm: 8px glyphs are illegible and ignore browser text size (WCAG 1.4.4). A person
      // glyph shows instead, so the disc doesn't read as a broken image. The root keeps role="img" and the name.
      sm: {
        root: { '--beckui-avatar-size': '{sizes.5}' },
        initials: { display: 'none' },
        glyph: { display: 'block' },
      },
      md: { root: { '--beckui-avatar-size': '{sizes.8}' } },
      lg: { root: { '--beckui-avatar-size': '{sizes.13}' } },
      xl: { root: { '--beckui-avatar-size': '{sizes.21}' } },
    },
  },
  defaultVariants: { size: 'md' },
});

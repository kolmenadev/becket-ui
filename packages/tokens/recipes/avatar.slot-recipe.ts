import { defineSlotRecipe } from '@pandacss/dev';

export const avatar: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'avatar',
  description: 'Person image with an initials fallback',
  slots: ['root', 'image', 'initials'],
  base: {
    root: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      overflow: 'hidden',
      borderRadius: 'full',
      // surface is white in light theme, which disappears on the canvas.
      bg: 'surface',
      _light: { bg: 'neutral.200' },
      color: 'text',
      // Initials scale with the circle at 2:5, a Fibonacci ratio.
      fontSize: 'calc(var(--beckui-avatar-size) * 2 / 5)',
      fontWeight: 'medium',
      width: 'var(--beckui-avatar-size)',
      height: 'var(--beckui-avatar-size)',
      userSelect: 'none',
    },
    image: { width: '100%', height: '100%', objectFit: 'cover' },
    initials: { lineHeight: 1, textTransform: 'uppercase' },
  },
  variants: {
    size: {
      // Consecutive Fibonacci steps: 20, 32, 52 and 84px at a 16px root.
      // style-check keep: public API alias, removed in MAV-288 (the old variable still wins when set)
      // No initials at sm: 8px glyphs are illegible and ignore browser text size (WCAG 1.4.4). The root keeps role="img" and the name.
      sm: {
        root: { '--beckui-avatar-size': 'var(--becket-avatar-size, {sizes.5})' },
        initials: { display: 'none' },
      },
      md: { root: { '--beckui-avatar-size': 'var(--becket-avatar-size, {sizes.8})' } },
      lg: { root: { '--beckui-avatar-size': 'var(--becket-avatar-size, {sizes.13})' } },
      xl: { root: { '--beckui-avatar-size': 'var(--becket-avatar-size, {sizes.21})' } },
    },
  },
  defaultVariants: { size: 'md' },
});

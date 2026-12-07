import { defineRecipe } from '@pandacss/dev';

export const link: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'link',
  description: 'Inline link',
  base: {
    color: 'link',
    textDecoration: 'underline',
    textUnderlineOffset: '{spacing.text-1}',
    cursor: 'pointer',
    _hover: { color: 'linkHover' },
    _focusVisible: {
      outline: '2px solid transparent',
      outlineOffset: '2px',
      boxShadow: 'outline',
      borderRadius: 'sm',
    },
  },
  variants: {
    variant: {
      default: {},
      muted: {
        color: 'muted',
        // Muted differs from body text by color alone, so in running text it keeps the base underline (WCAG 1.4.1, G183); only navigation and lists drop it.
        'nav &, ul &, ol &': { textDecoration: 'none', _hover: { textDecoration: 'underline' } },
        _hover: { color: 'text' },
      },
    },
    visited: {
      true: {
        _visited: { color: 'linkVisited' },
      },
      false: {},
    },
  },
  defaultVariants: {
    variant: 'default',
    visited: false,
  },
});

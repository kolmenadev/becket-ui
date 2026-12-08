import { defineSlotRecipe } from '@pandacss/dev';

export const card: ReturnType<typeof defineSlotRecipe> = defineSlotRecipe({
  className: 'card',
  description: 'Card container with header, body, and footer slots',
  slots: ['root', 'header', 'body', 'footer', 'title', 'description'],
  base: {
    root: {
      display: 'flex',
      flexDirection: 'column',
      width: 'fit-content',
      maxWidth: '100%',
      borderRadius: 'md',
      overflow: 'hidden',
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      // Read from the root, so each part follows its nearest Card's size without React context and
      // the parts render without client JS (MAV-82). The fallback is the md size.
      gap: 'var(--beckui-card-header-gap, {spacing.sm})',
      flexWrap: 'wrap',
      width: '100%',
    },
    body: {
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      flex: 1,
    },
    footer: {
      display: 'flex',
      alignItems: 'center',
      gap: 'sm',
      width: '100%',
    },
    title: {
      fontFamily: 'sans',
      fontWeight: 'bold',
      color: 'text',
      lineHeight: 'tight',
      fontSize: 'var(--beckui-card-title-size, {fontSizes.md})',
    },
    description: {
      fontFamily: 'sans',
      color: 'muted',
      lineHeight: 'normal',
      fontSize: 'var(--beckui-card-description-size, {fontSizes.sm})',
    },
  },
  variants: {
    size: {
      sm: {
        root: {
          gap: 'sm',
          p: 'sm',
          '--beckui-card-header-gap': '{spacing.1}',
          '--beckui-card-title-size': '{fontSizes.sm}',
          '--beckui-card-description-size': '{fontSizes.xs}',
        },
      },
      md: {
        root: {
          gap: 'md',
          p: 'md',
          '--beckui-card-header-gap': '{spacing.sm}',
          '--beckui-card-title-size': '{fontSizes.md}',
          '--beckui-card-description-size': '{fontSizes.sm}',
        },
      },
      lg: {
        root: {
          gap: 'lg',
          p: 'lg',
          '--beckui-card-header-gap': '{spacing.md}',
          '--beckui-card-title-size': '{fontSizes.lg}',
          '--beckui-card-description-size': '{fontSizes.md}',
        },
      },
    },
    variant: {
      outline: {
        root: {
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'border',
          bg: 'transparent',
        },
      },
      subtle: {
        root: {
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'neutral.700',
          bg: 'neutral.800',
          _light: {
            borderColor: 'border',
            bg: 'neutral.50',
          },
        },
      },
      elevated: {
        root: {
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: 'neutral.700',
          bg: 'neutral.800',
          boxShadow: 'elevated',
          _light: {
            borderColor: 'border',
            bg: 'white',
            boxShadow: 'md',
          },
        },
      },
    },
    fullWidth: {
      true: {
        root: { width: '100%' },
      },
      false: {
        root: { width: 'fit-content', maxWidth: '100%' },
      },
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'subtle',
    fullWidth: false,
  },
});

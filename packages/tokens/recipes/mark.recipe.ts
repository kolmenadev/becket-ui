import { defineRecipe } from '@pandacss/dev';

export const mark: ReturnType<typeof defineRecipe> = defineRecipe({
  className: 'mark',
  description: 'Highlighted text',
  base: {
    bg: 'primary',
    color: 'textOnBrand',
    borderRadius: 'sm',
    paddingInline: 'text-1',
  },
});

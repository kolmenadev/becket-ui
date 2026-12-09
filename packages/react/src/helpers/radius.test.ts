import { describe, expectTypeOf, it } from 'vitest';

import type { BadgeProps, BoxProps, ButtonProps, ImageProps, Radius, TagProps } from '../index';

// pnpm typecheck checks these; at run time expectTypeOf does nothing.
describe('Radius', () => {
  it('is the radius scale every radius prop takes, with its values unchanged', () => {
    expectTypeOf<Radius>().toEqualTypeOf<'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full'>();
    expectTypeOf<ButtonProps['radius']>().toEqualTypeOf<Radius | undefined>();
    expectTypeOf<BadgeProps['radius']>().toEqualTypeOf<Radius | undefined>();
    expectTypeOf<TagProps['radius']>().toEqualTypeOf<Radius | undefined>();
    expectTypeOf<BoxProps['radius']>().toEqualTypeOf<Radius | undefined>();
    expectTypeOf<ImageProps['radius']>().toEqualTypeOf<Radius | undefined>();
  });

  it('rejects a value off the scale', () => {
    // '2xl' is not on the radius scale, so this must fail to typecheck.
    // @ts-expect-error
    expectTypeOf<'2xl'>().toExtend<Radius>();
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  alignValues,
  basisValues,
  directionValues,
  gapValues,
  growValues,
  justifyValues,
  minChildWidthValues,
  offScaleGapValues,
  orderValues,
  shrinkValues,
  textColorValues,
  textFontSizeValues,
  wrapValues,
} from '@becket-ui/tokens/preset';

import { Flex } from './components/Flex';
import { Grid } from './components/Grid';
import { SimpleGrid } from './components/SimpleGrid';
import { Stack } from './components/Stack';
import { Text } from './components/Text';
import { breakpointNames } from './helpers/responsive';

// style-check keep: used for gap on four components and for direction and wrap.
function everyBreakpoint<T>(value: T) {
  return Object.fromEntries(breakpointNames.map((breakpoint) => [breakpoint, value]));
}

// Apps without Panda only get the prebuilt index.css, so a value whose class is missing there
// typechecks and renders nothing (MAV-359).
describe('every listed style-prop value has a class in the prebuilt index.css', () => {
  it('renders each value at every breakpoint it can take and finds each class', () => {
    render(
      <>
        {gapValues.map((gap) => (
          <div key={gap}>
            <Stack gap={everyBreakpoint(gap)} />
            <Flex gap={everyBreakpoint(gap)} />
            <SimpleGrid gap={everyBreakpoint(gap)} />
            <Grid gap={everyBreakpoint(gap)} />
          </div>
        ))}
        {offScaleGapValues.map((gap) => (
          <Stack key={gap} gap={gap} />
        ))}
        {directionValues.map((direction) => (
          <Flex key={direction} direction={everyBreakpoint(direction)} />
        ))}
        {wrapValues.map((wrap) => (
          <Flex key={wrap} wrap={everyBreakpoint(wrap)} />
        ))}
        {alignValues.map((align) => (
          <Stack key={align} align={align} />
        ))}
        {/* as const: Stack's justify takes these literals, not any string. */}
        {(['start', 'center', 'end', 'between', 'around', 'evenly'] as const).map((justify) => (
          <Stack key={justify} justify={justify} />
        ))}
        {growValues.map((grow) => (
          <Flex key={grow} grow={grow} />
        ))}
        {shrinkValues.map((shrink) => (
          <Flex key={shrink} shrink={shrink} />
        ))}
        {basisValues.map((basis) => (
          <Flex key={basis} basis={basis} />
        ))}
        {orderValues.map((order) => (
          <Flex key={order} order={Number(order)} />
        ))}
        {minChildWidthValues.map((width) => (
          <SimpleGrid key={width} minChildWidth={width} />
        ))}
        {textFontSizeValues.map((size) => (
          <Text key={size} fontSize={size} />
        ))}
        {textColorValues.map((color) => (
          <Text key={color} color={color} />
        ))}
      </>,
    );
    // style-check keep: read once, then searched for every rendered class.
    const shipped = new Set(
      [
        ...readFileSync(join(__dirname, '..', '..', 'tokens', 'index.css'), 'utf8').matchAll(
          /\.((?:\\.|[\w-])+)/g,
        ),
      ].map(([, name]) => name.replace(/\\3(\d) ?/g, '$1').replace(/\\(.)/g, '$1')),
    );
    // style-check keep: read by the four checks below.
    const rendered = [...document.querySelectorAll('[class]')]
      .flatMap((element) => [...element.classList])
      .filter((name) => name.includes('beckui--'));

    expect(rendered).toContain('2xl:beckui--gap_34');
    expect(rendered).toContain('md:beckui--flex-d_row');
    expect(
      justifyValues
        .map((justify) => `beckui--jc_${justify}`)
        .filter((name) => !rendered.includes(name)),
    ).toEqual([]);
    expect([...new Set(rendered)].filter((name) => !shipped.has(name))).toEqual([]);
  });
});

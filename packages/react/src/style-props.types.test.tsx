// Type-only: `pnpm typecheck` compiles this file and vitest skips it. A value off the lists in
// @becket-ui/tokens/style-values typechecked before 0.12 and rendered nothing in an app without
// Panda (MAV-194), so each line below with @ts-expect-error fails the build if it compiles again.
import {
  alignValues,
  basisValues,
  directionValues,
  gapValues,
  growValues,
  minChildWidthValues,
  orderValues,
  shrinkValues,
  textColorValues,
  textFontSizeValues,
  wrapValues,
} from '@becket-ui/tokens/style-values';

import { Flex } from './components/Flex';
import { Grid } from './components/Grid';
import { SimpleGrid } from './components/SimpleGrid';
import { Stack } from './components/Stack';
import { Text } from './components/Text';
import { spacingSteps } from './helpers/responsive';

void (
  <>
    {[...gapValues, ...spacingSteps].map((gap) => (
      <div key={gap}>
        <Stack gap={gap} />
        <Flex gap={{ base: gap, md: gap }} />
        <SimpleGrid gap={gap} rowGap={gap} columnGap={gap} />
        <Grid gap={gap} />
      </div>
    ))}
    {directionValues.map((direction) => (
      <Stack key={direction} direction={{ base: direction, lg: direction }} />
    ))}
    {alignValues.map((align) => (
      <Flex key={align} align={align} />
    ))}
    {/* as const: justify takes these literals, the short forms of justifyValues. */}
    {(['start', 'center', 'end', 'between', 'around', 'evenly'] as const).map((justify) => (
      <Stack key={justify} justify={justify} />
    ))}
    {wrapValues.map((wrap) => (
      <Flex key={wrap} wrap={{ base: wrap, md: wrap }} />
    ))}
    {/* as const: keeps 0 and 1 the literal numbers grow takes, not number. */}
    {([...growValues, 0, 1] as const).map((grow) => (
      <Flex key={grow} grow={grow} />
    ))}
    {/* as const: keeps 0 and 1 the literal numbers shrink takes, not number. */}
    {([...shrinkValues, 0, 1] as const).map((shrink) => (
      <Flex key={shrink} shrink={shrink} />
    ))}
    {/* as const: keeps 0 the literal number basis takes, not number. */}
    {([...basisValues, 0] as const).map((basis) => (
      <Flex key={basis} basis={basis} />
    ))}
    {/* as const: keeps -1, 0 and 1 the literal numbers order takes, not number. */}
    {([...orderValues, -1, 0, 1] as const).map((order) => (
      <Stack key={order} order={order} />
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
    <Stack border="primary" />
    <Stack gap={{ base: '3' }} />
    <Stack gap={{ sm: '3' }} />
    <Stack gap={{ md: '3' }} />
    <Stack gap={{ lg: '3' }} />
    <Stack gap={{ xl: '3' }} />
    <Stack gap={{ '2xl': '3' }} />
    <Grid columns={[1, null, 3]} />

    {/* @ts-expect-error 7 isn't a spacing step */}
    <Stack gap="7" />
    {/* @ts-expect-error 4 left the spacing scale in 0.12 */}
    <Flex gap={4} />
    {/* @ts-expect-error 6 left the spacing scale in 0.12 */}
    <SimpleGrid gap="6" />
    {/* @ts-expect-error a breakpoint object holds the same values */}
    <Grid gap={{ md: '7' }} />
    {/* @ts-expect-error Text sizes stop at 2xl; larger ones are Heading's */}
    <Text fontSize="5xl" />
    {/* @ts-expect-error Text takes the muted color only */}
    <Text color="red" />
    {/* @ts-expect-error fontWeight isn't a Text prop */}
    <Text fontWeight="bold" />
    {/* @ts-expect-error justify takes the short form */}
    <Stack justify="space-between" />
    {/* @ts-expect-error grow ships 0 and 1 only */}
    <Flex grow={2} />
    {/* @ts-expect-error basis ships auto, 0 and full only */}
    <Flex basis="50%" />
    {/* @ts-expect-error order ships at base only */}
    <Flex order={{ base: 1 }} />
    {/* @ts-expect-error border takes a gradient token only */}
    <Flex border="1px solid" />
    {/* @ts-expect-error minChildWidth ships 8rem to 16rem only */}
    <SimpleGrid minChildWidth="20rem" />
    {/* @ts-expect-error index.css ships breakpoint classes only, no _hover */}
    <Stack gap={{ _hover: '3' }} />
    {/* @ts-expect-error no _dark either */}
    <Flex direction={{ _dark: 'row' }} />
    {/* @ts-expect-error nor a condition nested in a breakpoint */}
    <Flex wrap={{ md: { _focus: 'wrap' } }} />
    {/* @ts-expect-error SimpleGrid columns take breakpoint keys too */}
    <SimpleGrid columns={{ _hover: 2 }} />
    {/* @ts-expect-error and so does Grid */}
    <Grid columns={{ _hover: 2 }} />
  </>
);

import * as components from '@becket-ui/react';
import { Card, CardBody, CardHeader, CardTitle } from '@becket-ui/react';
import * as tokens from '@becket-ui/tokens';
import * as css from '@becket-ui/tokens/css';
import * as jsx from '@becket-ui/tokens/jsx';
import * as patterns from '@becket-ui/tokens/patterns';
import * as preset from '@becket-ui/tokens/preset';
import * as recipes from '@becket-ui/tokens/recipes';
import * as styleValues from '@becket-ui/tokens/style-values';
import * as theme from '@becket-ui/tokens/theme';
import * as tokenValues from '@becket-ui/tokens/tokens';
import type * as types from '@becket-ui/tokens/types';

export const entries = [components, tokens, css, jsx, patterns, preset, recipes, styleValues, theme, tokenValues];
export type Types = typeof types;

export const card = (
  <Card>
    <CardHeader>
      <CardTitle>Plan</CardTitle>
    </CardHeader>
    <CardBody>Body</CardBody>
  </Card>
);

// An invalid variant: if the packed prop type became `any`, this would compile and the directive would fail.
// @ts-expect-error
export const invalidCard = <Card variant="loud" />;
// The same for a recipe from the tokens package.
// @ts-expect-error
export const invalidButton = recipes.button({ variant: 'loud' });
// Throwaway: a deliberate type error, so types-compat fails for the MAV-575 canary test. Never merged.
export const failsOnPurpose: number = 'not a number';

// A module of its own so scripts/check-example-themes.mjs checks the theme the app ships, not a copy.
export const theme = {
  // style-check keep: the example's brand primary; a token would be Becket's own color, and assert-next-example checks this exact value.
  colors: { primary: 'oklch(0.82 0.14 280)' },
  // style-check keep: the example overrides the radius to show the theme; it is the value being demonstrated, not a layout length.
  radii: { md: '4px' },
  // style-check keep: the example overrides the field width to show the theme; it is the value being demonstrated, not a layout length.
  sizes: { field: '16rem' },
};

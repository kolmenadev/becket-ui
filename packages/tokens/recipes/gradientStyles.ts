/** Shared gradient fills. Avoid `bg` shorthand — it can wipe `background-image`. */

export const filledGradient = (image: string) => ({
  borderWidth: '0px',
  borderStyle: 'solid',
  borderColor: 'transparent',
  backgroundColor: 'transparent',
  backgroundImage: image,
  backgroundOrigin: 'border-box',
  backgroundClip: 'border-box',
  backgroundRepeat: 'no-repeat',
  backgroundSize: '100% 100%',
});

// The edge is a pseudo-element masked to the border area, so the inside shows whatever surface is
// behind it. The host keeps a transparent border of the same width: it holds the size, and forced
// colors, which drop the gradient, repaint it.
export const outlineGradient = (image: string) => ({
  '--beckui-gradient-edge': '2px',
  position: 'relative',
  // Tag and Badge clip their overflow, and the clip would cut the edge off at the padding box. Their
  // text still truncates, because it clips in its own span.
  overflow: 'visible',
  borderWidth: 'var(--beckui-gradient-edge)',
  borderStyle: 'solid',
  borderColor: 'transparent',
  // A `gradient` compound earlier in the CSS paints the filled gradient.
  backgroundImage: 'none',
  _before: {
    content: '""',
    position: 'absolute',
    inset: 'calc(-1 * var(--beckui-gradient-edge))',
    padding: 'var(--beckui-gradient-edge)',
    borderRadius: 'inherit',
    // It covers the content: the mask hides the middle, but the pointer would still hit it.
    pointerEvents: 'none',
    backgroundImage: image,
    // The operator sits in the shorthand: Panda's `maskComposite` utility adds `@property` rules
    // inside `@layer base`, and jsdom (the design-system previews) can't parse the stylesheet then.
    mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
  },
});

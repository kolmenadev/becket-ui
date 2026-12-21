<!-- block heading -->

# Why Becket UI

<!-- TODO(miguel): review this page; the spec gives its sections, and the sentences come from the README and docs/THEMING.md -->

<!-- block lead -->

Becket UI is a React component library built on compiled CSS and native HTML elements. An app
installs two packages, imports one stylesheet and sets one attribute. There is no provider and no
theme wrapper, so an agent has nothing to configure before it writes a screen.

<!-- block compiled-css -->

## Compiled CSS

Styles are compiled CSS, not a CSS-in-JS runtime.

```tsx
import "@becket-ui/tokens/index.css";
import { Button } from "@becket-ui/react";

<Button variant="primary">Save</Button>;
```

The browser receives this HTML, and one stylesheet with those classes:

```html
{{buttonHTML}}
```

Apps that only use components do not need Panda or Tailwind.

<!-- block no-provider -->

## No provider

Dark and light are a `data-theme` attribute and CSS variables.

```html
<html data-theme="dark"></html>
```

```css
:root {
  --beckui--colors-primary: #a78bfa;
}
```

Set the attribute once, on `<html>`. To change a value, set its variable after `index.css`: every
component reads it from there.

<!-- block native-elements -->

## Native elements first

A Becket component starts from the HTML element that already does the job.

```tsx
<Button>Save</Button> // <button>
<Select aria-label="Plan">…</Select> // <select>
<Dialog open={isOpen} onOpenChange={setIsOpen}>…</Dialog> // <dialog>
```

Components rely on `<dialog>` and the Popover API, with no polyfill. Becket UI supports the current
stable versions of Chrome, Edge, Firefox and Safari.

<!-- block client-javascript -->

## Client JavaScript, counted

{{componentsUsableWithoutJSCount}} of {{componentCount}} components work without JavaScript in the
browser, and {{componentsWithoutClientJSCount}} ship none.

```tsx
// app/page.tsx, a React Server Component
import { Button, Card, CardBody, Text } from "@becket-ui/react";
```

Import components where you use them. Those that need client JavaScript carry their own
`'use client'`. [The status page](/status#client-javascript-by-component) lists every component by
what it needs.

<!-- block theming -->

## A theme from one to three colors

Becket derives a full theme, dark and light, from your brand colors.

```ts
import { defineBecketTheme, deriveBecketTheme } from "@becket-ui/tokens/theme";

const { theme, notes, contrast } = deriveBecketTheme({ brand: ["#0a3d91", "#f5a623"] });
const themeCSS = defineBecketTheme(theme);
```

Write `themeCSS` to a file and import it after `index.css`. Only lightness moves; the hue never
does. `notes` says why each value is what it is, and `contrast` reports every pair it checked.

<!-- block not-for -->

## What Becket UI is not

Becket is made for new projects. It is not designed to sit on top of another library. It is a 0.x
release: [see what is shipped and what is not](/status).

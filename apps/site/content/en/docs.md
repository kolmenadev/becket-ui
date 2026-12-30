<!-- block heading -->

# Introduction

<!-- block lead -->

Becket UI is an open-source React UI component library and design system for AI coding agents. Its
styles are compiled CSS. An app installs two packages, imports the stylesheets and sets one
attribute; there is no provider. This page takes you from a new app to your first component on the
screen.

<!-- block guide -->

## Who it is for

Becket UI is for new React apps that should look consistent on every screen. The app needs React 19
or later. It is not designed to sit on top of another UI library.

You can write the code yourself or have an agent write it. For an agent, use
[the agent guide](/agents): it has the MCP setup and the rules. If you don't read code,
[start here](/start).

Becket UI is a 0.x release, so a minor release can break your code. [The status page](/status) lists
what is shipped and what is not.

## Install

Start from a new app. Add the two packages:

```bash
{{installCommand}}
```

1. Import the stylesheets once, at the app entry:

   {{installStyles}}

   `fonts.css` loads the fonts of Becket's default theme, Inter and JetBrains Mono. To use your own,
   leave that import out and follow
   [the fonts section of the theming guide](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md#fonts).

2. Set the theme on the `<html>` tag, with `data-theme="dark"` or `data-theme="light"`. Dark is the
   default. Set it once, at the root of the app. There is no provider and no theme wrapper.

3. Import components where you use them:

   {{installComponents}}

A new app also comes with a stylesheet of its own, which overrides Becket's background and font.
Remove its import:

- **Vite:** the app entry is `src/main.tsx`, and `<html>` is in `index.html`. Remove
  `import './index.css'` from `src/main.tsx`.
- **Next.js, App Router:** the app entry and `<html>` are both in `app/layout.tsx`. Remove
  `import "./globals.css"` from it.

## Your first component

Replace everything in `src/App.tsx` (Vite) or `app/page.tsx` (Next.js) with this:

```tsx
import { Button, Container } from "@becket-ui/react";

export default function App() {
  return (
    <Container as="main">
      <Button variant="primary">Save</Button>
    </Container>
  );
}
```

Run the app. You should see a yellow button on a dark page. Change `data-theme` to `"light"` and the
page turns light.

## Where to go next

- [Component catalog](https://kolmenadev.github.io/becket-ui/): every component, in Storybook.
- [Theming](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md):
  your colors, fonts and sizes.
- [Writing app code](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/guides/building-with-becket.md):
  which component to use, and how to write a screen with it.
- [Why Becket UI](/why): what the browser receives and why it is built this way.

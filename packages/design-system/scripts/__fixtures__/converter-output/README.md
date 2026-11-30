## Building with Becket UI

Mount components from `window.Becket` and set `data-theme` on the root element. Paint surfaces with `var(--beckui--colors-background)`.

Use `Button` for actions and `Field` with `FieldLabel` for inputs. Open a `Dialog` for confirmations.

The decorators found in `.storybook/preview` register theme/i18n providers, so wrap every design in them.

## Components

Button, Dialog and Field.

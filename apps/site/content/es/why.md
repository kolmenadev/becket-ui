<!-- block heading -->

# Por qué Becket UI

<!-- TODO(miguel): confirm this heading and review this page, translated from English -->

<!-- block lead -->

Becket UI es una librería de componentes en React construida sobre CSS compilado y elementos HTML
nativos. Una app instala dos paquetes, importa una hoja de estilos y pone un atributo. No hay
provider ni contenedor de tema, así que un agente no tiene nada que configurar antes de escribir una
pantalla.

<!-- block compiled-css -->

## CSS compilado

Los estilos son CSS compilado, no un runtime de CSS-in-JS.

```tsx
import "@becket-ui/tokens/index.css";
import { Button } from "@becket-ui/react";

<Button variant="primary">Save</Button>;
```

El navegador recibe este HTML y una hoja de estilos con esas clases:

```html
{{buttonHTML}}
```

Las apps que solo usan componentes no necesitan Panda ni Tailwind.

<!-- block no-provider -->

## Sin provider

Oscuro y claro son un atributo `data-theme` y variables CSS.

```html
<html data-theme="dark"></html>
```

```css
:root {
  --beckui--colors-primary: #a78bfa;
}
```

Pon el atributo una vez, en `<html>`. Para cambiar un valor, define su variable después de
`index.css`: todos los componentes lo leen de ahí.

<!-- block native-elements -->

## Elementos nativos primero

Un componente de Becket parte del elemento HTML que ya hace ese trabajo.

```tsx
<Button>Save</Button> // <button>
<Select aria-label="Plan">…</Select> // <select>
<Dialog open={isOpen} onOpenChange={setIsOpen}>…</Dialog> // <dialog>
```

Los componentes dependen de `<dialog>` y de la Popover API, sin polyfill. Becket UI es compatible
con las versiones estables actuales de Chrome, Edge, Firefox y Safari.

<!-- block client-javascript -->

## JavaScript en el cliente, contado

{{componentsUsableWithoutJSCount}} de {{componentCount}} componentes funcionan sin JavaScript en el
navegador, y {{componentsWithoutClientJSCount}} no envían nada.

```tsx
// app/page.tsx, a React Server Component
import { Button, Card, CardBody, Text } from "@becket-ui/react";
```

Importa los componentes donde los uses. Los que necesitan JavaScript en el cliente llevan su propio
`'use client'`. [La página de estado](/es/estado#javascript-en-el-cliente-por-componente) enlista
cada componente según lo que necesita.

<!-- block theming -->

## Un tema a partir de uno a tres colores

Becket deriva un tema completo, oscuro y claro, a partir de los colores de tu marca.

```ts
import { defineBecketTheme, deriveBecketTheme } from "@becket-ui/tokens/theme";

const { theme, notes, contrast } = deriveBecketTheme({ brand: ["#0a3d91", "#f5a623"] });
const themeCSS = defineBecketTheme(theme);
```

Guarda `themeCSS` en un archivo e impórtalo después de `index.css`. Solo cambia la luminosidad; el
tono nunca. `notes` dice por qué cada valor es el que es, y `contrast` reporta cada par que revisó.

<!-- block not-for -->

## Lo que Becket UI no es

Becket está hecho para proyectos nuevos. No está diseñado para ir encima de otra librería. Es una
versión 0.x: [ve qué está disponible y qué no](/es/estado).

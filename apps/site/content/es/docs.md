<!-- block heading -->

# Introducción

<!-- block lead -->

Becket UI es una librería de componentes y sistema de diseño en React, de código abierto, para
agentes de código con IA. Sus estilos son CSS compilado. Una app instala dos paquetes, importa las
hojas de estilos y pone un atributo; no hay provider. Esta página te lleva de una app nueva a tu
primer componente en pantalla.

<!-- block guide -->

## Para quién es

Becket UI es para apps nuevas de React que deban verse consistentes en cada pantalla. La app
necesita React 19 o posterior. No está diseñado para ir encima de otra librería de UI.

Puedes escribir el código tú o pedírselo a un agente. Para un agente, usa
[la guía para agentes](/es/agentes): tiene la configuración de MCP y las reglas. Si no lees código,
[empieza aquí](/es/empieza).

Becket UI es una versión 0.x, así que una versión menor puede romper tu código.
[La página de estado](/es/estado) dice qué está disponible y qué no.

## Instalación

Parte de una app nueva. Agrega los dos paquetes:

```bash
{{installCommand}}
```

1. Importa las hojas de estilos una sola vez, en la entrada de la app:

   {{installStyles}}

   `fonts.css` carga las tipografías del tema predeterminado de Becket, Inter y JetBrains Mono. Si
   quieres usar las tuyas, quita ese import y sigue
   [la sección de tipografías de la guía de temas](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md#fonts),
   en inglés.

2. Pon el tema en la etiqueta `<html>`, con `data-theme="dark"` para el oscuro o
   `data-theme="light"` para el claro. El oscuro es el predeterminado. Ponlo una sola vez, en la
   raíz de la app. No hay provider ni contenedor de tema.

3. Importa los componentes donde los uses:

   {{installComponents}}

Una app nueva también trae su propia hoja de estilos, que reemplaza el fondo y la tipografía de
Becket. Quita su import:

- **Vite:** la entrada de la app es `src/main.tsx`, y `<html>` está en `index.html`. Quita
  `import './index.css'` de `src/main.tsx`.
- **Next.js, App Router:** la entrada de la app y `<html>` están en `app/layout.tsx`. Quita
  `import "./globals.css"` de ahí.

## Tu primer componente

Reemplaza todo lo que hay en `src/App.tsx` (Vite) o `app/page.tsx` (Next.js) con esto:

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

Ejecuta la app. Debes ver un botón amarillo sobre una página oscura. Cambia `data-theme` a `"light"`
y la página se vuelve clara.

## Qué sigue

- [Catálogo de componentes](https://kolmenadev.github.io/becket-ui/): todos los componentes, en
  Storybook y en inglés.
- [Temas](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md):
  tus colores, tipografías y tamaños, en inglés.
- [Cómo escribir pantallas](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/guides/building-with-becket.md):
  qué componente usar y cómo escribir una pantalla con él, en inglés.
- [Por qué Becket UI](/es/por-que): qué recibe el navegador y por qué está construido así.

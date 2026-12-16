<p align="center">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="./apps/docs/public/brand/becket-ui-lockup-on-dark.svg"
    />
    <img src="./apps/docs/public/brand/becket-ui-lockup-color.svg" alt="Becket UI" width="320" />
  </picture>
</p>

# Becket UI

**Por humanos, para agentes.** · [English](./README.md)

Becket UI es una librería de componentes y sistema de diseño en React, de código abierto, escrita
para agentes de código con IA. Le da al agente 50 componentes, las reglas para usarlos y una
revisión que reporta lo que hizo mal, para que cada pantalla de tu app coincida.

<!-- TODO(miguel): review copy -->

Estado: 0.x, en desarrollo activo.

## Dáselo a tu agente

<!-- TODO(miguel): review copy -->

Pega esto en tu agente de código:

> Usa Becket UI para toda la interfaz de este proyecto. Añade su servidor MCP
> (`npx -y @becket-ui/mcp`), lee sus guías antes de escribir cualquier pantalla y ejecuta
> `review_usage` en cada archivo que cambies hasta que no reporte ningún problema.

## O instálalo tú

<!-- TODO(miguel): review copy -->

```bash
pnpm add @becket-ui/react @becket-ui/tokens
```

```ts
import "@becket-ui/tokens/index.css";
import { Button } from "@becket-ui/react";
```

```html
<html data-theme="dark"></html>
```

Las pilas tipográficas de Becket empiezan por Inter y JetBrains Mono, y Storybook y las vistas
previas de diseño las usan. Carga las fuentes que usa Becket con un import más; si no, el texto cae
en la fuente del sistema y cambian sus anchos:

```ts
import "@becket-ui/tokens/fonts.css";
```

El navegador descarga solo los pesos y alfabetos que usa cada página. Para usar tus propias fuentes,
omite este import y define `fonts.sans` y `fonts.mono` ([temas](./docs/THEMING.md#fonts)).

Las apps que solo usan componentes **no** necesitan Panda, Tailwind ni un proveedor de tema.

El `gap` numérico de los componentes de layout usa la escala de espaciado de Fibonacci:
`0, 1, 2, 3, 5, 8, 13, 21, 34` (más `xs`–`xl`). Prefiere los tokens semánticos (`gap="md"`).

## Qué recibe tu agente

<!-- TODO(miguel): review copy -->

El servidor MCP (`@becket-ui/mcp`) le da a tu agente estas herramientas:

- `installation`: los paquetes, los imports de la hoja de estilos y de las fuentes, y el tema en
  `<html>`.
- `list_components`: cada componente por grupo, sus partes y si necesita JS en el cliente.
- `get_component_props`: las declaraciones exactas de TypeScript y los valores de las variantes de
  cada receta.
- `get_component_example`: ejemplos de uso, sacados de las stories de cada componente.
- `get_theme`: los tokens, con sus valores en tema oscuro y claro.
- `get_guidelines`: la guía para escribir código de app, entera o por secciones.
- `review_usage`: revisa código o archivos contra la guía y reporta cada problema con su arreglo,
  archivo y línea.
- `doctor`: revisa la configuración de una app: Becket instalado en la versión del servidor, React
  19, la hoja de estilos importada una vez, `data-theme` definido.
- `suggest_theme`: lee un logo o un manual de marca y sugiere tokens de marca.
- `set_theme`: convierte colores y tokens de marca en CSS de tema y código `defineBecketTheme()`. No
  escribe nada.

Cómo conectarlo a Claude Code, Cursor o VS Code: [servidor MCP](./packages/mcp/README.md) (en
inglés). Las reglas que enseñan las herramientas:
[Writing app code with Becket](./packages/react/guides/building-with-becket.md) (en inglés).

Añade esta línea al `CLAUDE.md`, `AGENTS.md` o las reglas de Cursor de tu app:

```text
UI: use Becket UI (@becket-ui/react). Before writing UI, call the becket-ui MCP tools get_guidelines and list_components. Before finishing, run review_usage on changed files and fix every issue.
```

## Tu marca

<!-- TODO(miguel): review copy -->

Dale a tu agente un logo o un manual de marca y llamará a `suggest_theme` para proponer colores de
marca; luego te preguntará cuáles quieres. Después llama a `set_theme`, que convierte lo que elijas
en CSS de tema y código `defineBecketTheme()` para que el agente lo escriba en tu app.

Cambia la marca con variables CSS después de `index.css`, o con `defineBecketTheme()` de
`@becket-ui/tokens/theme`. `deriveBecketTheme()` crea un tema completo a partir de uno a tres
colores de marca. Consulta [docs/THEMING.md](./docs/THEMING.md) (en inglés).

## Cómo está hecho

<!-- TODO(miguel): review copy -->

Componentes de React, CSS compilado.

Componentes de React con la forma de Chakra (se estilan con props como `gap="md"`, igual que los
componentes de Chakra UI) cuyos estilos son **CSS compilado**, no un runtime de CSS-in-JS. Instala
dos paquetes, importa una hoja de estilos, define `data-theme` y empieza a construir.

Pensado para apps de React pequeñas y medianas que no deberían tener que inventar antes un sistema
de diseño con Tailwind.

**Código:** [github.com/kolmenadev/becket-ui](https://github.com/kolmenadev/becket-ui)

Becket UI está diseñado con WCAG 2.2 AA y las ARIA Authoring Practices como objetivo. La conformidad
aún no se ha verificado. Los pares de colores de texto y etiqueta se prueban a 4.5:1 en ambos temas.

Becket UI solo se prueba de izquierda a derecha: los layouts RTL aún no están soportados y están
previstos para la 1.0.

### Requisitos

- React 19 o posterior (el rango de peer es `>=19`).
- Node 22.12 o posterior para las herramientas (`engines`).
- Una versión estable actual de Chrome, Edge, Firefox o Safari: consulta
  [Navegadores soportados](#navegadores-soportados).

### Navegadores soportados

Becket UI soporta las versiones estables actuales de Chrome, Edge, Firefox y Safari. No hay números
de versión mínima: la versión soportada avanza con cada versión estable.

Los componentes dependen de tres funciones de la plataforma:

- `<dialog>`, obligatorio, sin polyfill ni alternativa.
- La Popover API (el atributo `popover`, `showPopover()`, `hidePopover()` y `togglePopover()`),
  obligatoria, sin polyfill ni alternativa.
- CSS anchor positioning, con una alternativa en JavaScript para los navegadores que aún no lo
  tienen.

## Primeros pasos con Next.js

<!-- TODO(miguel): review copy -->

Next.js App Router, en cuatro líneas:

1. `import "@becket-ui/tokens/index.css"` en `app/layout.tsx`.
2. Define `data-theme="dark"` (o `"light"`) en `<html>`.
3. No añadas ningún proveedor.
4. Importa los componentes donde los uses: los que necesitan JS en el cliente llevan su propio
   `'use client'`.

Hay una app funcionando en [apps/next-example](./apps/next-example).

## Usar Panda CSS

<!-- TODO(miguel): review copy -->

<details>
<summary>Opcional: la app ya usa Panda</summary>

```ts
import { becketPreset, becketPrefix } from "@becket-ui/tokens/preset";

// Panda 2 adds no base preset once `presets` is set: list it, or stack, flex and grid go missing.
export default defineConfig({
  presets: ["@pandacss/preset-base", becketPreset],
  prefix: becketPrefix,
  theme: { extend: { tokens: { colors: { primary: { value: "..." } } } } },
});
```

No copies el `panda.config.ts` de este repo en la app.

</details>

<details>
<summary>Exports de Panda CSS</summary>

La mayoría de las apps solo necesitan `index.css` + `@becket-ui/react`. Imports avanzados:

| Import                         | Para qué sirve                                |
| ------------------------------ | --------------------------------------------- |
| `@becket-ui/tokens/index.css`  | Tema + utilidades + recetas (por defecto)     |
| `@becket-ui/tokens/styles.css` | Solo las utilidades de Panda                  |
| `@becket-ui/tokens/css`        | `css`, `cva`, `sva`                           |
| `@becket-ui/tokens/recipes`    | Funciones de las recetas + tipos de variantes |
| `@becket-ui/tokens/patterns`   | Patrones de layout                            |
| `@becket-ui/tokens/types`      | Tipos de tokens y estilos                     |
| `@becket-ui/tokens/jsx`        | Factoría JSX de Panda                         |
| `@becket-ui/tokens/preset`     | `definePreset` + `becketPrefix`               |

</details>

## Paquetes

<!-- TODO(miguel): review copy -->

- `@becket-ui/react` — componentes de React
- `@becket-ui/tokens` — tokens, recetas y CSS precompilado
- `@becket-ui/mcp` — el servidor MCP para agentes de código

## Documentación

<!-- TODO(miguel): review copy -->

Toda la documentación enlazada está en inglés.

- [Catálogo de componentes](https://kolmenadev.github.io/becket-ui/) — Storybook (documentación
  pública temporal)
- [Theming](./docs/THEMING.md) — variables CSS de marca frente a `style` / `className` por instancia
  (sin proveedor de tema)
- [Migrar de 0.8 a 1.0](./docs/migrate/0.8-to-1.0.md) — ejecuta el codemod y luego arregla lo que no
  puede: cada cambio incompatible y alias obsoleto camino de la 1.0
- [Claude Design](./docs/CLAUDE-DESIGN.md) — sincroniza Becket en tu propio proyecto de Claude
  Design (plan Pro o Max)
- [Writing app code with Becket](./packages/react/guides/building-with-becket.md) — la guía de
  código para pantallas hechas con Becket (también la usan Claude Design y los agentes de código)
- [Estilo de código](./CONTRIBUTING.md#code-style) — cómo escribimos código en este repo y cómo
  revisar un cambio
- [Añadir un componente](./docs/ADDING-COMPONENTS.md) — los pasos desde la receta hasta npm, el
  catálogo del MCP y Claude Design
- [Servidor MCP](./packages/mcp/README.md) — conecta Claude Code, Cursor o VS Code a Becket
  (componentes, props, tokens, reglas, revisión de código)
- [Marca](./docs/BRAND.md) — el nombre, el logo de la colmena, colores y tipografía, y cómo puedes
  usarlos

## Contribuir

<!-- TODO(miguel): review copy -->

Clonar, Storybook, tests y Turbo: [CONTRIBUTING.md](./CONTRIBUTING.md).

## Licencia

<!-- TODO(miguel): review copy -->

MIT © Kolmena de Software

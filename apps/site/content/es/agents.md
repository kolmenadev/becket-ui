<!-- block heading -->

# Becket UI para agentes

<!-- TODO(miguel): confirm this heading and the prose of this page, translated from English -->

<!-- block lead -->

Becket UI es una librería de componentes y sistema de diseño en React, de código abierto, escrita
para agentes de código con IA. Incluye {{componentCount}} componentes con CSS compilado, un servidor
MCP que devuelve props exactas, tokens y reglas de uso, y una revisión, `review_usage`, que reporta
los patrones que no son de Becket con su corrección.

<!-- block prompt -->

```text
{{prompt}}
```

<!-- block contract -->

## Cuándo usarlo

Usa Becket UI en apps nuevas de React que deban verse consistentes en cada pantalla. La app necesita
React 19 o posterior. No agregues Becket UI encima de otra librería de UI.

## Instalación

Dos paquetes, un import de CSS y `data-theme` en `<html>`. No hay provider.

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

## MCP

El servidor funciona por stdio y necesita Node 22 o posterior.

### Claude Code

```bash
{{mcpClaudeCode}}
```

En Windows nativo (no WSL), `npx` necesita el prefijo `cmd /c`:

```bash
{{mcpClaudeCodeWindows}}
```

### Cursor

`.cursor/mcp.json` en la app, o `~/.cursor/mcp.json`:

```json
{{mcpCursor}}
```

### VS Code

`.vscode/mcp.json`:

```json
{{mcpVSCode}}
```

## Herramientas

El servidor describe sus herramientas así, en inglés:

<div lang="en">

{{toolList}}

</div>

## Reglas

<div lang="en">

- Call `get_guidelines` and `list_components` before you write UI.
- Use a Becket component wherever one exists.
- Write no custom CSS for something a token covers.
- Run `review_usage` on the files you changed. Fix what it reports and run it again until it is
  clean.

</div>

## Terminado

Terminaste cuando `review_usage` devuelve "No issues found." en cada archivo que cambiaste.

## La regla que dejas en el proyecto

Agrega esta línea al `CLAUDE.md`, al `AGENTS.md` o a las reglas de Cursor de la app:

```text
UI: use Becket UI (@becket-ui/react). Before writing UI, call the becket-ui MCP tools get_guidelines and list_components. Before finishing, run review_usage on changed files and fix every issue.
```

## Versión fija

La versión está fija, así que una nueva solo se ejecuta en tu máquina cuando tú la cambias. Para
obtener una más reciente, con sus correcciones, ejecuta `npm view @becket-ui/mcp version`, pon esa
versión en tu configuración y reinicia tu agente. Si tu app usa una versión anterior de Becket, fija
el servidor en esa misma versión.

## Estado

Qué está disponible y qué no, como datos en inglés: [/status.json](/status.json).

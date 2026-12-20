<!-- block display -->

Por humanos, para agentes.

<!-- TODO(miguel): confirm this line -->

<!-- block heading -->

# La librería de componentes en React para agentes de código con IA.

<!-- block lead -->

Becket UI le da al agente que construye tu app {{componentCount}} componentes, un solo conjunto de
reglas y una revisión que reporta lo que hizo mal. Cada pantalla coincide. Cada pantalla lleva tu
marca.

<!-- block actions -->

- [Copia el prompt para tu agente](#prompt)
- [Lee la guía para agentes](/es/agentes)
- [GitHub](https://github.com/kolmenadev/becket-ui)

<!-- block prompt -->

```text
{{prompt}}
```

<!-- block license -->

Código abierto, MIT.

<!-- block problem -->

## Tu IA no debería inventar tus botones.

Le pides una pantalla a un agente y te da una buena. Le pides diez y te da diez diseños: otro botón,
otro espacio, otro azul cada vez. Nada está roto y nada coincide. El agente no es descuidado. No
tiene un kit con qué construir ni contra qué revisar.

<!-- block how -->

## Lee las reglas. Construye. Revisa.

1. **Lee antes de escribir.** El agente le pregunta a Becket qué componentes existen, sus props
   exactas y las reglas para usarlos.
2. **Construye con piezas reales.** Un botón es un `Button` de Becket, y debajo un `<button>`
   nativo. Los estilos son CSS compilado; no hay nada que configurar.
3. **Revisa su propio trabajo.** `review_usage` enlista lo que se desvió, con archivo, línea y
   corrección. El agente repite hasta que la respuesta es "No issues found."

<!-- block review -->

<div lang="en">

```text
{{reviewIssues}}
```

```text
{{reviewClean}}
```

</div>

<!-- block brand -->

## Entran tus colores. Sale tu marca en todas partes.

Dale al agente tu logo o hasta tres colores. Becket deriva un tema completo, oscuro y claro, y todos
los componentes lo toman. Cambia un valor después y toda la app lo sigue.

<!-- block engineering -->

## CSS real. HTML real. Sin provider.

- Los estilos son CSS compilado, no un runtime de CSS-in-JS
- Oscuro y claro son un atributo `data-theme` y variables CSS
- Elementos nativos primero
- {{componentsUsableWithoutJSCount}} de {{componentCount}} componentes funcionan sin JavaScript, y
  {{componentsWithoutClientJSCount}} no envían nada; tu agente puede preguntar cuáles
- Dos paquetes, un import de CSS

<!-- block status -->

## Lo que ya funciona y lo que todavía no.

Becket es una versión 0.x, hecha por una persona, en abierto. Esta tabla se mantiene al día.

{{homeStatusTable}}

[Ve el estado completo](/es/estado)

<!-- block faq -->

## Preguntas

### ¿Qué es Becket UI?

Una librería de componentes y sistema de diseño en React, de código abierto, escrita para agentes de
código con IA: componentes, reglas de uso que un agente puede leer y una revisión de lo que escribe.

### ¿Con qué agentes funciona?

Está hecho para agentes que usan servidores MCP.

<!-- TODO(miguel): review copy -->

### ¿Necesito saber React?

No. Necesitas un agente que pueda instalar paquetes.

### ¿Puedo usarlo en una app que ya tiene una librería de UI?

Becket está hecho para proyectos nuevos. No está diseñado para ir encima de otra librería.

<!-- block faq-accessibility -->

### ¿Es accesible?

La conformidad aún no está verificada. El README lo dice así:
<span lang="en">{{accessibilityStatement}}</span>

<!-- TODO(miguel): confirm this answer; the statement stays in English because it must be exact -->

<!-- block faq-javascript -->

### ¿Envía JavaScript?

{{componentsWithoutClientJSCount}} de {{componentCount}} componentes no envían nada, y
{{componentsUsableWithoutJSCount}} funcionan sin él. El resto lleva solo lo que necesita, y
[la página de estado](/es/estado#javascript-en-el-cliente-por-componente) los enlista.

<!-- block faq-price -->

### ¿Es gratis?

Sí. Licencia MIT, publicado por Kolmena.

<!-- block closing -->

Becket lo mantiene todo unido.

[Copia el prompt para tu agente](#prompt)

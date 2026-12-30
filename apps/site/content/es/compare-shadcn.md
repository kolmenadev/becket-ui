<!-- block heading -->

# Becket UI o shadcn/ui: cuál elegir

<!-- TODO(miguel): confirm this heading and the prose of this page, translated from English -->

<!-- block lead -->

Elige Becket UI si un agente de código escribe tu nueva app de React y quieres que cada pantalla
salga de un solo kit y se revise contra sus reglas. Elige shadcn/ui si TODO(miguel): verify, el caso
en que es la mejor opción. Cada respuesta de la tabla enlaza a su fuente y muestra el día en que se
revisó.

<!-- block facts -->

## Los hechos

| Pregunta                                    | Becket UI                                                                                                                                                                                                   | shadcn/ui                                                                                             | Revisado     |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------ |
| Cómo llegan sus estilos al navegador        | [Como CSS compilado, sin runtime de CSS-in-JS](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/package.json)                                                       | TODO(miguel): verify, cómo se escriben sus estilos y si algún código de estilos corre en el navegador | TODO(miguel) |
| Qué configura una app para su tema          | [Un atributo `data-theme` y variables CSS; sin provider](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md)                                                         | TODO(miguel): verify, si una app necesita un provider y cómo define sus colores                       | TODO(miguel) |
| Qué funciona sin JavaScript en el navegador | [{{componentsUsableWithoutJSCount}} de {{componentCount}} componentes; {{componentsWithoutClientJSCount}} no envían nada]({{siteURL}}/facts.json)                                                           | TODO(miguel): verify, cuáles de sus componentes necesitan JavaScript en el navegador                  | TODO(miguel) |
| Qué le da a un agente de código             | [Un servidor MCP con {{mcpToolCount}} herramientas; una de ellas revisa el código que escribió el agente](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/mcp/README.md) | TODO(miguel): verify, si tiene un servidor MCP o reglas para agentes, y si revisa lo que escriben     | TODO(miguel) |
| Licencia                                    | [MIT](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/LICENSE)                                                                                                                    | TODO(miguel): verify, su licencia                                                                     | TODO(miguel) |

<!-- block others-better -->

## Lo que shadcn/ui hace mejor

TODO(miguel): verify, al menos una cosa que shadcn/ui hace mejor, con su fuente.

[La página de estado](/es/estado) dice qué no hace Becket UI todavía.

<!-- block becket-only -->

## Lo que hace Becket UI y shadcn/ui no

- Deriva un tema completo, oscuro y claro, de uno a tres colores de marca. TODO(miguel): verify, que
  shadcn/ui no lo hace.
- Su herramienta `review_usage` reporta lo que un agente hizo mal, con archivo, línea y corrección.
  TODO(miguel): verify, que shadcn/ui no tiene una revisión así.

<!-- block last-checked -->

## Última revisión

Becket UI, versión {{version}}: 2026-12-30. shadcn/ui: TODO(miguel), con la versión revisada.

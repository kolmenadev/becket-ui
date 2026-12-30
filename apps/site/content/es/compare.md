<!-- block heading -->

# Becket UI comparado con shadcn/ui, Mantine, MUI y Astryx

<!-- TODO(miguel): confirm this heading and the prose of this page, translated from English -->

<!-- block lead -->

Elige Becket UI si un agente de código escribe tu nueva app de React y quieres que cada pantalla
salga de un solo kit y se revise contra sus reglas. Cuándo elegir cada una de las otras sigue en
TODO(miguel): verify. Cada respuesta de abajo enlaza a su fuente y muestra el día en que alguien la
revisó.

<!-- block facts -->

## Cómo llegan sus estilos al navegador

| Librería  | Respuesta, con enlace a su fuente                                                                                                                     | Revisado     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [Como CSS compilado, sin runtime de CSS-in-JS](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/react/package.json) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify, cómo se escriben sus estilos y si algún código de estilos corre en el navegador                                                 | TODO(miguel) |
| Mantine   | TODO(miguel): verify, cómo se escriben sus estilos y si algún código de estilos corre en el navegador                                                 | TODO(miguel) |
| MUI       | TODO(miguel): verify, cómo se escriben sus estilos y si algún código de estilos corre en el navegador                                                 | TODO(miguel) |
| Astryx    | TODO(miguel): verify, cómo se escriben sus estilos y si algún código de estilos corre en el navegador                                                 | TODO(miguel) |

## Qué configura una app para su tema

| Librería  | Respuesta, con enlace a su fuente                                                                                                                   | Revisado     |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [Un atributo `data-theme` y variables CSS; sin provider](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/docs/THEMING.md) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify, si una app necesita un provider y cómo define sus colores                                                                     | TODO(miguel) |
| Mantine   | TODO(miguel): verify, si una app necesita un provider y cómo define sus colores                                                                     | TODO(miguel) |
| MUI       | TODO(miguel): verify, si una app necesita un provider y cómo define sus colores                                                                     | TODO(miguel) |
| Astryx    | TODO(miguel): verify, si una app necesita un provider y cómo define sus colores                                                                     | TODO(miguel) |

## Qué funciona sin JavaScript en el navegador

| Librería  | Respuesta, con enlace a su fuente                                                                                                                 | Revisado     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [{{componentsUsableWithoutJSCount}} de {{componentCount}} componentes; {{componentsWithoutClientJSCount}} no envían nada]({{siteURL}}/facts.json) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify, cuáles de sus componentes necesitan JavaScript en el navegador                                                              | TODO(miguel) |
| Mantine   | TODO(miguel): verify, cuáles de sus componentes necesitan JavaScript en el navegador                                                              | TODO(miguel) |
| MUI       | TODO(miguel): verify, cuáles de sus componentes necesitan JavaScript en el navegador                                                              | TODO(miguel) |
| Astryx    | TODO(miguel): verify, cuáles de sus componentes necesitan JavaScript en el navegador                                                              | TODO(miguel) |

## Qué le da a un agente de código

| Librería  | Respuesta, con enlace a su fuente                                                                                                                                                                           | Revisado     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [Un servidor MCP con {{mcpToolCount}} herramientas; una de ellas revisa el código que escribió el agente](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/packages/mcp/README.md) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify, si tiene un servidor MCP o reglas para agentes, y si revisa lo que escriben                                                                                                           | TODO(miguel) |
| Mantine   | TODO(miguel): verify, si tiene un servidor MCP o reglas para agentes, y si revisa lo que escriben                                                                                                           | TODO(miguel) |
| MUI       | TODO(miguel): verify, si tiene un servidor MCP o reglas para agentes, y si revisa lo que escriben                                                                                                           | TODO(miguel) |
| Astryx    | TODO(miguel): verify, si tiene un servidor MCP o reglas para agentes, y si revisa lo que escriben                                                                                                           | TODO(miguel) |

## Licencia

| Librería  | Respuesta, con enlace a su fuente                                                        | Revisado     |
| --------- | ---------------------------------------------------------------------------------------- | ------------ |
| Becket UI | [MIT](https://github.com/kolmenadev/becket-ui/blob/@becket-ui/react@{{version}}/LICENSE) | 2026-12-30   |
| shadcn/ui | TODO(miguel): verify, su licencia                                                        | TODO(miguel) |
| Mantine   | TODO(miguel): verify, su licencia                                                        | TODO(miguel) |
| MUI       | TODO(miguel): verify, su licencia                                                        | TODO(miguel) |
| Astryx    | TODO(miguel): verify, su licencia                                                        | TODO(miguel) |

<!-- block others-better -->

## Lo que las otras hacen mejor

- **shadcn/ui:** TODO(miguel): verify, qué hace mejor que Becket UI, con su fuente.
- **Mantine:** TODO(miguel): verify, qué hace mejor que Becket UI, con su fuente.
- **MUI:** TODO(miguel): verify, qué hace mejor que Becket UI, con su fuente.
- **Astryx:** TODO(miguel): verify, qué hace mejor que Becket UI, con su fuente.

[La página de estado](/es/estado) dice qué no hace Becket UI todavía.

<!-- block becket-only -->

## Lo que hace Becket UI y las otras no

- Deriva un tema completo, oscuro y claro, de uno a tres colores de marca. TODO(miguel): verify, que
  ninguna de las otras lo hace.
- Su herramienta `review_usage` reporta lo que un agente hizo mal, con archivo, línea y corrección.
  TODO(miguel): verify, que ninguna de las otras lo hace.

<!-- block one-to-one -->

## Una a una

- [Becket UI o shadcn/ui](/es/comparar/shadcn)
- [Becket UI o Astryx](/es/comparar/astryx)

<!-- block last-checked -->

## Última revisión

Becket UI, versión {{version}}: 2026-12-30. Las otras: TODO(miguel).

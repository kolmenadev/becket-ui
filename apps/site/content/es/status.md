<!-- block heading -->

# Estado de Becket UI

<!-- TODO(miguel): confirm this heading and the prose of this page -->

<!-- block lead -->

Becket UI {{version}} es una versión 0.x, hecha por una persona, en abierto. Esta página enlista
cada afirmación del sitio: qué está disponible, qué está contado, qué está en proceso y qué no se ha
medido. Cada afirmación enlaza a su evidencia y muestra el día en que se revisó por última vez.

<!-- block claims -->

## Afirmaciones

{{statusTable}}

Las mismas filas, en inglés, están en [/status.json](/status.json).

<!-- block open-findings -->

## Hallazgos abiertos de accesibilidad

Planeado. Los hallazgos se publicarán aquí; todavía no están publicados.

<!-- block client-javascript -->

## JavaScript en el cliente, por componente

| JavaScript en el navegador                                         | Componentes                        |
| ------------------------------------------------------------------ | ---------------------------------- |
| Ninguno                                                            | {{componentsWithoutClientJSNames}} |
| Opcional: funciona completo sin él                                 | {{componentsOptionalJSNames}}      |
| Mejorado: se puede usar sin él, y agrega comportamiento de teclado | {{componentsEnhancedJSNames}}      |
| Requerido                                                          | {{componentsRequiredJSNames}}      |

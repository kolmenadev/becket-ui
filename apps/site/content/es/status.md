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

{{componentsUsableWithoutJSCount}} de {{componentCount}} componentes funcionan sin JavaScript en el
navegador. {{componentsWithoutClientJSCount}} de ellos no envían nada.

### {{componentsWithoutClientJSCount}} no envían nada

{{componentsWithoutClientJSNames}}

### {{componentsOptionalJSCount}} funcionan completos sin él

{{componentsOptionalJSNames}}

### {{componentsEnhancedJSCount}} se pueden usar sin él, y agrega comportamiento de teclado

{{componentsEnhancedJSNames}}

### {{componentsRequiredJSCount}} lo necesitan

{{componentsRequiredJSNames}}

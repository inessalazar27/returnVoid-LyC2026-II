# AERO-NOEL · Simulador 3D de dron navideño

Refactorización multi-archivo del simulador AERO-NOEL. El objetivo es conservar
exactamente la lógica, los mensajes, la gramática del DSL y el aspecto visual del
archivo original, organizando el código en módulos ES con dependencias en una
sola dirección.

El archivo original se conserva sin modificaciones en
`original/aero_noel_original.html`.

## Requisitos

- Node.js 18 o superior.
- npm.

## Instalación

Desde la carpeta `aero-noel`:

```bash
cd "TEMA2/Retos para pro - actividad III/aero-noel"
npm install
```

La versión de three.js está fijada de forma exacta en `package.json`:

```json
"three": "0.128.0"
```

## Ejecución

```bash
npm run dev
```

Vite abrirá el simulador en el navegador. También se puede servir la carpeta con
cualquier servidor estático que respete los módulos ES.

## Build

```bash
npm run build
npm run preview
```

## Tests

```bash
npm test
```

Los tests usan `node:test` y cubren:

- tokenización del Escenario A;
- detección de errores del parser (falta `fin_si`, símbolo inválido y lexema
  reservado usado como variable);
- ejecución de programas simples con una API de dron simulada.

## Arquitectura

```text
src/
├─ config.js          Constantes de lógica, cámara, colores y umbrales.
├─ main.js            Arranque, controladores y bucle update()/render().
├─ dsl/               Lexer, parser, intérprete y ejemplos. Sin three.js ni DOM.
├─ sim/               Estado, API del dron y datos lógicos. Sin three.js ni DOM.
├─ render/            Escena three.js, cámara, cielo, terreno, luces, dron,
│  └─ props/          árboles, muñecos de nieve, casas y regalos.
├─ ui/                Editor, telemetría y log. Solo DOM.
└─ utils/             RNG determinista, texturas, bus de eventos.
```

La simulación no crea objetos 3D. Cuando se libera carga, `sim/drone-api.js`
emite `gift:dropped` y `house:delivered`; `render/effects.js` escucha esos
eventos y crea el regalo o actualiza el anillo de la casa. El reinicio se
comunica con `world:reset`.

## Sintaxis del DSL

### Tokens

- Comentarios: `#` hasta el final de la línea.
- Números: enteros o decimales; se admite el sufijo `m`, `%` o `s`, que se
  ignora en el valor numérico.
- Cadenas: entre comillas dobles, sin saltos de línea.
- Identificadores: letras Unicode, dígitos y `_`; no pueden empezar por dígito.
- Operadores: `<=`, `>=`, `==`, `!=`, `+`, `-`, `*`, `/`, `<`, `>`, `=`, `(`,
  `)`, `,`.

### Palabras reservadas

`si`, `entonces`, `sino_si`, `sino`, `fin_si`, `mientras`, `hacer`,
`fin_mientras`, `y`, `o`, `no`, `verdadero`, `falso`.

### Acciones reservadas

`armar_motores`, `desarmar_motores`, `despegar`, `mover_a`,
`aterrizar_seguro`, `activar_retorno_base`, `liberar_carga`, `registrar`,
`esperar`.

### Sensores reservados

`leer_altitud`, `leer_bateria`, `distancia_obstaculo`, `leer_x`, `leer_y`.

### Estructuras

```text
si condición entonces
  instrucciones
sino_si otra_condición entonces
  instrucciones
sino
  instrucciones
fin_si

mientras condición hacer
  instrucciones
fin_mientras
```

Asignación:

```text
variable = expresión
```

Llamada a acción:

```text
nombre_accion(argumento1, argumento2)
```

Operadores lógicos y de comparación: `y`, `o`, `no`, `<`, `>`, `<=`, `>=`,
`==`, `!=`. Aritméticos: `+`, `-`, `*`, `/`.

## Escenarios

- **Escenario A**: patrulla, evasión de obstáculos y retorno a base cuando la
  batería es crítica.
- **Escenario B**: despegue, navegación hasta dos casas, entrega de regalos y
  retorno a base.

## Controles

- Arrastrar con el ratón sobre el canvas: orbitar la cámara.
- Rueda del ratón sobre el canvas: zoom.
- Botón `🎥 Cámara`: alternar cámara de seguimiento y cámara libre.
- Tecla `L`: ciclar la exposición del tone mapping.
- Botones `▶ Ejecutar`, `■ Detener` y `↺ Reiniciar`: ejecutar, detener y
  reiniciar el mundo.

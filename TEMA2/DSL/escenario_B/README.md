# Escenario B · NOEL

Programa de ejemplo de la **Actividad III** del Tema 2, escrito con la sintaxis
de NOEL definida por Ines en `Actividad_III_NOEL_Ines.docx`.

Archivo principal: `escenario_B.noel`.

## Qué hace el programa

Implementa el Escenario Operativo B del enunciado: misión de entrega con
respuesta ante un entorno variable.

1. Revisa batería y despeje mínimo antes de despegar.
2. Arma motores, despega y vuela al punto objetivo.
3. Durante la aproximación verifica batería, obstáculo y posición dentro de un
   margen; reintenta hasta 3 veces si la condición es adversa.
4. Si la ruta es segura: libera el regalo, registra el evento y continúa al
   siguiente punto de control.
5. Si la condición adversa persiste: ejecuta el plan alternativo (punto de
   espera y aterrizaje seguro) y cancela la misión.
6. Todos los caminos pasan por `aterrizar_seguro` antes de terminar.

## Cómo cumple las reglas semánticas

| Regla | Dónde se cumple |
|---|---|
| 1 | Solo compara distancias con distancias y porcentajes con porcentajes |
| 3 | Las condiciones de `si` y `mientras` son booleanas |
| 4 | `^bateria_min` vale 25 %, dentro de 0 a 100 |
| 5 | `armar_motores` va antes de `despegar` y de `mover_a` |
| 6 | Todas las salidas pasan por `aterrizar_seguro` |
| 7 | `mover_a` con un argumento usa chimeneas (`&destino`, `&siguiente`, `&espera`, `polo_norte`) |
| 8 | No hay sentencias después de `cancelar_navidad` en su bloque |
| 9 | `regalo` se declara con 4.5 kg antes de `liberar_carga` |

## Validación

Cuando Ines suba el validador `noel_lexer.py`, se puede pasar el programa por
sus tres niveles (léxico, sintáctico y semántico). Por ahora el archivo no está
en el repositorio.

El enunciado no exige un intérprete ni ejecutar el DSL en un dron real: este
programa es el ejemplo que va en el informe y se explica en la defensa.

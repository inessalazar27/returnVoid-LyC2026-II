# Benchmark en Mojo · Tema 2

Conteo de números primos hasta **N = 2.000.000** con división de prueba y bucles
escalares. Resultado correcto: **148.933 primos**.

Todo el programa está en `primos.mojo`.

## Requisitos

- WSL Ubuntu con el proyecto pixi de `TEMA2`.
- Dependencias ya agregadas en `TEMA2/pixi.toml`: `mojo`, `c-compiler` y
  `sysroot_linux-64=2.39` (estas dos últimas hacen falta para `mojo build`).

## Compilar y ejecutar

Desde `TEMA2`:

```bash
pixi run mojo build Actividad2/mojo/primos.mojo -o Actividad2/mojo/primos
./Actividad2/mojo/primos
```

También se puede compilar y ejecutar de una vez (JIT):

```bash
pixi run mojo run Actividad2/mojo/primos.mojo
```

> Para la tabla de benchmark usa el binario de `mojo build`, no `mojo run`:
> el modo JIT infla la memoria pico porque incluye el compilador en el mismo
> proceso.

## Qué hace el programa

1. Hace una corrida de calentamiento (no cronometrada).
2. Ejecuta **10 corridas** y valida que cada una dé 148.933.
3. Muestra tiempo promedio, mínimo y máximo.
4. Muestra la **memoria pico** leyendo `VmHWM` de `/proc/self/status`.

## Referencia medida en esta WSL

- Resultado: 148.933 primos
- Tiempo promedio: ~197 ms
- Memoria pico: ~10.9 MB

Estos valores cambian según el equipo; anota tu CPU, RAM y versión de Ubuntu
para el informe.

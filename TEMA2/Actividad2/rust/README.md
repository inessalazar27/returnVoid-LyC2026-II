# Benchmark en Rust · Tema 2

Conteo de números primos hasta **N = 2.000.000** con división de prueba y bucles
escalares (sin NumPy ni vectorización). Resultado correcto: **148.933 primos**.

Todo el programa está en un solo archivo: `rust.rs`. No hace falta Cargo ni
carpetas `src/` / `target/`.

## Requisitos

- Rust instalado (`rustc`). Probado con Rust 1.100.

## Compilar y ejecutar (Windows)

Desde esta carpeta (`TEMA2/Actividad2/rust`):

```powershell
rustc --edition 2021 -C opt-level=3 rust.rs -o rust.exe
.\rust.exe
```

## Qué hace el programa

1. Hace una corrida de calentamiento (no cronometrada).
2. Ejecuta **10 corridas** del conteo y valida que cada una dé 148.933.
3. Muestra tiempo promedio, mínimo y máximo, además de la **memoria pico**
   del proceso (API `GetProcessMemoryInfo` de Windows).
4. Imprime el tiempo de cada corrida.

## Algoritmo

```rust
fn es_primo(n: u64) -> bool {
    if n < 2 { return false; }
    if n % 2 == 0 { return n == 2; }
    let mut divisor = 3;
    while divisor * divisor <= n {
        if n % divisor == 0 { return false; }
        divisor += 2;
    }
    true
}
```

Se revisa el 2 aparte y luego solo los divisores impares hasta la raíz cuadrada.
Es el mismo algoritmo escalar que se usa en R, Python y Mojo.

## Para la tabla de benchmark

Antes de medir, anotar el hardware y el sistema operativo:

- CPU (modelo y núcleos)
- RAM total
- Sistema operativo y versión

Recomendaciones: cerrar aplicaciones de fondo, compilar con `-C opt-level=3`
y reportar el promedio de las 10 corridas que imprime el programa.

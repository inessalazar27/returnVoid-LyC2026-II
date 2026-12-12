//! conteo de numeros primos hasta N = 2.000.000.
//!
//! debe dar 148.933 primos.
//!
//! Compilar y ejecutar (Windows):
//!   rustc --edition 2021 -C opt-level=3 rust.rs -o rust.exe
//!   .\rust.exe
//!
//! El programa hace una corrida de calentamiento y luego 10 corridas
//! cronometradas, e informa tiempo promedio/minimo/maximo y memoria pico.

use std::hint::black_box;
use std::time::{Duration, Instant};

/// limite del conteo
const N: u64 = 2_000_000;

/// numero correcto
const ESPERADO: u64 = 148_933;

/// cantidad de corridas
const CORRIDAS: usize = 10;

/// determina si n es primo por division de prueba.
///
/// revisa el 2 aparte y luego solo los divisores impares desde 3 hasta
/// la raiz cuadrada de `n`. Es un bucle escalar puro, igual en los cuatro
/// lenguajes del benchmark.
fn es_primo(n: u64) -> bool {
    if n < 2 {
        return false;
    }
    if n % 2 == 0 {
        return n == 2;
    }

    let mut divisor = 3;
    while divisor * divisor <= n {
        if n % divisor == 0 {
            return false;
        }
        divisor += 2;
    }
    true
}

/// cuenta cuantos primos hay entre 2 y el limite
fn contar_primos(limite: u64) -> u64 {
    let mut total = 0;
    let mut n = 2;
    while n <= limite {
        if es_primo(n) {
            total += 1;
        }
        n += 1;
    }
    total
}

/// memoria pico del proceso en MB (Windows o Linux).
#[cfg(target_os = "windows")]
fn memoria_pico_mb() -> Option<f64> {
    use std::mem::{size_of, zeroed};

    /// Equivalente a PROCESS_MEMORY_COUNTERS de la API de Windows.
    #[repr(C)]
    struct ProcessMemoryCounters {
        cb: u32,
        page_fault_count: u32,
        peak_working_set_size: usize,
        working_set_size: usize,
        quota_peak_paged_pool_usage: usize,
        quota_paged_pool_usage: usize,
        quota_peak_non_paged_pool_usage: usize,
        quota_non_paged_pool_usage: usize,
        pagefile_usage: usize,
        peak_pagefile_usage: usize,
    }

    extern "system" {
        fn GetCurrentProcess() -> isize;
        fn K32GetProcessMemoryInfo(
            process: isize,
            counters: *mut ProcessMemoryCounters,
            cb: u32,
        ) -> i32;
    }

    // se pasa un puntero valido a una estructura inicializada en cero
    unsafe {
        let mut contadores: ProcessMemoryCounters = zeroed();
        contadores.cb = size_of::<ProcessMemoryCounters>() as u32;
        let ok = K32GetProcessMemoryInfo(GetCurrentProcess(), &mut contadores, contadores.cb);
        if ok != 0 {
            Some(contadores.peak_working_set_size as f64 / (1024.0 * 1024.0))
        } else {
            None
        }
    }
}

/// memoria pico del proceso en MB leyendo /proc/self/status.
#[cfg(target_os = "linux")]
fn memoria_pico_mb() -> Option<f64> {
    let estado = std::fs::read_to_string("/proc/self/status").ok()?;

    for linea in estado.lines() {
        if let Some(resto) = linea.strip_prefix("VmHWM:") {
            let kb: f64 = resto.split_whitespace().next()?.parse().ok()?;
            return Some(kb / 1024.0);
        }
    }

    None
}

#[cfg(not(any(target_os = "windows", target_os = "linux")))]
fn memoria_pico_mb() -> Option<f64> {
    None
}

fn main() {
    // Calentamiento: no se mide, solo prepara cache/CPU.
    let calentamiento = contar_primos(black_box(N));
    assert_eq!(
        calentamiento, ESPERADO,
        "El algoritmo no dio el resultado esperado"
    );

    let mut tiempos: Vec<Duration> = Vec::with_capacity(CORRIDAS);
    let mut resultado = 0;

    for _ in 0..CORRIDAS {
        let inicio = Instant::now();
        resultado = contar_primos(black_box(N));
        let duracion = inicio.elapsed();
        tiempos.push(duracion);

        assert_eq!(
            resultado, ESPERADO,
            "Corrida incorrecta: se esperaban {ESPERADO} primos y se obtuvieron {resultado}"
        );
    }

    let total: Duration = tiempos.iter().sum();
    let promedio = total / CORRIDAS as u32;
    let minimo = *tiempos.iter().min().unwrap();
    let maximo = *tiempos.iter().max().unwrap();

    println!("=== Benchmark: primos hasta {N} (Rust) ===");
    println!("Resultado: {resultado} primos (correcto)");
    println!("Corridas: {CORRIDAS}");
    println!("Tiempo promedio: {:.3} ms", promedio.as_secs_f64() * 1000.0);
    println!("Tiempo minimo:   {:.3} ms", minimo.as_secs_f64() * 1000.0);
    println!("Tiempo maximo:   {:.3} ms", maximo.as_secs_f64() * 1000.0);

    match memoria_pico_mb() {
        Some(mb) => println!("Memoria pico:    {mb:.2} MB"),
        None => println!("Memoria pico:    no disponible en esta plataforma"),
    }

    print!("Tiempos por corrida (ms):");
    for t in &tiempos {
        print!(" {:.3}", t.as_secs_f64() * 1000.0);
    }
    println!();
}

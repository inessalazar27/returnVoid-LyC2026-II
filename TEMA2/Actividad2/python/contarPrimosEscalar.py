import ctypes
import os
import sys
import time


N = 2_000_000
ESPERADO = 148_933
CORRIDAS = 10


def esPrimoEscalar(num: int) -> bool:
    if num < 2:
        return False
    if num == 2:
        return True
    if num % 2 == 0:
        return False

    divisor = 3
    while divisor * divisor <= num:
        if num % divisor == 0:
            return False
        divisor += 2

    return True


def contarPrimosEscalar(limite: int) -> int:
    total = 0
    for n in range(2, limite + 1):
        if esPrimoEscalar(n):
            total += 1
    return total


class _ProcessMemoryCounters(ctypes.Structure):
    _fields_ = [
        ("cb", ctypes.c_ulong),
        ("PageFaultCount", ctypes.c_ulong),
        ("PeakWorkingSetSize", ctypes.c_size_t),
        ("WorkingSetSize", ctypes.c_size_t),
        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
        ("PagefileUsage", ctypes.c_size_t),
        ("PeakPagefileUsage", ctypes.c_size_t),
    ]


def _memoria_windows() -> float | None:
    try:
        kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel32.GetCurrentProcess.restype = ctypes.c_void_p

        funcion = getattr(kernel32, "K32GetProcessMemoryInfo", None)
        if funcion is None:
            psapi = ctypes.WinDLL("psapi", use_last_error=True)
            funcion = psapi.GetProcessMemoryInfo

        funcion.argtypes = [
            ctypes.c_void_p,
            ctypes.POINTER(_ProcessMemoryCounters),
            ctypes.c_ulong,
        ]
        funcion.restype = ctypes.c_int

        contadores = _ProcessMemoryCounters()
        contadores.cb = ctypes.sizeof(contadores)

        ok = funcion(
            kernel32.GetCurrentProcess(),
            ctypes.byref(contadores),
            contadores.cb,
        )
        if ok:
            return contadores.PeakWorkingSetSize / (1024.0 * 1024.0)
    except Exception:
        return None

    return None


def _memoria_linux() -> float | None:
    try:
        with open("/proc/self/status", "r", encoding="utf-8") as archivo:
            for linea in archivo:
                if linea.startswith("VmHWM:"):
                    return float(linea.split()[1]) / 1024.0
    except OSError:
        pass

    return None


def memoria_pico_mb() -> float | None:
    if os.name == "nt":
        return _memoria_windows()

    if sys.platform.startswith("linux"):
        return _memoria_linux()

    if sys.platform == "darwin":
        import resource

        return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1024.0 * 1024.0)

    return None


def main() -> int:
    print(f"=== Benchmark: primos hasta {N} (Python) ===")

    calentamiento = contarPrimosEscalar(N)
    if calentamiento != ESPERADO:
        print(f"Error: se esperaban {ESPERADO} primos y se obtuvieron {calentamiento}")
        return 1

    tiempos = []
    resultado = 0

    for i in range(CORRIDAS):
        inicio = time.perf_counter_ns()
        resultado = contarPrimosEscalar(N)
        fin = time.perf_counter_ns()

        if resultado != ESPERADO:
            print(f"Error en la corrida {i + 1}: se obtuvieron {resultado} primos")
            return 1

        tiempos.append((fin - inicio) / 1_000_000.0)
        print(f"Corrida {i + 1:2d}: {tiempos[-1]:.3f} ms")

    promedio = sum(tiempos) / len(tiempos)
    minimo = min(tiempos)
    maximo = max(tiempos)
    memoria = memoria_pico_mb()

    print(f"Resultado: {resultado} primos (correcto)")
    print(f"Corridas: {CORRIDAS}")
    print(f"Tiempo promedio: {promedio:.3f} ms")
    print(f"Tiempo minimo:   {minimo:.3f} ms")
    print(f"Tiempo maximo:   {maximo:.3f} ms")

    if memoria is None:
        print("Memoria pico:    no disponible")
    else:
        print(f"Memoria pico:    {memoria:.2f} MB")

    print("Tiempos por corrida (ms): " + " ".join(f"{t:.3f}" for t in tiempos))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

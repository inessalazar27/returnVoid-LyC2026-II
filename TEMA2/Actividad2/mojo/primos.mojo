from std.pathlib import Path
from std.time import perf_counter_ns

comptime N = 2_000_000
comptime ESPERADO = 148_933
comptime CORRIDAS = 10

# division de prueba
def es_primo(n: Int) -> Bool:
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    var d = 3
    while d * d <= n:
        if n % d == 0:
            return False
        d += 2
    return True

def contar_primos(limite: Int) -> Int:
    var total = 0
    var n = 2
    while n <= limite:
        if es_primo(n):
            total += 1
        n += 1
    return total

# memoria pico en mb
def memoria_pico_mb() raises -> Float64:
    var estado = Path("/proc/self/status").read_text()
    for linea in estado.split("\n"):
        if linea.startswith("VmHWM:"):
            var partes = linea.split()
            return Float64(partes[1]) / 1024.0
    return 0.0

def main() raises:
    # calentamiento
    var calentamiento = contar_primos(N)
    if calentamiento != ESPERADO:
        print("resultado incorrecto:", calentamiento)
        return

    var tiempos = List[Int]()
    var resultado = 0
    for _ in range(CORRIDAS):
        var inicio = perf_counter_ns()
        resultado = contar_primos(N)
        var fin = perf_counter_ns()
        tiempos.append(fin - inicio)
        if resultado != ESPERADO:
            print("corrida incorrecta:", resultado)
            return

    var suma = 0
    var minimo = tiempos[0]
    var maximo = tiempos[0]
    for t in tiempos:
        suma += t
        if t < minimo:
            minimo = t
        if t > maximo:
            maximo = t
    var promedio = suma // CORRIDAS

    print("=== benchmark primos hasta", N, "mojo ===")
    print("resultado:", resultado, "primos")
    print("corridas:", CORRIDAS)
    print("tiempo promedio ms:", Float64(promedio) / 1_000_000.0)
    print("tiempo minimo ms:", Float64(minimo) / 1_000_000.0)
    print("tiempo maximo ms:", Float64(maximo) / 1_000_000.0)
    print("memoria pico mb:", memoria_pico_mb())

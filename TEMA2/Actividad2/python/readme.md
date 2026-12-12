# Benchmark en Python — Conteo de Números Primos (Bucles Escalares)

Implementación en **Python** del algoritmo de conteo de números primos hasta $N = 2.000.000$ mediante división de prueba utilizando exclusivamente **bucles escalares** (sin NumPy ni operaciones vectorizadas).

- **Resultado esperado:** `148933`
- **Responsable del código:** Patricia
- **Mediciones finales (tabla comparativa):** Inés

---

## 1. Requisitos previos (Windows)

1. Tener instalado **Python 3.x** desde [python.org](https://www.python.org/).
2. Verificar que `python` (o `py`) esté disponible en el `Path` de Windows:

```powershell
python --version

## 2. Para Correrlo desde la terminal 
    python TEMA2/Actividad2/python/contarPrimosEscalar.py

## 3. Para probar los tiempos en la terminal correr el siguiente codigo:

$scriptPath = "TEMA2/Actividad2/python/contarPrimosEscalar.py"
$corridas = 10
$tiempos = @()
$memorias = @()

Write-Output "=== Iniciando benchmark de Python ($corridas corridas) ==="

for ($i = 1; $i -le $corridas; $i++) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $proc = Start-Process -FilePath "python.exe" -ArgumentList $scriptPath -NoNewWindow -PassThru
    $picoBytes = 0

    while (-not $proc.HasExited) {
        $proc.Refresh()
        if ($proc.WorkingSet64 -gt $picoBytes) {
            $picoBytes = $proc.WorkingSet64
        }
        Start-Sleep -Milliseconds 50
    }
    $sw.Stop()

    $tiempoMs = [math]::Round($sw.Elapsed.TotalMilliseconds, 2)
    $picoMB = [math]::Round($picoBytes / 1MB, 2)

    $tiempos += $tiempoMs
    $memorias += $picoMB

    Write-Output "Corrida $i -> Tiempo: $tiempoMs ms | Memoria pico: $picoMB MB"
}

$promedioTiempo = [math]::Round(($tiempos | Measure-Object -Average).Average, 2)
$maxMemoria = [math]::Round(($memorias | Measure-Object -Maximum).Maximum, 2)
$promedioMemoria = [math]::Round(($memorias | Measure-Object -Average).Average, 2)

Write-Output "--------------------------------------------------"
Write-Output "Tiempo promedio ($corridas corridas): $promedioTiempo ms"
Write-Output "Memoria pico máxima: $maxMemoria MB (Promedio: $promedioMemoria MB)"
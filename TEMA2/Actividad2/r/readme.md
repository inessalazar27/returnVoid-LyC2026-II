# Benchmark en R — Conteo de Números Primos (Bucles Escalares)

Implementación en **R** del algoritmo de conteo de números primos hasta $N = 2.000.000$ mediante división de prueba utilizando exclusivamente **bucles escalares** (sin vectorización).

- **Resultado esperado:** `148933`
- **Responsable del código:** Patricia
- **Mediciones finales (tabla comparativa):** Inés

---

## 1. Requisitos previos (Windows)

1. Tener instalado **R base** desde (https://cran.r-project.org/).
2. Verificar que la carpeta `bin` de R (por ejemplo, `C:\Program Files\R\R-4.6.2\bin`) esté agregada a la variable de entorno `Path` del sistema para poder invocar `Rscript` desde cualquier terminal.

Para comprobar la instalación en PowerShell:

```powershell
Rscript --version

## 2. Para correrlo en la terminal

   Rscript TEMA2/Actividad2/r/contarPrimosEscalar.R

## 3. Medición de tiempo promedio (ms) y memoria pico (MB) en PowerShell
   En la raíz del repositorio y ejecutar el siguiente bloque:

   $scriptPath = "TEMA2/Actividad2/r/contarPrimosEscalar.R"
$corridas = 10
$tiempos = @()$memorias = @()

Write-Output "=== Iniciando benchmark de R ($corridas corridas) ==="

for ($i = 1; $i -le $corridas; $i++) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()$proc = Start-Process -FilePath "Rscript.exe" -ArgumentList $scriptPath -NoNewWindow -PassThru$picoBytes = 0

    while (-not $proc.HasExited) {$proc.Refresh()
        if ($proc.WorkingSet64 -gt$picoBytes) {
            $picoBytes =$proc.WorkingSet64
        }
        Start-Sleep -Milliseconds 50
    }
    $sw.Stop()

    $tiempoMs = [math]::Round($sw.Elapsed.TotalMilliseconds, 2)
    $picoMB = [math]::Round($picoBytes / 1MB, 2)

    $tiempos +=$tiempoMs
    $memorias +=$picoMB

    Write-Output "Corrida $i -> Tiempo: $tiempoMs ms \vert{} Memoria pico:$picoMB MB"
}

$promedioTiempo = [math]::Round(($tiempos | Measure-Object -Average).Average, 2)
$maxMemoria = [math]::Round(($memorias | Measure-Object -Maximum).Maximum, 2)
$promedioMemoria = [math]::Round(($memorias | Measure-Object -Average).Average, 2)

Write-Output "--------------------------------------------------"
Write-Output "Tiempo promedio ($corridas corridas):$promedioTiempo ms"
Write-Output "Memoria pico máxima: $maxMemoria MB (Promedio:$promedioMemoria MB)"
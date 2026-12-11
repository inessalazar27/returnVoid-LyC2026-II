N <- 2000000L
ESPERADO <- 148933L
CORRIDAS <- 10L

esPrimoEscalar <- function(num) {
  if (num < 2L) {
    return(FALSE)
  }
  if (num == 2L) {
    return(TRUE)
  }
  if ((num %% 2L) == 0L) {
    return(FALSE)
  }

  divisor <- 3L
  while ((divisor * divisor) <= num) {
    if ((num %% divisor) == 0L) {
      return(FALSE)
    }
    divisor <- divisor + 2L
  }

  return(TRUE)
}

contarPrimosEscalar <- function(limite) {
  total <- 0L
  for (n in 2L:limite) {
    if (esPrimoEscalar(n)) {
      total <- total + 1L
    }
  }
  return(total)
}

memoria_pico_mb <- function() {
  if (.Platform$OS.type == "windows") {
    comando <- sprintf("(Get-Process -Id %d).PeakWorkingSet64", Sys.getpid())
    salida <- suppressWarnings(
      system2(
        "powershell",
        c("-NoProfile", "-Command", shQuote(comando)),
        stdout = TRUE,
        stderr = FALSE
      )
    )

    if (length(salida) >= 1 && nzchar(salida[1])) {
      valor <- suppressWarnings(as.numeric(salida[1]))
      if (!is.na(valor)) {
        return(valor / (1024^2))
      }
    }

    return(NA_real_)
  }

  if (file.exists("/proc/self/status")) {
    lineas <- readLines("/proc/self/status", warn = FALSE)
    linea <- grep("^VmHWM:", lineas, value = TRUE)

    if (length(linea) > 0) {
      partes <- strsplit(trimws(linea[1]), "[[:space:]]+")[[1]]
      if (length(partes) >= 2) {
        valor <- suppressWarnings(as.numeric(partes[2]))
        if (!is.na(valor)) {
          return(valor / 1024)
        }
      }
    }
  }

  NA_real_
}

cat(sprintf("=== Benchmark: primos hasta %d (R) ===\n", N))

calentamiento <- contarPrimosEscalar(N)
if (calentamiento != ESPERADO) {
  stop(sprintf(
    "Error: se esperaban %d primos y se obtuvieron %d",
    ESPERADO,
    calentamiento
  ))
}

tiempos <- numeric(CORRIDAS)
resultado <- 0L

for (i in seq_len(CORRIDAS)) {
  inicio <- proc.time()[["elapsed"]]
  resultado <- contarPrimosEscalar(N)
  fin <- proc.time()[["elapsed"]]

  if (resultado != ESPERADO) {
    stop(sprintf(
      "Error en la corrida %d: se obtuvieron %d primos",
      i,
      resultado
    ))
  }

  tiempos[i] <- (fin - inicio) * 1000
  cat(sprintf("Corrida %2d: %.3f ms\n", i, tiempos[i]))
}

promedio <- mean(tiempos)
minimo <- min(tiempos)
maximo <- max(tiempos)
memoria <- memoria_pico_mb()

cat(sprintf("Resultado: %d primos (correcto)\n", resultado))
cat(sprintf("Corridas: %d\n", CORRIDAS))
cat(sprintf("Tiempo promedio: %.3f ms\n", promedio))
cat(sprintf("Tiempo minimo:   %.3f ms\n", minimo))
cat(sprintf("Tiempo maximo:   %.3f ms\n", maximo))

if (is.na(memoria)) {
  cat("Memoria pico:    no disponible\n")
} else {
  cat(sprintf("Memoria pico:    %.2f MB\n", memoria))
}

cat(
  "Tiempos por corrida (ms):",
  paste(sprintf("%.3f", tiempos), collapse = " "),
  "\n"
)

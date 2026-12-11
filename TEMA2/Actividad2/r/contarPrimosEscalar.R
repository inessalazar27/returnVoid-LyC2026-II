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

limite <- 2000000L
resultado <- contarPrimosEscalar(limite)
cat("Total de primos hasta", limite, ":", resultado, "\n")
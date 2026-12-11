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


if __name__ == "__main__":
    limite = 2_000_000
    resultado = contarPrimosEscalar(limite)
    print(f"Total de primos hasta {limite}: {resultado}")
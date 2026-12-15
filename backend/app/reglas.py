"""Reglas del juego. No depende de la red ni de la cámara."""

JUGADAS = ("piedra", "papel", "tijera", "ninguno")

GANA_A = {"piedra": "tijera", "papel": "piedra", "tijera": "papel"}


def decidir(a: str, b: str) -> int:
    """Devuelve 1 si gana `a`, 2 si gana `b` y 0 si hay empate.

    "ninguno" (no jugó a tiempo) pierde contra cualquier jugada real.
    """
    if a == b:
        return 0
    if b == "ninguno" or GANA_A.get(a) == b:
        return 1
    return 2

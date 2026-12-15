import pytest
from fastapi.testclient import TestClient

from app import salas as modulo_salas
from app.main import app
from app.reglas import decidir


@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(modulo_salas, "PAUSA", 0.05)
    with TestClient(app) as c:
        yield c
    assert modulo_salas.salas == {}, "las salas vacías se deben borrar"


def esperar(ws, tipo):
    """Lee mensajes hasta encontrar `tipo`; devuelve ese y los anteriores."""
    anteriores = []
    while True:
        mensaje = ws.receive_json()
        if mensaje["tipo"] == tipo:
            return mensaje, anteriores
        anteriores.append(mensaje)


def empezar_ronda(a, b):
    a.send_json({"tipo": "listo"})
    b.send_json({"tipo": "listo"})
    esperar(a, "jueguen")
    esperar(b, "jueguen")


@pytest.mark.parametrize(
    "a, b, ganador",
    [
        ("piedra", "tijera", 1),
        ("papel", "piedra", 1),
        ("tijera", "papel", 1),
        ("tijera", "piedra", 2),
        ("piedra", "papel", 2),
        ("papel", "tijera", 2),
        ("piedra", "piedra", 0),
        ("piedra", "ninguno", 1),
        ("ninguno", "tijera", 2),
        ("ninguno", "ninguno", 0),
    ],
)
def test_reglas(a, b, ganador):
    assert decidir(a, b) == ganador


def test_partida_completa_sin_revelar_antes(cliente):
    with cliente.websocket_connect("/ws/abc?nombre=Ana") as a:
        with cliente.websocket_connect("/ws/ABC?nombre=Beto") as b:
            empezar_ronda(a, b)
            a.send_json({"tipo": "jugada", "jugada": "piedra"})
            # Lo que ve el rival antes de jugar no incluye la jugada.
            assert b.receive_json() == {"tipo": "rival_jugo"}
            b.send_json({"tipo": "jugada", "jugada": "tijera"})

            res_a, _ = esperar(a, "resultado")
            res_b, _ = esperar(b, "resultado")
            assert res_a["resultado"] == "ganaste"
            assert res_b["resultado"] == "perdiste"
            assert res_b["jugada_rival"] == "piedra"
            estado, _ = esperar(a, "estado")
            assert estado["yo"] == {"nombre": "Ana", "puntos": 1, "listo": False}
            assert estado["rival"]["nombre"] == "Beto"


def test_no_se_puede_cambiar_la_jugada(cliente):
    with cliente.websocket_connect("/ws/cambio") as a, cliente.websocket_connect("/ws/cambio") as b:
        empezar_ronda(a, b)
        a.send_json({"tipo": "jugada", "jugada": "piedra"})
        a.send_json({"tipo": "jugada", "jugada": "papel"})
        esperar(b, "rival_jugo")
        b.send_json({"tipo": "jugada", "jugada": "piedra"})
        assert esperar(b, "resultado")[0]["jugada_rival"] == "piedra"


def test_quien_no_juega_a_tiempo_pierde(cliente):
    with cliente.websocket_connect("/ws/tarde") as a, cliente.websocket_connect("/ws/tarde") as b:
        empezar_ronda(a, b)
        a.send_json({"tipo": "jugada", "jugada": "papel"})
        assert esperar(a, "resultado")[0]["resultado"] == "ganaste"
        assert esperar(b, "resultado")[0]["tu_jugada"] == "ninguno"


def test_sala_llena(cliente):
    with cliente.websocket_connect("/ws/llena"), cliente.websocket_connect("/ws/llena"):
        with cliente.websocket_connect("/ws/llena") as c:
            assert c.receive_json()["tipo"] == "error"


def test_si_el_rival_sale_se_puede_seguir_con_otro(cliente):
    with cliente.websocket_connect("/ws/sale") as a:
        with cliente.websocket_connect("/ws/sale") as b:
            a.send_json({"tipo": "listo"})
            b.send_json({"tipo": "listo"})
            esperar(a, "cuenta")
        esperar(a, "rival_salio")
        assert esperar(a, "estado")[0]["rival"] is None
        with cliente.websocket_connect("/ws/sale") as c:
            empezar_ronda(a, c)


def test_ignora_mensajes_invalidos(cliente):
    with cliente.websocket_connect("/ws/raro") as a, cliente.websocket_connect("/ws/raro") as b:
        a.send_text("esto no es json")
        a.send_json(["tampoco"])
        a.send_json({"tipo": "jugada", "jugada": ["lagarto"]})
        empezar_ronda(a, b)

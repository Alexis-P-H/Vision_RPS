from fastapi import FastAPI, WebSocket, WebSocketDisconnect

from .reglas import JUGADAS
from .salas import Jugador, Sala, salas

app = FastAPI(title="Vision RPS")


@app.get("/salud")
def salud() -> dict:
    return {"ok": True}


@app.websocket("/ws/{codigo}")
async def jugar(ws: WebSocket, codigo: str, nombre: str = "Jugador") -> None:
    await ws.accept()
    codigo = codigo.upper()
    sala = salas.setdefault(codigo, Sala())
    if len(sala.jugadores) >= 2:
        await ws.send_json({"tipo": "error", "mensaje": "La sala ya está llena"})
        await ws.close()
        return

    jugador = Jugador(ws, nombre.strip()[:20] or "Jugador")
    await sala.entrar(jugador)
    try:
        while True:
            try:
                mensaje = await ws.receive_json()
            except (ValueError, KeyError):
                continue  # no era JSON
            if not isinstance(mensaje, dict):
                continue
            if mensaje.get("tipo") == "listo":
                await sala.marcar_listo(jugador)
            elif mensaje.get("tipo") == "jugada" and mensaje.get("jugada") in JUGADAS:
                await sala.recibir_jugada(jugador, mensaje["jugada"])
    except WebSocketDisconnect:
        pass
    finally:
        await sala.salir(jugador)
        if not sala.jugadores and salas.get(codigo) is sala:
            del salas[codigo]

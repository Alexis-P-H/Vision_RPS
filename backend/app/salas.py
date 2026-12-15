"""Salas de dos jugadores y ciclo de cada ronda."""

import asyncio
from dataclasses import dataclass, field

from fastapi import WebSocket

from .reglas import decidir

SEGUNDOS_CUENTA = 3
SEGUNDOS_PARA_JUGAR = 5
PAUSA = 1.0  # duración de cada "segundo" de la cuenta; las pruebas la bajan


@dataclass(eq=False)
class Jugador:
    ws: WebSocket
    nombre: str
    puntos: int = 0
    listo: bool = False
    jugada: str | None = None

    async def enviar(self, mensaje: dict) -> None:
        try:
            await self.ws.send_json(mensaje)
        except Exception:
            # Se desconectó: el ciclo de lectura en main.py lo saca de la sala.
            pass


@dataclass(eq=False)
class Sala:
    jugadores: list[Jugador] = field(default_factory=list)
    ronda: asyncio.Task | None = None
    eligiendo: bool = False
    completas: asyncio.Event = field(default_factory=asyncio.Event)

    async def difundir(self, mensaje: dict) -> None:
        for jugador in list(self.jugadores):
            await jugador.enviar(mensaje)

    async def enviar_estado(self) -> None:
        for yo in list(self.jugadores):
            rival = next((j for j in self.jugadores if j is not yo), None)
            await yo.enviar({"tipo": "estado", "yo": _ver(yo), "rival": _ver(rival)})

    async def entrar(self, jugador: Jugador) -> None:
        self.jugadores.append(jugador)
        await self.enviar_estado()

    async def salir(self, jugador: Jugador) -> None:
        self.jugadores.remove(jugador)
        if self.ronda:
            self.ronda.cancel()
            self.ronda = None
        self.eligiendo = False
        for otro in self.jugadores:
            otro.puntos, otro.listo, otro.jugada = 0, False, None
        await self.difundir({"tipo": "rival_salio"})
        await self.enviar_estado()

    async def marcar_listo(self, jugador: Jugador) -> None:
        if self.ronda:
            return
        jugador.listo = True
        if len(self.jugadores) == 2 and all(j.listo for j in self.jugadores):
            self.ronda = asyncio.create_task(self._jugar_ronda())
        else:
            await self.enviar_estado()

    async def recibir_jugada(self, jugador: Jugador, jugada: str) -> None:
        if not self.eligiendo or jugador.jugada is not None:
            return
        jugador.jugada = jugada
        # Al rival solo se le avisa que ya jugó, nunca qué jugó.
        for otro in list(self.jugadores):
            if otro is not jugador:
                await otro.enviar({"tipo": "rival_jugo"})
        if all(j.jugada is not None for j in self.jugadores):
            self.completas.set()

    async def _jugar_ronda(self) -> None:
        a, b = self.jugadores
        a.jugada = b.jugada = None
        self.completas.clear()

        for n in range(SEGUNDOS_CUENTA, 0, -1):
            await self.difundir({"tipo": "cuenta", "n": n})
            await asyncio.sleep(PAUSA)

        self.eligiendo = True
        await self.difundir({"tipo": "jueguen", "segundos": SEGUNDOS_PARA_JUGAR})
        try:
            await asyncio.wait_for(self.completas.wait(), SEGUNDOS_PARA_JUGAR * PAUSA)
        except TimeoutError:
            pass
        self.eligiendo = False

        a.jugada = a.jugada or "ninguno"
        b.jugada = b.jugada or "ninguno"
        ganador = decidir(a.jugada, b.jugada)
        if ganador == 1:
            a.puntos += 1
        elif ganador == 2:
            b.puntos += 1
        a.listo = b.listo = False
        self.ronda = None

        for yo, rival, mi_numero in ((a, b, 1), (b, a, 2)):
            resultado = "empate" if ganador == 0 else "ganaste" if ganador == mi_numero else "perdiste"
            await yo.enviar(
                {
                    "tipo": "resultado",
                    "resultado": resultado,
                    "tu_jugada": yo.jugada,
                    "jugada_rival": rival.jugada,
                }
            )
        await self.enviar_estado()


def _ver(jugador: Jugador | None) -> dict | None:
    if jugador is None:
        return None
    return {"nombre": jugador.nombre, "puntos": jugador.puntos, "listo": jugador.listo}


salas: dict[str, Sala] = {}

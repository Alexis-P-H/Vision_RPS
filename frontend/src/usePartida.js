import { useEffect, useRef, useState } from 'react'

const INICIAL = {
  conectado: false,
  fase: 'espera', // espera | cuenta | jugando | resultado
  yo: null,
  rival: null,
  cuenta: null,
  miJugada: null,
  rivalJugo: false,
  resultado: null,
  aviso: null,
}

function aplicar(p, m) {
  switch (m.tipo) {
    case 'estado':
      return { ...p, conectado: true, yo: m.yo, rival: m.rival }
    case 'cuenta':
      return { ...p, fase: 'cuenta', cuenta: m.n, miJugada: null, rivalJugo: false, resultado: null, aviso: null }
    case 'jueguen':
      return { ...p, fase: 'jugando' }
    case 'rival_jugo':
      return { ...p, rivalJugo: true }
    case 'resultado':
      return { ...p, fase: 'resultado', resultado: m }
    case 'rival_salio':
      return { ...p, fase: 'espera', resultado: null, aviso: 'Tu rival salió de la sala.' }
    case 'error':
      return { ...p, aviso: m.mensaje }
    default:
      return p
  }
}

/** Conexión con el servidor. La cámara solo tendrá que llamar a `jugar(gesto)`. */
export function usePartida() {
  const [partida, setPartida] = useState(INICIAL)
  const socket = useRef(null)

  useEffect(() => () => socket.current?.close(), [])

  function entrar(sala, nombre) {
    socket.current?.close()
    setPartida(INICIAL)
    const protocolo = location.protocol === 'https:' ? 'wss' : 'ws'
    const ws = new WebSocket(
      `${protocolo}://${location.host}/ws/${encodeURIComponent(sala)}?nombre=${encodeURIComponent(nombre)}`,
    )
    socket.current = ws
    ws.onmessage = (e) => {
      if (socket.current === ws) setPartida((p) => aplicar(p, JSON.parse(e.data)))
    }
    ws.onclose = () => {
      if (socket.current !== ws) return
      setPartida((p) => ({ ...INICIAL, aviso: p.conectado ? 'Se perdió la conexión.' : (p.aviso ?? 'No se pudo conectar con el servidor.') }))
    }
  }

  function enviar(mensaje) {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(mensaje))
  }

  function jugar(jugada) {
    if (partida.fase !== 'jugando' || partida.miJugada) return
    setPartida((p) => ({ ...p, miJugada: jugada }))
    enviar({ tipo: 'jugada', jugada })
  }

  return { partida, entrar, jugar, marcarListo: () => enviar({ tipo: 'listo' }) }
}

import { useEffect, useRef } from 'react'
import { useGestos } from './useGestos.js'

const CONFIANZA_MINIMA = 0.7
const TIEMPO_MS = 800

export default function CamaraJuego({ activa, onJugar }) {
  const { videoRef, canvasRef, error, listo, hayMano, prediccion } = useGestos()
  const sostenido = useRef({ gesto: null, desde: 0 })

  useEffect(() => {
    const valido =
      activa &&
      hayMano &&
      prediccion &&
      prediccion.gesto !== 'ninguno' &&
      prediccion.confianza >= CONFIANZA_MINIMA

    if (!valido) {
      sostenido.current = { gesto: null, desde: 0 }
      return
    }

    const ahora = performance.now()
    if (sostenido.current.gesto !== prediccion.gesto) {
      sostenido.current = { gesto: prediccion.gesto, desde: ahora }
    } else if (ahora - sostenido.current.desde >= TIEMPO_MS) {
      onJugar(prediccion.gesto)
    }
  }, [activa, hayMano, prediccion])

  return (
    <section className="camara">
      <div className="visor">
        <video ref={videoRef} autoPlay playsInline muted />
        <canvas ref={canvasRef} />
      </div>
      {error && <p role="alert">{error} Puedes jugar con los botones.</p>}
      <p>
        {!listo ? 'Cargando cámara…' : hayMano && prediccion ? `Veo: ${prediccion.gesto}` : 'Muestra la mano'}
      </p>
    </section>
  )
}
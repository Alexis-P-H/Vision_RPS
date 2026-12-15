import { useState } from 'react'
import { useGestos } from './useGestos.js'

const GESTOS = ['piedra', 'papel', 'tijera', 'ninguno']

export default function Captura() {
  const { videoRef, canvasRef, resultadoRef, error, listo, hayMano, prediccion } = useGestos()
  const [persona, setPersona] = useState('')
  const [ejemplos, setEjemplos] = useState([])


function guardar(gesto) {
  const resultado = resultadoRef.current
  const puntos = resultado?.landmarks[0]
  if (!puntos) return

  const ejemplo = {
    gesto,
    persona: persona.trim().toLowerCase(),
    mano: resultado.handedness[0][0].categoryName,
    ancho: videoRef.current.videoWidth,
    alto: videoRef.current.videoHeight,
    puntos: puntos.map((p) => ({ x: p.x, y: p.y, z: p.z })),
  }
  setEjemplos((anteriores) => [...anteriores, ejemplo])
}

function descargar() {
  const archivo = new Blob([JSON.stringify(ejemplos)], { type: 'application/json' })
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'ejemplos.json'
  enlace.click()
  URL.revokeObjectURL(url)
}


  return (
    <main>
      <h1>Captura de gestos</h1>
      <div className="visor">
        <video ref={videoRef} autoPlay playsInline muted />
        <canvas ref={canvasRef} />
        </div>
      {error && <p role="alert">{error}</p>}

      <p>{listo ? 'Detector listo' : 'Cargando detector...'}</p>
      <p>{hayMano ? 'Hay mano' : 'Detectando mano'}</p>
      <h2>
  {hayMano && prediccion
    ? `${prediccion.gesto} (${Math.round(prediccion.confianza * 100)} %)`
    : 'Sin gesto'}
</h2>
      <label>
  Tu nombre
  <input value={persona} onChange={(e) => setPersona(e.target.value)} />
</label>

<div className="botones">
  {GESTOS.map((g) => (
    <button key={g} onClick={() => guardar(g)} disabled={!hayMano || !persona.trim()}>
      {g} ({ejemplos.filter((e) => e.gesto === g).length})
    </button>
  ))}
</div>

<button onClick={descargar} disabled={ejemplos.length === 0}>
  Descargar {ejemplos.length} ejemplos
</button>
    </main>
  )
}
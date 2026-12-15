import { useEffect, useRef, useState } from 'react'
import { crearDetector } from './detector'
import { crearClasificador } from './clasificador.js'
import { normalizar } from './normalizar.js'

const GESTOS = ['piedra', 'papel', 'tijera', 'ninguno']

function dibujar(canvas, video, puntos) {
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!puntos) return

  ctx.fillStyle = 'lime'
  for (const punto of puntos) {
    const x = punto.x * canvas.width
    const y = punto.y * canvas.height
    ctx.beginPath()
    ctx.arc(x, y, 5, 0, 2 * Math.PI)
    ctx.fill()
  }
}

export default function Captura() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const detectorRef = useRef(null)
  const [error, setError] = useState(null)
  const [listo, setListo] = useState(false)
  const resultadoRef = useRef(null)
  const [hayMano, setHayMano] = useState(false)
  const [persona, setPersona] = useState('')
  const [ejemplos, setEjemplos] = useState([])
  const clasificadorRef = useRef(null)
  const ocupadoRef = useRef(false)
  const [prediccion, setPrediccion] = useState(null)
  useEffect(() => {
    let stream = null
    let cancelado = false

    async function prender() {
      try {
        // A. Pide la cámara y guárdala en stream

            stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        // B. Conecta stream con el video
        videoRef.current.srcObject = stream
      } catch {
        setError('No se pudo abrir la cámara. Revisa el permiso.')
      }
    }

    prender()

    return () => {
      cancelado = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  useEffect(() => {
  let cancelado = false

  async function cargar() {
    try {
      const detector = await crearDetector()
      if (cancelado) {
        detector.close()
        return
      }
      detectorRef.current = detector
      setListo(true)
    } catch {
      setError('No se pudo cargar el detector de manos.')
    }
  }

  cargar()

  return () => {
    cancelado = true
    detectorRef.current?.close()
    detectorRef.current = null
  }
}, [])

useEffect(() => {
  crearClasificador()
    .then((clasificar) => {
      clasificadorRef.current = clasificar
    })
    .catch(() => setError('No se pudo cargar el modelo de gestos.'))
}, [])

useEffect(() => {
  if (!listo) return
  let cuadro = 0

  function detectar() {
    const video = videoRef.current
    const detector = detectorRef.current

   if (video && detector && video.readyState >= 2) {
  const resultado = detector.detectForVideo(video, performance.now())
  resultadoRef.current = resultado

  const puntos = resultado.landmarks[0]
  setHayMano(puntos !== undefined)
  if (canvasRef.current) dibujar(canvasRef.current, video, puntos)

  if (puntos && clasificadorRef.current && !ocupadoRef.current) {
  ocupadoRef.current = true
  clasificadorRef.current(normalizar(puntos, 1, 1))
    .then(setPrediccion)
    .catch(() => setError('No se pudo clasificar el gesto.'))
    .finally(() => {
      ocupadoRef.current = false
    })
}   
}

    cuadro = requestAnimationFrame(detectar)
  }

  detectar()


  return () => cancelAnimationFrame(cuadro)
}, [listo])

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
import { useEffect, useRef, useState } from 'react'
import { crearDetector } from './detector'
export default function Captura() {
  const videoRef = useRef(null)
  const detectorRef = useRef(null)
  const [error, setError] = useState(null)
  const [listo, setListo] = useState(false)
  const resultadoRef = useRef(null)
  const [hayMano, setHayMano] = useState(false)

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
}

    cuadro = requestAnimationFrame(detectar)
  }

  detectar()

  return () => cancelAnimationFrame(cuadro)
}, [listo])


  return (
    <main>
      <h1>Captura de gestos</h1>
      <video ref={videoRef} autoPlay playsInline muted />
      {error && <p role="alert">{error}</p>}

      <p>{listo ? 'Detector listo' : 'Cargando detector...'}</p>
      <p>{hayMano ? 'Hay mano' : 'Detectando mano'}</p>
    </main>
  )
}
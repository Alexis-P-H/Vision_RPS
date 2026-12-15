import { useEffect, useRef, useState } from 'react'
import { crearDetector } from './detector.js'
import { crearClasificador } from './clasificador.js'
import { normalizar } from './normalizar.js'


// A. Aquí pega la función dibujar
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

export function useGestos() {
  // B. Refs y estados de la cámara
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const detectorRef = useRef(null)
  const resultadoRef = useRef(null)
  const clasificadorRef = useRef(null)
  const ocupadoRef = useRef(false)
  const [error, setError] = useState(null)
  const [listo, setListo] = useState(false)
  const [hayMano, setHayMano] = useState(false)
  const [prediccion, setPrediccion] = useState(null)

  // C1. Prende la cámara
  useEffect(() => {
    let stream = null
    let cancelado = false

    async function prender() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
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

  // C2. Carga el detector de manos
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

  // C3. Carga el modelo de gestos
  useEffect(() => {
    crearClasificador()
      .then((clasificar) => {
        clasificadorRef.current = clasificar
      })
      .catch(() => setError('No se pudo cargar el modelo de gestos.'))
  }, [])

  // C4. Detecta y clasifica en cada cuadro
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
          clasificadorRef.current(normalizar(puntos, video.videoWidth, video.videoHeight))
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

  return { videoRef, canvasRef, resultadoRef, error, listo, hayMano, prediccion }
}
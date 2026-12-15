import { useEffect, useRef, useState } from 'react'

export default function Captura() {
  const videoRef = useRef(null)
  const [error, setError] = useState(null)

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

  return (
    <main>
      <h1>Captura de gestos</h1>
      <video ref={videoRef} autoPlay playsInline muted />
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
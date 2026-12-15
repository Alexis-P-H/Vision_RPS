import * as ort from 'onnxruntime-web/wasm'

ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ort.env.versions.web}/dist/`

export async function crearClasificador() {
  // Lee el orden de las clases
  const respuesta = await fetch('/modelo_meta.json')
  const { classes } = await respuesta.json()

  // Abre el modelo
  const sesion = await ort.InferenceSession.create('/modelo.onnx')

  // Devuelve una función que recibe los 63 números
  return async function clasificar(numeros) {
    const entrada = new ort.Tensor('float32', Float32Array.from(numeros), [1, 21, 3])
    const salida = await sesion.run({ landmarks: entrada })
    const probs = Array.from(salida.probs.data)
    const mejor = probs.indexOf(Math.max(...probs))
    return { gesto: classes[mejor], confianza: probs[mejor] }
  }
}
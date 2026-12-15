export function normalizar(puntos, ancho, alto) {
  // 1. Pasar a píxeles
  const pixeles = puntos.map((p) => [p.x * ancho, p.y * alto, p.z * ancho])

  // 2. Poner la muñeca (punto 0) en el centro
  const [mx, my, mz] = pixeles[0]
  const centrados = pixeles.map(([x, y, z]) => [x - mx, y - my, z - mz])

  // 3. Medir la mano: distancia de la muñeca al punto 9
  const tamano = Math.hypot(...centrados[9])

  // 4. Dividir todo y dejar una sola lista de 63 números
  return centrados.flat().map((valor) => valor / tamano)
}
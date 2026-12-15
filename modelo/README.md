# Modelo de gestos

Aquí van el notebook de Google Colab y el modelo exportado (`modelo.onnx`).

- **Entrada:** los 21 puntos de la mano de MediaPipe, relativos a la muñeca y divididos por el tamaño de la mano. La normalización debe ser idéntica en Colab y en el navegador.
- **Clases, en este orden:** `piedra`, `papel`, `tijera`, `ninguno`.
- **Datos:** se guardan en Google Drive. La carpeta `modelo/datos/` está excluida de Git.

Cuando el modelo esté listo, el frontend solo tiene que llamar a `jugar(gesto)`, de `frontend/src/usePartida.js`.

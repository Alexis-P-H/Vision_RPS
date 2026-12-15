# Vision RPS

Piedra, papel o tijera en tiempo real entre dos jugadores. Por ahora se juega con botones; el siguiente paso es reconocer los gestos de la mano con la cámara.

## Correr el proyecto

Necesitas Git y Docker Desktop abierto.

```
git clone https://github.com/Alexis-P-H/Vision_RPS.git
cd Vision_RPS
docker compose up --build
```

Abre http://localhost:5173 en dos pestañas y entra con el mismo código de sala. Para apagarlo: `Ctrl+C` y `docker compose down`.

Si cambian las dependencias (`package.json` o `requirements.txt`), usa `docker compose up --build -V`.

## Pruebas

```
docker compose run --rm backend pytest
```

## Jugar desde otro PC

La cámara solo funciona con HTTPS o en `localhost`. Con el proyecto corriendo e instalado [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/):

```
cloudflared tunnel --url http://localhost:5173
```

Comparte la dirección `https://….trycloudflare.com` que aparece. Es pública: ciérrala con `Ctrl+C` al terminar.

## Estructura

| Carpeta | Contenido |
|---|---|
| `backend/` | Servidor FastAPI: salas, rondas y reglas |
| `frontend/` | Interfaz en React |
| `modelo/` | Entrenamiento en Colab y modelo exportado |

## Mensajes del WebSocket (`/ws/{sala}?nombre=…`)

| Quién envía | Mensajes |
|---|---|
| Navegador | `listo`, `jugada` |
| Servidor | `estado`, `cuenta`, `jueguen`, `rival_jugo`, `resultado`, `rival_salio`, `error` |

Las jugadas válidas son `piedra`, `papel`, `tijera` y `ninguno`.

## Trabajar en equipo

Cada cambio va en su rama y entra a `main` con un pull request:

```
git switch main
git pull
git switch -c mi-cambio
```

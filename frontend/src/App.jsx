import { useState } from 'react'
import { usePartida } from './usePartida.js'
import CamaraJuego from './CamaraJuego.jsx'

const JUGADAS = ['piedra', 'papel', 'tijera']
const ICONOS = { piedra: '✊', papel: '✋', tijera: '✌️', ninguno: '❔' }
const TITULOS = { ganaste: '¡Ganaste!', perdiste: 'Perdiste', empate: 'Empate' }

const codigoNuevo = () => Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X')

export default function App() {
  const { partida, entrar, jugar, marcarListo } = usePartida()
  const [sala, setSala] = useState(() => new URLSearchParams(location.search).get('sala') ?? codigoNuevo())
  const [nombre, setNombre] = useState('')

  if (!partida.conectado) {
    return (
      <main>
        <h1>Piedra, papel o tijera</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            entrar(sala.trim(), nombre.trim())
          }}
        >
          <label>
            Tu nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={20} required />
          </label>
          <label>
            Código de la sala
            <input value={sala} onChange={(e) => setSala(e.target.value.toUpperCase())} maxLength={12} pattern="\s*[A-Za-z0-9]+\s*" title="Solo letras y números" required />
          </label>
          <button>Entrar</button>
        </form>
        <p className="nota">Los dos deben entrar con el mismo código.</p>
        {partida.aviso && <p role="alert">{partida.aviso}</p>}
      </main>
    )
  }

  const { yo, rival, fase, resultado } = partida
  return (
    <main>
      <p className="nota">
        Sala <strong>{sala}</strong>
      </p>
      <div className="marcador">
        <Jugador jugador={yo} etiqueta="Tú" />
        <Jugador jugador={rival} etiqueta="Rival" />
      </div>

      <section className="mesa" aria-live="polite">
        {fase === 'cuenta' && <p className="grande">{partida.cuenta}</p>}
        {fase === 'jugando' && (
          <>
            <h2>{partida.miJugada ? `Jugaste ${partida.miJugada}` : '¡Ya! Elige tu jugada'}</h2>
            <p className="nota">{partida.rivalJugo ? 'Tu rival ya jugó' : 'Tu rival está eligiendo…'}</p>
          </>
        )}
        {fase === 'resultado' && (
          <>
            <h2>{TITULOS[resultado.resultado]}</h2>
            <p className="grande">
              {ICONOS[resultado.tu_jugada]} <small>vs</small> {ICONOS[resultado.jugada_rival]}
            </p>
            <p className="nota">
              {resultado.tu_jugada} contra {resultado.jugada_rival}
            </p>
          </>
        )}
        {fase === 'espera' && <h2>{rival ? '¿Listos?' : 'Esperando a tu rival…'}</h2>}
        {partida.aviso && <p role="alert">{partida.aviso}</p>}
      </section>

      <CamaraJuego activa={fase === 'jugando' && !partida.miJugada} onJugar={jugar} />

      {fase === 'jugando' ? (
        <div className="botones">
          {JUGADAS.map((j) => (
            <button key={j} onClick={() => jugar(j)} disabled={!!partida.miJugada} aria-pressed={partida.miJugada === j}>
              <span aria-hidden="true">{ICONOS[j]}</span>
              {j}
            </button>
          ))}
        </div>
      ) : (
        <button onClick={marcarListo} disabled={!rival || yo.listo || fase === 'cuenta'}>
          {yo.listo && fase !== 'cuenta' ? 'Esperando al rival…' : fase === 'resultado' ? 'Otra ronda' : 'Estoy listo'}
        </button>
      )}
    </main>
  )
}

function Jugador({ jugador, etiqueta }) {
  return (
    <div>
      <span className="nota">{etiqueta}</span>
      <strong>{jugador?.nombre ?? '—'}</strong>
      <span className="puntos">{jugador?.puntos ?? 0}</span>
      <span className="nota">{jugador?.listo ? 'Listo' : ' '}</span>
    </div>
  )
}

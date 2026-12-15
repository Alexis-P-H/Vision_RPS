import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Captura from './Captura.jsx'
import './estilos.css'
const modo = new URLSearchParams(location.search).get('modo')

createRoot(document.getElementById('root')).render(
  <StrictMode>
        {modo === 'captura' ? <Captura /> : <App />}
  </StrictMode>,
)

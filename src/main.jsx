import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { makeServer } from './api/server';
import { BrowserRouter } from 'react-router-dom'

if (process.env.NODE_ENV === 'development') {
  if (!window.server) {
    window.server = makeServer();
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
    <App />
    </BrowserRouter>
  </StrictMode>,
)

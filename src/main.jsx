import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/fraunces'
import '@fontsource/hind-siliguri/500.css'
import './index.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* HashRouter keeps nested routes working on GitHub Pages */}
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)

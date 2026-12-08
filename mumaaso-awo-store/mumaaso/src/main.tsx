import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { StoreProvider } from './context/Store'
import { ThemeProvider } from './context/Theme'
import { AuthProvider } from './context/Auth'
import { syncProducts } from './data/products'
import './index.css'
// Load live prices/stock from Supabase first (max 2.5s), then render. Falls back to local data.
Promise.race([syncProducts(), new Promise(r => setTimeout(r, 2500))]).then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><BrowserRouter><ThemeProvider><AuthProvider><StoreProvider><App/></StoreProvider></AuthProvider></ThemeProvider></BrowserRouter></React.StrictMode>)
})

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './globals.css'

// Declare the electronAPI on window for TypeScript
declare global {
  interface Window {
    electronAPI: any
  }
}

// Error boundary para capturar erros
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error?: Error}> {
  constructor(props: {children: React.ReactNode}) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('React error caught by boundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
          <h1>Erro na aplicação</h1>
          <p>Ocorreu um erro ao carregar o aplicativo.</p>
          <details>
            <summary>Detalhes do erro</summary>
            <pre style={{ background: '#f5f5f5', padding: '10px', overflow: 'auto' }}>
              {this.state.error?.stack}
            </pre>
          </details>
          <button onClick={() => window.location.reload()}>Recarregar</button>
        </div>
      )
    }

    return this.props.children
  }
}

// Aguarda o electronAPI estar disponível
const initApp = async () => {
  // Verifica se o electronAPI está disponível
  let retries = 0
  while (!window.electronAPI && retries < 50) {
    await new Promise(resolve => setTimeout(resolve, 100))
    retries++
  }

  if (!window.electronAPI) {
    console.error('electronAPI not available after waiting')
    document.body.innerHTML = `
      <div style="padding: 20px; font-family: Arial, sans-serif;">
        <h1>Erro de Comunicação</h1>
        <p>Não foi possível estabelecer comunicação com o processo principal.</p>
        <button onclick="window.location.reload()">Tentar Novamente</button>
      </div>
    `
    return
  }

  console.log('electronAPI available, initializing React app')

  const root = ReactDOM.createRoot(document.getElementById('root')!)
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  )
}

// Aguarda o DOM estar pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp)
} else {
  initApp()
}
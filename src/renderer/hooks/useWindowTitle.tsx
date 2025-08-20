import React from 'react'

interface AudioState {
  isPlaying: boolean
  isPaused: boolean
  currentSong?: {
    title: string
  }
}

export function useWindowTitle() {
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    isPaused: false
  })

  const updateTitle = React.useCallback((state: AudioState) => {
    let statusIcon = '🔴' // Parado (vermelho)
    let statusText = 'Parado'
    
    if (state.isPlaying) {
      statusIcon = '🟢' // Tocando (verde)
      statusText = 'Tocando'
    } else if (state.isPaused) {
      statusIcon = '🟡' // Pausado (amarelo)
      statusText = 'Pausado'
    }

    // Atualiza o título da janela
    const baseTitle = 'MMOSinal - Sistema de Sinal Escolar'
    const songInfo = state.currentSong ? ` - ${state.currentSong.title}` : ''
    const newTitle = `${statusIcon} ${baseTitle} [${statusText}]${songInfo}`
    
    // Atualiza o título via Electron API se disponível
    if (window.electronAPI?.setWindowTitle) {
      window.electronAPI.setWindowTitle(newTitle)
    } else {
      // Fallback para renderer process
      document.title = newTitle
    }
  }, [])

  const updateAudioState = React.useCallback(async () => {
    if (!window.electronAPI?.audio) return

    try {
      const state = await window.electronAPI.audio.getState()
      const song = await window.electronAPI.audio.getCurrentSong()
      
      const newState: AudioState = {
        isPlaying: state.isPlaying,
        isPaused: state.isPaused,
        currentSong: song ? { title: song.title } : undefined
      }

      setAudioState(prev => {
        // Só atualiza se mudou alguma coisa
        if (
          prev.isPlaying !== newState.isPlaying ||
          prev.isPaused !== newState.isPaused ||
          prev.currentSong?.title !== newState.currentSong?.title
        ) {
          updateTitle(newState)
          return newState
        }
        return prev
      })
    } catch (error) {
      console.error('Error updating audio state for title:', error)
    }
  }, [updateTitle])

  React.useEffect(() => {
    // Atualiza o título inicialmente
    updateTitle(audioState)
    
    // Atualiza a cada 2 segundos
    const interval = setInterval(updateAudioState, 2000)
    
    return () => clearInterval(interval)
  }, [updateAudioState, audioState])

  // Retorna função para atualização manual se necessário
  return {
    updateAudioState,
    currentState: audioState
  }
}
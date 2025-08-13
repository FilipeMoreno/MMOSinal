import React from 'react'
import type { Shortcut } from '@/shared/types'

export function useKeyboardShortcuts() {
  const [shortcuts, setShortcuts] = React.useState<Shortcut[]>([])
  const [isEnabled, setIsEnabled] = React.useState(true)

  // Carrega atalhos ativos do banco de dados
  const loadShortcuts = React.useCallback(async () => {
    try {
      if (!window.electronAPI?.database) return
      const activeShortcuts = await window.electronAPI.database.getActiveShortcuts()
      setShortcuts(activeShortcuts)
    } catch (error) {
      console.error('Error loading shortcuts:', error)
    }
  }, [])

  // Executa um atalho
  const executeShortcut = React.useCallback(async (shortcut: Shortcut) => {
    try {
      if (!window.electronAPI?.audio) return

      console.log(`Executing shortcut: ${shortcut.name} (${shortcut.key_combination})`)

      if (shortcut.song_id && shortcut.folder) {
        // Toca música específica
        const songs = await window.electronAPI.database.getSongsByFolder(shortcut.folder)
        const song = songs.find((s: any) => s.id === shortcut.song_id)
        if (song) {
          await window.electronAPI.audio.playSong(song)
          
          // Log da execução
          await window.electronAPI.database.logExecution({
            song_played: song.title,
            type: 'manual',
            triggered_by: 'keyboard_shortcut',
            details: `Shortcut: ${shortcut.name} (${shortcut.key_combination})`
          })
        }
      } else if (shortcut.folder) {
        // Toca da pasta
        await window.electronAPI.audio.playFromFolder(shortcut.folder)
        
        // Log da execução
        await window.electronAPI.database.logExecution({
          song_played: `Folder: ${shortcut.folder}`,
          type: 'manual',
          triggered_by: 'keyboard_shortcut',
          details: `Shortcut: ${shortcut.name} (${shortcut.key_combination})`
        })
      }
    } catch (error) {
      console.error('Error executing shortcut:', error)
    }
  }, [])

  // Processa teclas pressionadas
  const handleKeyDown = React.useCallback((event: KeyboardEvent) => {
    if (!isEnabled || shortcuts.length === 0) return

    // Previne execução se estiver digitando em campos de input
    const target = event.target as HTMLElement
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
      return
    }

    // Constrói a combinação de teclas
    const keys = []
    if (event.ctrlKey) keys.push('Ctrl')
    if (event.altKey) keys.push('Alt')
    if (event.shiftKey) keys.push('Shift')

    // Adiciona a tecla principal
    if (event.key !== 'Control' && event.key !== 'Alt' && event.key !== 'Shift') {
      if (event.key.startsWith('F') && event.key.length <= 3) {
        // Function keys (F1, F2, etc.)
        keys.push(event.key)
      } else if (event.key.length === 1) {
        // Single character keys
        keys.push(event.key.toUpperCase())
      } else {
        // Special keys (Enter, Space, etc.)
        keys.push(event.key)
      }
    }

    if (keys.length === 0 || keys[keys.length - 1] === 'Control' || keys[keys.length - 1] === 'Alt' || keys[keys.length - 1] === 'Shift') {
      return
    }

    const combination = keys.join('+')

    // Procura o atalho correspondente
    const matchingShortcut = shortcuts.find(s => s.key_combination === combination)
    
    if (matchingShortcut) {
      event.preventDefault()
      event.stopPropagation()
      executeShortcut(matchingShortcut)
    }
  }, [shortcuts, isEnabled, executeShortcut])

  // Configura o listener de teclado
  React.useEffect(() => {
    if (!isEnabled) return

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown, isEnabled])

  // Carrega atalhos na inicialização
  React.useEffect(() => {
    loadShortcuts()
  }, [loadShortcuts])

  // Recarrega atalhos quando a janela ganha foco (caso tenham sido alterados em outra instância)
  React.useEffect(() => {
    const handleFocus = () => {
      loadShortcuts()
    }

    window.addEventListener('focus', handleFocus)
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [loadShortcuts])

  return {
    shortcuts,
    isEnabled,
    setIsEnabled,
    loadShortcuts,
    executeShortcut
  }
}
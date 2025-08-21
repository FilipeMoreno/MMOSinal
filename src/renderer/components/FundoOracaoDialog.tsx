import React from 'react'
import { Heart } from 'lucide-react'
import { AudioDialog } from './AudioDialog'
import type { Song } from '@/shared/types'

interface FundoOracaoDialogProps {
  open: boolean
  onClose: () => void
  onMinimize: () => void
}

export function FundoOracaoDialog({ open, onClose, onMinimize }: FundoOracaoDialogProps) {
  const [song, setSong] = React.useState<Song | null>(null)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      loadFundoOracao()
    }
  }, [open])

  const loadFundoOracao = async () => {
    if (!window.electronAPI?.database) return

    try {
      setLoading(true)
      
      // Verifica se há configuração personalizada
      const shortcutSongId = await window.electronAPI.database.getSetting('shortcut_oracao')
      
      if (shortcutSongId) {
        // Usa música configurada
        const songs = await window.electronAPI.database.getSongsByFolder('oracao')
        const selectedSong = songs.find(s => s.id === shortcutSongId)
        
        if (selectedSong) {
          setSong(selectedSong)
          return
        }
      }
      
      // Fallback para música aleatória da pasta oração
      const songs = await window.electronAPI.database.getSongsByFolder('oracao')
      if (songs.length > 0) {
        // Pega uma música aleatória
        const randomIndex = Math.floor(Math.random() * songs.length)
        setSong(songs[randomIndex])
      } else {
        console.warn('No prayer background songs found')
      }
    } catch (error) {
      console.error('Error loading prayer background:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AudioDialog
        open={open}
        title="Carregando Fundo de Oração..."
        icon={<Heart className="h-5 w-5 text-purple-600" />}
        onClose={onClose}
        onMinimize={onMinimize}
        showMinimizeButton={false}
      />
    )
  }

  return (
    <AudioDialog
      open={open}
      title="Fundo de Oração"
      icon={<Heart className="h-5 w-5 text-purple-600" />}
      song={song || undefined}
      onClose={onClose}
      onMinimize={onMinimize}
      context="fundo-oracao"
    />
  )
}
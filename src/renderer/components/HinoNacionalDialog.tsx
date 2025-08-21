import React from 'react'
import { Flag } from 'lucide-react'
import { AudioDialog } from './AudioDialog'
import type { Song } from '@/shared/types'

interface HinoNacionalDialogProps {
  open: boolean
  onClose: () => void
  onMinimize: () => void
}

export function HinoNacionalDialog({ open, onClose, onMinimize }: HinoNacionalDialogProps) {
  const [song, setSong] = React.useState<Song | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [lastLoadedOpen, setLastLoadedOpen] = React.useState(false)

  React.useEffect(() => {
    if (open && !lastLoadedOpen) {
      loadHinoNacional()
      setLastLoadedOpen(true)
    } else if (!open) {
      setLastLoadedOpen(false)
    }
  }, [open, lastLoadedOpen])

  const loadHinoNacional = async () => {
    if (!window.electronAPI?.database) return

    try {
      setLoading(true)
      
      // Primeiro verifica se há configuração personalizada
      const shortcutSongId = await window.electronAPI.database.getSetting('shortcut_nacional')
      
      if (shortcutSongId) {
        // Usa música configurada
        const songs = await window.electronAPI.database.getSongsByFolder('hinos')
        const selectedSong = songs.find((s: any) => s.id === shortcutSongId)
        
        if (selectedSong) {
          setSong(selectedSong)
          return
        }
      }
      
      // Fallback para o sistema antigo
      const hymn = await window.electronAPI.database.getHymnByType('nacional')
      
      if (hymn) {
        // Cria um objeto Song temporário para o hino
        const hymnSong: Song = {
          id: hymn.id,
          filename: hymn.filename,
          title: hymn.title,
          folder: 'hinos' as const,
          duration: 0,
          position_seconds: 0,
          created_at: hymn.created_at
        }
        
        setSong(hymnSong)
      } else {
        console.warn('No national hymn found')
        // Se não tiver hino cadastrado, pega uma música aleatória da pasta hinos
        const songs = await window.electronAPI.database.getSongsByFolder('hinos')
        if (songs.length > 0) {
          setSong(songs[0])
        }
      }
    } catch (error) {
      console.error('Error loading national hymn:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AudioDialog
        open={open}
        title="Carregando Hino Nacional..."
        icon={<Flag className="h-5 w-5 text-green-600" />}
        onClose={onClose}
        onMinimize={onMinimize}
        showMinimizeButton={false}
      />
    )
  }

  return (
    <AudioDialog
      open={open}
      title="Hino Nacional"
      icon={<Flag className="h-5 w-5 text-green-600" />}
      song={song || undefined}
      onClose={onClose}
      onMinimize={onMinimize}
      context="hino-nacional"
    />
  )
}
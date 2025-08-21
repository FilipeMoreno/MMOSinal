import React from 'react'
import { GraduationCap } from 'lucide-react'
import { AudioDialog } from './AudioDialog'
import type { Song } from '@/shared/types'

interface HinoColegioDialogProps {
  open: boolean
  onClose: () => void
  onMinimize: () => void
}

export function HinoColegioDialog({ open, onClose, onMinimize }: HinoColegioDialogProps) {
  const [song, setSong] = React.useState<Song | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [lastLoadedOpen, setLastLoadedOpen] = React.useState(false)

  React.useEffect(() => {
    if (open && !lastLoadedOpen) {
      loadHinoColegio()
      setLastLoadedOpen(true)
    } else if (!open) {
      setLastLoadedOpen(false)
    }
  }, [open, lastLoadedOpen])

  const loadHinoColegio = async () => {
    if (!window.electronAPI?.database) return

    try {
      setLoading(true)
      
      // Primeiro verifica se há configuração personalizada
      const shortcutSongId = await window.electronAPI.database.getSetting('shortcut_colegio')
      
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
      const hymn = await window.electronAPI.database.getHymnByType('colegio')
      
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
        console.warn('No school hymn found')
        // Se não tiver hino cadastrado, pega uma música aleatória da pasta hinos
        const songs = await window.electronAPI.database.getSongsByFolder('hinos')
        if (songs.length > 0) {
          setSong(songs[0])
        }
      }
    } catch (error) {
      console.error('Error loading school hymn:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AudioDialog
        open={open}
        title="Carregando Hino do Colégio..."
        icon={<GraduationCap className="h-5 w-5 text-blue-600" />}
        onClose={onClose}
        onMinimize={onMinimize}
        showMinimizeButton={false}
      />
    )
  }

  return (
    <AudioDialog
      open={open}
      title="Hino do Colégio"
      icon={<GraduationCap className="h-5 w-5 text-blue-600" />}
      song={song || undefined}
      onClose={onClose}
      onMinimize={onMinimize}
      context="hino-colegio"
    />
  )
}
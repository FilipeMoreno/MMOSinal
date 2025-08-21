import React from 'react'
import { Music, Play, Pause, Square, Volume2, Shuffle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader } from './ui/card'
import { Slider } from './ui/slider'
import { ScrollArea } from './ui/scroll-area'
import { Badge } from './ui/badge'
import { AudioDialog } from './AudioDialog'
import type { Song, MusicFolder, Shortcut } from '@/shared/types'

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

interface DynamicShortcutDialogProps {
  open: boolean
  shortcut: Shortcut | null
  onClose: () => void
  onMinimize?: () => void
}

const FOLDER_LABELS: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais',
  emergencia: 'Emergência'
}

const FOLDER_ICONS: Record<MusicFolder, string> = {
  sinal: '🔔',
  oracao: '🙏',
  hinos: '🎵',
  entrada: '🚶',
  especiais: '⭐',
  emergencia: '🚨'
}

export function DynamicShortcutDialog({ 
  open, 
  shortcut, 
  onClose, 
  onMinimize 
}: DynamicShortcutDialogProps) {
  const [songs, setSongs] = React.useState<Song[]>([])
  const [loading, setLoading] = React.useState(false)
  const [selectedSongId, setSelectedSongId] = React.useState<string | null>(null)
  const [specificSong, setSpecificSong] = React.useState<Song | null>(null)
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })

  // Load songs when dialog opens
  React.useEffect(() => {
    if (open && shortcut?.folder) {
      loadSongs()
    }
  }, [open, shortcut?.folder])

  // Update audio state periodically
  React.useEffect(() => {
    if (!open) return

    const updateAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const currentSong = await window.electronAPI.audio.getCurrentSong()
        setAudioState({ ...state, currentSong })
      } catch (error) {
        console.error('Error updating audio state:', error)
      }
    }

    const interval = setInterval(updateAudioState, 250)
    updateAudioState()

    return () => clearInterval(interval)
  }, [open])

  const loadSongs = async () => {
    if (!shortcut?.folder || !window.electronAPI?.database) return

    try {
      setLoading(true)
      const folderSongs = await window.electronAPI.database.getSongsByFolder(shortcut.folder)
      setSongs(folderSongs)
      
      // If shortcut has a specific song, select it
      if (shortcut.song_id) {
        setSelectedSongId(shortcut.song_id)
        const song = folderSongs.find(s => s.id === shortcut.song_id)
        if (song) {
          setSpecificSong(song)
        }
      }
    } catch (error) {
      console.error('Error loading songs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePlaySong = async (song: Song) => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.playSong(song)
      setSelectedSongId(song.id)
    } catch (error) {
      console.error('Error playing song:', error)
    }
  }

  const handlePlayFolder = async () => {
    if (!shortcut?.folder || !window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.playFromFolder(shortcut.folder)
    } catch (error) {
      console.error('Error playing from folder:', error)
    }
  }

  const handlePause = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.pause()
    } catch (error) {
      console.error('Error pausing:', error)
    }
  }

  const handleResume = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.resume()
    } catch (error) {
      console.error('Error resuming:', error)
    }
  }

  const handleStop = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.stop()
    } catch (error) {
      console.error('Error stopping:', error)
    }
  }

  const handleVolumeChange = async (value: number[]) => {
    if (!window.electronAPI?.audio) return

    try {
      const volume = value[0]
      await window.electronAPI.audio.setVolume(volume)
      setAudioState(prev => ({ ...prev, volume }))
    } catch (error) {
      console.error('Error setting volume:', error)
    }
  }

  const handleSeek = async (value: number[]) => {
    if (!window.electronAPI?.audio || audioState.duration === 0) return

    try {
      const newPosition = (value[0] / 100) * audioState.duration
      await window.electronAPI.audio.seek(newPosition)
      setAudioState(prev => ({ ...prev, position: newPosition }))
    } catch (error) {
      console.error('Error seeking:', error)
    }
  }

  const handleCloseRequest = () => {
    if (audioState.isPlaying && onMinimize) {
      onMinimize()
    } else {
      onClose()
    }
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handlePlayPause = () => {
    if (audioState.isPlaying) {
      handlePause()
    } else if (audioState.isPaused) {
      handleResume()
    } else if (selectedSongId) {
      const song = songs.find(s => s.id === selectedSongId)
      if (song) {
        handlePlaySong(song)
      }
    } else {
      handlePlayFolder()
    }
  }

  if (!shortcut) return null

  // Se é música específica, usa AudioDialog simples
  if (shortcut.song_id && specificSong) {
    return (
      <AudioDialog
        open={open}
        title={shortcut.name}
        icon={<span className="text-xl">{shortcut.folder ? FOLDER_ICONS[shortcut.folder] : '🎵'}</span>}
        song={specificSong}
        onClose={onClose}
        onMinimize={onMinimize}
        context={`dynamic-${shortcut.id}`}
      />
    )
  }

  const folderLabel = shortcut.folder ? FOLDER_LABELS[shortcut.folder] : 'Desconhecido'
  const folderIcon = shortcut.folder ? FOLDER_ICONS[shortcut.folder] : '🎵'

  return (
    <Dialog open={open} onOpenChange={handleCloseRequest}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-xl">{folderIcon}</span>
            {shortcut.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Folder Info */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">{folderLabel}</h3>
              <p className="text-sm text-muted-foreground">
                {shortcut.song_id ? 'Música específica selecionada' : 'Pasta completa (aleatório)'}
              </p>
            </div>
            <Badge variant="outline" className="font-mono">
              {shortcut.key_combination}
            </Badge>
          </div>

          {/* Quick Play Button */}
          <div className="flex gap-2">
            <Button 
              onClick={handlePlayFolder}
              className="flex-1"
              disabled={loading}
            >
              <Shuffle className="h-4 w-4 mr-2" />
              Tocar Aleatório
            </Button>
          </div>

          {/* Song List */}
          {shortcut.folder && !shortcut.song_id && (
            <Card>
              <CardHeader className="pb-3">
                <h4 className="font-medium">Escolher Música Específica</h4>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Carregando músicas...
                  </div>
                ) : songs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma música encontrada nesta pasta
                  </div>
                ) : (
                  <ScrollArea className="h-48">
                    <div className="space-y-2">
                      {songs.map((song) => (
                        <div
                          key={song.id}
                          className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted/50 ${
                            selectedSongId === song.id ? 'bg-primary/10 border-primary' : ''
                          }`}
                          onClick={() => setSelectedSongId(song.id)}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{song.title}</p>
                            <p className="text-sm text-muted-foreground capitalize">
                              {song.folder}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant={selectedSongId === song.id ? "default" : "outline"}
                            onClick={(e) => {
                              e.stopPropagation()
                              handlePlaySong(song)
                            }}
                          >
                            <Play className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          )}

          {/* Audio Player */}
          <Card>
            <CardContent className="space-y-4 pt-6">
              {/* Currently Playing */}
              {audioState.currentSong ? (
                <div className="text-center">
                  <h3 className="font-medium text-lg">{audioState.currentSong.title}</h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {audioState.currentSong.folder}
                  </p>
                </div>
              ) : (
                <p className="text-center text-muted-foreground">Nenhuma música tocando</p>
              )}

              {/* Progress bar */}
              <div className="space-y-2">
                <Slider
                  value={[audioState.duration > 0 ? (audioState.position / audioState.duration) * 100 : 0]}
                  onValueChange={handleSeek}
                  max={100}
                  step={0.1}
                  className="w-full cursor-pointer"
                  disabled={audioState.duration === 0}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatTime(audioState.position)}</span>
                  <span>{formatTime(audioState.duration)}</span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3">
                <Button
                  size="lg"
                  onClick={handlePlayPause}
                  disabled={!audioState.currentSong && !selectedSongId && songs.length === 0}
                  className="h-12 w-12"
                >
                  {audioState.isPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="h-5 w-5" />
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleStop}
                  disabled={!audioState.isPlaying && !audioState.isPaused}
                  className="h-12 w-12"
                >
                  <Square className="h-5 w-5" />
                </Button>
              </div>

              {/* Volume control */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4" />
                  <span className="text-sm">Volume: {Math.round(audioState.volume)}%</span>
                </div>
                <Slider
                  value={[audioState.volume]}
                  onValueChange={handleVolumeChange}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          {onMinimize && (
            <Button 
              variant="outline" 
              onClick={onMinimize}
              className="flex-1"
            >
              Minimizar
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={handleCloseRequest}
            className="flex-1"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
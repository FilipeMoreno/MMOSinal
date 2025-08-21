import React from 'react'
import { Play, Pause, Square, Volume2, Music } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader } from './ui/card'
import { Slider } from './ui/slider'
import type { Song } from '@/shared/types'

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

interface AudioDialogProps {
  open: boolean
  title: string
  icon?: React.ReactNode
  song?: Song
  onClose: () => void
  onMinimize?: () => void
  showMinimizeButton?: boolean
  context?: string // Contexto específico do modal (ex: 'fundo-oracao', 'hino-nacional')
}

export function AudioDialog({ 
  open, 
  title, 
  icon, 
  song, 
  onClose, 
  onMinimize,
  showMinimizeButton = true,
  context
}: AudioDialogProps) {
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })
  
  const [isMyPlayback, setIsMyPlayback] = React.useState(false) // Se este modal é responsável pela reprodução atual
  const [myPlaybackContext, setMyPlaybackContext] = React.useState<string | null>(null)

  // Update audio state periodically
  React.useEffect(() => {
    if (!open) return

    const updateAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const currentSong = await window.electronAPI.audio.getCurrentSong()
        
        setAudioState({ ...state, currentSong })
        
        // Verifica se este modal é responsável pela reprodução atual
        if (context && currentSong && song && currentSong.id === song.id) {
          // Se estamos tocando nossa música e temos contexto, somos responsáveis
          const isResponsible = myPlaybackContext === context || (!myPlaybackContext && state.isPlaying)
          setIsMyPlayback(isResponsible)
        } else {
          setIsMyPlayback(false)
        }
      } catch (error) {
        console.error('Error updating audio state:', error)
      }
    }

    const interval = setInterval(updateAudioState, 250)
    updateAudioState()

    return () => clearInterval(interval)
  }, [open, song])

  // Auto-play when dialog opens with a song (only if song actually changed)
  const [lastPlayedSongId, setLastPlayedSongId] = React.useState<string | null>(null)
  
  React.useEffect(() => {
    if (open && song && song.id !== lastPlayedSongId) {
      // Check if the same song is already playing
      if (audioState.currentSong?.id === song.id && audioState.isPlaying) {
        // Same song is already playing, just update our tracking
        setLastPlayedSongId(song.id)
        return
      }
      
      handlePlay()
      setLastPlayedSongId(song.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, song?.id, audioState.currentSong?.id, audioState.isPlaying])

  const handlePlay = async () => {
    if (!window.electronAPI?.audio || !song) return

    try {
      await window.electronAPI.audio.playSong(song)
      
      // Define este modal como responsável pela reprodução
      if (context) {
        setMyPlaybackContext(context)
        setIsMyPlayback(true)
      }
    } catch (error) {
      console.error('Error playing song:', error)
    }
  }

  const handlePause = async () => {
    if (!window.electronAPI?.audio || !isMyPlayback) return

    try {
      await window.electronAPI.audio.pause()
    } catch (error) {
      console.error('Error pausing:', error)
    }
  }

  const handleResume = async () => {
    if (!window.electronAPI?.audio || !isMyPlayback) return

    try {
      await window.electronAPI.audio.resume()
    } catch (error) {
      console.error('Error resuming:', error)
    }
  }

  const handleStop = async () => {
    if (!window.electronAPI?.audio || !isMyPlayback) return

    try {
      await window.electronAPI.audio.stop()
      setMyPlaybackContext(null)
      setIsMyPlayback(false)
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

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handlePlayPause = () => {
    if (isMyPlayback && audioState.isPlaying) {
      handlePause()
    } else if (isMyPlayback && audioState.isPaused) {
      handleResume()
    } else {
      // Sempre permite tocar para tomar controle
      handlePlay()
    }
  }

  const handleCloseRequest = () => {
    if (audioState.isPlaying && onMinimize) {
      onMinimize()
    } else {
      // Reset tracking state when actually closing
      setLastPlayedSongId(null)
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleCloseRequest}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {icon || <Music className="h-5 w-5" />}
            {title}
          </DialogTitle>
        </DialogHeader>

        <Card>
          <CardHeader className="pb-3">
            <div className="text-center">
              {song ? (
                <div>
                  <h3 className="font-medium text-lg">{song.title}</h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {song.folder}
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground">Nenhuma música selecionada</p>
              )}
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Progress bar - só mostra se for responsável pela reprodução */}
            {isMyPlayback && (
              <div className="space-y-2">
                <Slider
                  value={[audioState.duration > 0 ? (audioState.position / audioState.duration) * 100 : 0]}
                  onValueChange={handleSeek}
                  max={100}
                  step={0.1}
                  className="w-full cursor-pointer"
                  disabled={audioState.duration === 0 || !isMyPlayback}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatTime(audioState.position)}</span>
                  <span>{formatTime(audioState.duration)}</span>
                </div>
              </div>
            )}
            
            {/* Mensagem quando não é responsável */}
            {!isMyPlayback && audioState.isPlaying && (
              <div className="text-center py-4 text-muted-foreground">
                <p className="text-sm">Player controlado por outro modal</p>
                <p className="text-xs">Clique em Play para usar este modal</p>
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={handlePlayPause}
                disabled={!song}
                className="h-12 w-12"
              >
                {(isMyPlayback && audioState.isPlaying) ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                onClick={handleStop}
                disabled={!isMyPlayback || (!audioState.isPlaying && !audioState.isPaused)}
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

        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          {showMinimizeButton && onMinimize && (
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
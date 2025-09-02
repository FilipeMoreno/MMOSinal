import React from 'react'
import { Play, Pause, Square, SkipBack, SkipForward, Volume2, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Slider } from './ui/slider'
import type { Song, MusicFolder } from '@/shared/types'

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
  executionType?: 'manual' | 'scheduled'
}

interface AudioPlayerProps {
  currentFolder?: MusicFolder
  isScheduledPlayback?: boolean
}

export function AudioPlayer({ currentFolder = 'sinal', isScheduledPlayback = false }: AudioPlayerProps) {
  // Inicializamos o estado como nulo para indicar que os dados ainda não foram carregados.
  const [audioState, setAudioState] = React.useState<AudioState | null>(null)
  const [currentSong, setCurrentSong] = React.useState<Song | null>(null)
  const [showScheduleSeeker, setShowScheduleSeeker] = React.useState(true)
  const [hasResumeAvailable, setHasResumeAvailable] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true) // Novo estado de carregamento

  // Atualiza o estado do áudio periodicamente.
  React.useEffect(() => {
    const updateAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const song = await window.electronAPI.audio.getCurrentSong()
        const resumeAvailable = await window.electronAPI.audio.hasResumeAvailable()
        
        // Sincroniza o estado apenas quando os dados estão completos.
        setAudioState(state)
        setCurrentSong(song)
        setHasResumeAvailable(resumeAvailable)
        setIsLoading(false) // Desativa o estado de carregamento após a primeira atualização.
      } catch (error) {
        console.error('Error updating audio state:', error)
      }
    }

    // A atualização inicial é feita imediatamente.
    updateAudioState()
    
    // As atualizações subsequentes ocorrem a cada 250ms.
    const interval = setInterval(updateAudioState, 250)

    return () => clearInterval(interval)
  }, [])

  // Carrega a configuração do seeker.
  React.useEffect(() => {
    const loadSetting = async () => {
      if (!window.electronAPI?.database) return
      
      try {
        const setting = await window.electronAPI.database.getSetting('show_schedule_seeker')
        setShowScheduleSeeker(setting !== '0')
      } catch (error) {
        console.error('Error loading schedule seeker setting:', error)
      }
    }
    
    loadSetting()
  }, [])

  const handlePlayPause = async () => {
    if (!window.electronAPI?.audio) return

    try {
      if (audioState?.isPlaying) {
        await window.electronAPI.audio.pause()
      } else if (audioState?.isPaused) {
        await window.electronAPI.audio.resume()
      } else if (hasResumeAvailable) {
        // Se há música pausada disponível, retoma ela.
        await window.electronAPI.audio.resumeLastSong()
      } else {
        // Inicia reprodução da pasta atual.
        await window.electronAPI.audio.playFromFolder(currentFolder)
      }
    } catch (error) {
      console.error('Error toggling playback:', error)
    }
  }

  const handleStop = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.stop()
    } catch (error) {
      console.error('Error stopping playback:', error)
    }
  }

  const handlePrevious = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.playPrevious(currentFolder)
    } catch (error) {
      console.error('Error playing previous:', error)
    }
  }

  const handleNext = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.playNext(currentFolder)
    } catch (error) {
      console.error('Error playing next:', error)
    }
  }

  const handleResumeLastSong = async () => {
    if (!window.electronAPI?.audio) return

    try {
      const success = await window.electronAPI.audio.resumeLastSong()
      if (success) {
        console.log('Successfully resumed last song')
      }
    } catch (error) {
      console.error('Error resuming last song:', error)
    }
  }

  const handleVolumeChange = async (value: number[]) => {
    if (!window.electronAPI?.audio) return

    try {
      const volume = value[0]
      await window.electronAPI.audio.setVolume(volume)
      setAudioState(prev => prev ? ({ ...prev, volume }) : null)
    } catch (error) {
      console.error('Error setting volume:', error)
    }
  }

  const formatTime = (seconds: number): string => {
    if (seconds < 0) seconds = 0
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }
  
  const handleSeek = async (value: number[]) => {
    if (!window.electronAPI?.audio || audioState?.duration === 0) return

    try {
      const newPosition = (value[0] / 100) * (audioState?.duration || 0)
      await window.electronAPI.audio.seek(newPosition)
      // Atualiza posição localmente para responsividade imediata
      setAudioState(prev => prev ? ({ ...prev, position: newPosition }) : null)
      console.log('Seeked to position:', newPosition)
    } catch (error) {
      console.error('Error seeking:', error)
    }
  }
  
  // Exibe um carregador enquanto os dados não são carregados
  if (isLoading || !audioState) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    )
  }
  
  // Se é reprodução agendada e a configuração está desabilitada, não mostra os controles
  const shouldShowControls = !isScheduledPlayback || showScheduleSeeker
  
  const shouldShowPlayer = !audioState.isPlaying && !audioState.isPaused ? hasResumeAvailable : 
                          audioState.executionType === 'scheduled'

  if (!shouldShowPlayer) {
    return null
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="h-5 w-5" />
          Player de Áudio
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Informações da música atual */}
        <div className="text-center">
          {currentSong ? (
            <div>
              <h3 className="font-medium">{currentSong.title}</h3>
              <p className="text-sm text-muted-foreground capitalize">
                Pasta: {currentSong.folder}
                {isScheduledPlayback && (
                  <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    Agendamento
                  </span>
                )}
              </p>
            </div>
          ) : hasResumeAvailable ? (
            <div className="space-y-2">
              <p className="text-muted-foreground">Música pausada disponível para retomar</p>
              <Button 
                onClick={handleResumeLastSong}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                ▶️ Retomar Última Música
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground">Nenhuma música selecionada</p>
          )}
        </div>

        {shouldShowControls && (
          <>
            {/* Barra de progresso */}
            <div className="space-y-2">
              <Slider
                value={[audioState.duration > 0 ? (audioState.position / audioState.duration) * 100 : 0]}
                onValueChange={handleSeek}
                max={100}
                step={0.1}
                className="w-full cursor-pointer"
                disabled={audioState.duration === 0 || (!audioState.isPlaying && !audioState.isPaused)}
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{formatTime(audioState.position)}</span>
                <span>{formatTime(audioState.duration)}</span>
              </div>
            </div>

            {/* Controles de reprodução */}
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevious}
                disabled={!currentSong}
              >
                <SkipBack className="h-4 w-4" />
              </Button>
              
              <Button
                size="icon"
                onClick={handlePlayPause}
              >
                {audioState.isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
              
              <Button
                variant="outline"
                size="icon"
                onClick={handleStop}
                disabled={!audioState.isPlaying && !audioState.isPaused}
              >
                <Square className="h-4 w-4" />
              </Button>
              
              <Button
                variant="outline"
                size="icon"
                onClick={handleNext}
                disabled={!currentSong}
              >
                <SkipForward className="h-4 w-4" />
              </Button>
            </div>

            {/* Controle de volume */}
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
          </>
        )}

        {isScheduledPlayback && !shouldShowControls && (
          <div className="text-center py-4 text-muted-foreground">
            <p className="text-sm">Reprodução por agendamento</p>
            <p className="text-xs">Controles desabilitados nas configurações</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
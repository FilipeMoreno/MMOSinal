import React from 'react'
import { Play, Pause, Square, X, Maximize2 } from 'lucide-react'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import type { Song } from '@/shared/types'

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

interface AudioPopupProps {
  show: boolean
  title: string
  song?: Song
  onMaximize: () => void
  onClose: () => void
}

export function AudioPopup({ show, title, song, onMaximize, onClose }: AudioPopupProps) {
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })

  // Update audio state periodically
  React.useEffect(() => {
    if (!show) return

    const updateAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const currentSong = await window.electronAPI.audio.getCurrentSong()
        
        // Only update if this is our song or we don't have a specific song
        if (!song || (currentSong && currentSong.id === song.id)) {
          setAudioState({ ...state, currentSong })
        }
      } catch (error) {
        console.error('Error updating audio state:', error)
      }
    }

    const interval = setInterval(updateAudioState, 500)
    updateAudioState()

    return () => clearInterval(interval)
  }, [show, song])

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

  const handlePlayPause = () => {
    if (audioState.isPlaying) {
      handlePause()
    } else if (audioState.isPaused) {
      handleResume()
    }
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  if (!show) return null

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className="w-80 shadow-lg border-2 bg-background/95 backdrop-blur">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-sm truncate">{title}</h4>
              {song && (
                <p className="text-xs text-muted-foreground truncate">
                  {song.title}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 ml-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onMaximize}
                className="h-7 w-7 p-0"
              >
                <Maximize2 className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-7 w-7 p-0"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Progress indicator */}
          <div className="mb-3">
            <div className="w-full bg-muted h-1 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ 
                  width: audioState.duration > 0 
                    ? `${(audioState.position / audioState.duration) * 100}%` 
                    : '0%' 
                }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{formatTime(audioState.position)}</span>
              <span>{formatTime(audioState.duration)}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-2">
            <Button
              size="sm"
              onClick={handlePlayPause}
              disabled={!song}
              className="h-8 w-8 p-0"
            >
              {audioState.isPlaying ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleStop}
              disabled={!audioState.isPlaying && !audioState.isPaused}
              className="h-8 w-8 p-0"
            >
              <Square className="h-3 w-3" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
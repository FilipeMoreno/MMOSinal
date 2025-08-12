import React from 'react'
import type { Song } from '@/shared/types'

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

interface ManualAudioContextValue {
  // Audio state
  audioState: AudioState
  currentPlayingIndex: number
  selectedSongs: Song[]
  
  // Audio controls
  play: () => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  stop: () => Promise<void>
  next: () => Promise<void>
  previous: () => Promise<void>
  seek: (position: number) => Promise<void>
  setVolume: (volume: number) => Promise<void>
  
  // Playlist management
  setSelectedSongs: (songs: Song[]) => void
  setCurrentIndex: (index: number) => void
  
  // Utilities
  formatTime: (seconds: number) => string
  getCurrentSong: () => Song | undefined
}

const ManualAudioContext = React.createContext<ManualAudioContextValue | null>(null)

interface ManualAudioProviderProps {
  children: React.ReactNode
  isActive: boolean
}

export function ManualAudioProvider({ children, isActive }: ManualAudioProviderProps) {
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })
  
  const [currentPlayingIndex, setCurrentPlayingIndex] = React.useState(0)
  const [selectedSongs, setSelectedSongs] = React.useState<Song[]>([])
  
  // Update audio state when active
  React.useEffect(() => {
    if (!isActive || !window.electronAPI?.audio) return

    const updateAudioState = async () => {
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
  }, [isActive])

  // Audio control functions
  const play = async () => {
    if (selectedSongs.length === 0) return
    if (!window.electronAPI?.audio) return

    try {
      const songToPlay = selectedSongs[currentPlayingIndex]
      await window.electronAPI.audio.playSong(songToPlay)
      
      // Log execution
      await window.electronAPI.database.logExecution({
        song_played: selectedSongs.length === 1 
          ? songToPlay.title 
          : `Playlist (${selectedSongs.length} músicas)`,
        type: 'manual'
      })
    } catch (error) {
      console.error('Error playing song:', error)
    }
  }

  const pause = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.pause()
    } catch (error) {
      console.error('Error pausing:', error)
    }
  }

  const resume = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.resume()
    } catch (error) {
      console.error('Error resuming:', error)
    }
  }

  const stop = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.stop()
    } catch (error) {
      console.error('Error stopping:', error)
    }
  }

  const next = async () => {
    if (selectedSongs.length <= 1) return
    
    const nextIndex = (currentPlayingIndex + 1) % selectedSongs.length
    setCurrentPlayingIndex(nextIndex)
    
    const nextSong = selectedSongs[nextIndex]
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.playSong(nextSong)
      } catch (error) {
        console.error('Error playing next song:', error)
      }
    }
  }

  const previous = async () => {
    if (selectedSongs.length <= 1) return
    
    const prevIndex = currentPlayingIndex === 0 ? selectedSongs.length - 1 : currentPlayingIndex - 1
    setCurrentPlayingIndex(prevIndex)
    
    const prevSong = selectedSongs[prevIndex]
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.playSong(prevSong)
      } catch (error) {
        console.error('Error playing previous song:', error)
      }
    }
  }

  const seek = async (position: number) => {
    if (!window.electronAPI?.audio || audioState.duration === 0) return
    try {
      await window.electronAPI.audio.seek(position)
      setAudioState(prev => ({ ...prev, position }))
    } catch (error) {
      console.error('Error seeking:', error)
    }
  }

  const setVolume = async (volume: number) => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.setVolume(volume)
      setAudioState(prev => ({ ...prev, volume }))
    } catch (error) {
      console.error('Error setting volume:', error)
    }
  }

  const setCurrentIndex = (index: number) => {
    setCurrentPlayingIndex(Math.max(0, Math.min(index, selectedSongs.length - 1)))
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getCurrentSong = (): Song | undefined => {
    return selectedSongs[currentPlayingIndex]
  }

  const contextValue: ManualAudioContextValue = {
    audioState,
    currentPlayingIndex,
    selectedSongs,
    play,
    pause,
    resume,
    stop,
    next,
    previous,
    seek,
    setVolume,
    setSelectedSongs,
    setCurrentIndex,
    formatTime,
    getCurrentSong
  }

  return (
    <ManualAudioContext.Provider value={contextValue}>
      {children}
    </ManualAudioContext.Provider>
  )
}

export function useManualAudio() {
  const context = React.useContext(ManualAudioContext)
  if (!context) {
    throw new Error('useManualAudio must be used within a ManualAudioProvider')
  }
  return context
}
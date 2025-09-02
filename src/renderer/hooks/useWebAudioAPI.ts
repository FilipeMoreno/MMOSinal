// CÓDIGO CORRIGIDO para src/renderer/hooks/useWebAudioAPI.ts

import { useEffect, useRef, useCallback } from 'react'

interface AudioBufferCache {
  [key: string]: AudioBuffer
}

interface PlaybackState {
  isPlaying: boolean
  isPaused: boolean
  currentTime: number
  duration: number
  volume: number
}

class WebAudioManager {
  private audioContext: AudioContext | null = null
  private gainNode: GainNode | null = null
  private source: AudioBufferSourceNode | null = null
  private bufferCache: AudioBufferCache = {}
  private currentUrl: string | null = null
  private pauseTime: number = 0
  private startTime: number = 0
  private playbackState: PlaybackState = {
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: 0,
    volume: 1
  }
  private animationFrameId: number | null = null
  private onTimeUpdateCallback?: (currentTime: number, duration: number) => void
  private onEndedCallback?: () => void

  constructor() {
    this.initializeAudioContext()
  }

  private initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      this.gainNode = this.audioContext.createGain()
      this.gainNode.connect(this.audioContext.destination)
      
      // Handle audio context state changes
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume()
      }
    } catch (error) {
      console.error('Failed to initialize Web Audio Context:', error)
      throw new Error('Web Audio API not supported')
    }
  }

  async loadAudioBuffer(url: string): Promise<AudioBuffer> {
    if (this.bufferCache[url]) {
      return this.bufferCache[url]
    }

    if (!this.audioContext) {
      throw new Error('Audio context not initialized')
    }

    try {
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Failed to fetch audio: ${response.status}`)
      }
      
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
      
      // Cache the decoded buffer
      this.bufferCache[url] = audioBuffer
      
      return audioBuffer
    } catch (error) {
      console.error('Failed to load audio buffer:', error)
      throw error
    }
  }

  async play(url: string, startPosition: number = 0, volume: number = 1): Promise<void> {
    return this.internalPlay(url, startPosition, volume, true)
  }

  private async internalPlay(url: string, startPosition: number = 0, volume: number = 1, updateState: boolean = true): Promise<void> {
    if (!this.audioContext || !this.gainNode) {
      throw new Error('Audio context not initialized')
    }

    // Resume audio context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume()
    }

    try {
      // Stop current playback if any, but preserve state if updateState is false
      if (updateState) {
        this.stop()
      } else {
        // Just stop source without clearing state
        if (this.source) {
          try {
            if (this.source.onended) {
              this.source.onended = null
            }
            this.source.stop()
          } catch (error) {
            // Source may already be stopped
          }
          this.source = null
        }
        this.stopTimeTracking()
      }

      // Load audio buffer
      const audioBuffer = await this.loadAudioBuffer(url)
      
      // Create new source node
      this.source = this.audioContext.createBufferSource()
      this.source.buffer = audioBuffer
      this.source.connect(this.gainNode)

      // Set volume
      this.setVolume(volume)

      // Handle playback end
      this.source.onended = () => {
        this.handlePlaybackEnded()
      }

      // Start playback
      const when = this.audioContext.currentTime
      this.source.start(when, startPosition)
      
      if (updateState) {
        this.currentUrl = url
        this.startTime = when - startPosition
        this.pauseTime = 0
        this.playbackState = {
          isPlaying: true,
          isPaused: false,
          currentTime: startPosition,
          duration: audioBuffer.duration,
          volume: volume * 100
        }
      } else {
        // Preserve existing state but update playing status
        this.startTime = when - startPosition
        this.playbackState.isPlaying = true
        this.playbackState.isPaused = false
        this.playbackState.currentTime = startPosition
        this.playbackState.duration = audioBuffer.duration
      }

      // Start time tracking
      this.startTimeTracking()

    } catch (error) {
      console.error('Failed to play audio:', error)
      throw error
    }
  }

  pause(): void {
    if (!this.source || !this.playbackState.isPlaying) {
      return
    }

    this.pauseTime = this.getCurrentTime()
    
    // Remove the onended handler to prevent unwanted behavior
    if (this.source.onended) {
      this.source.onended = null
    }
    
    this.source.stop()
    this.source = null
    
    this.playbackState.isPlaying = false
    this.playbackState.isPaused = true
    this.playbackState.currentTime = this.pauseTime

    this.stopTimeTracking()
  }

  async resume(): Promise<void> {
    if (!this.playbackState.isPaused || !this.currentUrl) {
      return
    }

    try {
      await this.internalPlay(this.currentUrl, this.pauseTime, this.playbackState.volume / 100, false)
      this.playbackState.isPaused = false
    } catch (error) {
      console.error('Failed to resume playback:', error)
      throw error
    }
  }

  stop(): void {
    if (this.source) {
      try {
        // Remove the onended handler to prevent unwanted behavior
        if (this.source.onended) {
          this.source.onended = null
        }
        this.source.stop()
      } catch (error) {
        // Source may already be stopped
      }
      this.source = null
    }

    this.currentUrl = null
    this.pauseTime = 0
    this.startTime = 0
    this.playbackState = {
      isPlaying: false,
      isPaused: false,
      currentTime: 0,
      duration: 0,
      volume: this.playbackState.volume
    }

    this.stopTimeTracking()
  }

  seek(position: number): void {
    if (!this.currentUrl) {
      return
    }

    const wasPlaying = this.playbackState.isPlaying
    const wasPaused = this.playbackState.isPaused
    const volume = this.playbackState.volume / 100
    const url = this.currentUrl

    // Stop current playback without clearing currentUrl
    if (this.source) {
      try {
        if (this.source.onended) {
          this.source.onended = null
        }
        this.source.stop()
      } catch (error) {
        // Source may already be stopped
      }
      this.source = null
    }

    this.pauseTime = position
    this.startTime = 0
    this.playbackState.currentTime = position
    this.stopTimeTracking()

    // If was playing, restart at new position
    if (wasPlaying) {
      this.internalPlay(url, position, volume, false)
    } else if (wasPaused) {
      // If was paused, just update position but stay paused
      this.playbackState.isPaused = true
      this.playbackState.isPlaying = false
    }
  }

  setVolume(volume: number): void {
    if (!this.gainNode) {
      return
    }

    // If volume > 1, assume it's in 0-100 range, otherwise 0-1 range
    const normalizedVolume = volume > 1 ? Math.max(0, Math.min(100, volume)) / 100 : Math.max(0, Math.min(1, volume))
    this.gainNode.gain.value = normalizedVolume
    this.playbackState.volume = normalizedVolume * 100
  }

  getCurrentTime(): number {
    if (!this.audioContext || !this.playbackState.isPlaying) {
      return this.pauseTime || 0
    }

    return this.audioContext.currentTime - this.startTime
  }

  getDuration(): number {
    return this.playbackState.duration
  }

  getPlaybackState(): PlaybackState {
    return { ...this.playbackState }
  }

  onTimeUpdate(callback: (currentTime: number, duration: number) => void): void {
    this.onTimeUpdateCallback = callback
  }

  onEnded(callback: () => void): void {
    this.onEndedCallback = callback
  }

  private startTimeTracking(): void {
    this.stopTimeTracking()
    
    const updateTime = () => {
      if (this.playbackState.isPlaying) {
        const currentTime = this.getCurrentTime()
        this.playbackState.currentTime = currentTime
        
        if (this.onTimeUpdateCallback) {
          this.onTimeUpdateCallback(currentTime, this.playbackState.duration)
        }

        // Check if we've reached the end
        if (currentTime >= this.playbackState.duration) {
          this.handlePlaybackEnded()
          return
        }
      }

      if (this.playbackState.isPlaying) {
        this.animationFrameId = requestAnimationFrame(updateTime)
      }
    }

    this.animationFrameId = requestAnimationFrame(updateTime)
  }

  private stopTimeTracking(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
  }

  private handlePlaybackEnded(): void {
    this.playbackState.isPlaying = false
    this.playbackState.isPaused = false
    this.playbackState.currentTime = this.playbackState.duration

    this.stopTimeTracking()

    if (this.onEndedCallback) {
      this.onEndedCallback()
    }
  }

  cleanup(): void {
    this.stop()
    this.bufferCache = {}
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
    }
    
    this.audioContext = null
    this.gainNode = null
  }
}

export const useWebAudioAPI = () => {
  const webAudioManagerRef = useRef<WebAudioManager | null>(null)

  // Initialize Web Audio Manager
  useEffect(() => {
    try {
      webAudioManagerRef.current = new WebAudioManager()
    } catch (error) {
      console.error('Failed to initialize Web Audio API:', error)
      // Fallback to HTML Audio if Web Audio API is not supported
      return
    }

    return () => {
      if (webAudioManagerRef.current) {
        webAudioManagerRef.current.cleanup()
      }
    }
  }, [])

  // Setup IPC event handlers
  useEffect(() => {
    const webAudioManager = webAudioManagerRef.current
    if (!webAudioManager || !window.electronAPI?.audioEvents) return

    const handlePlay = async (data: { filePath: string; volume: number; position: number }) => {
      console.log('🎵 Web Audio API received play command:', data)
      try {
        const encodedPath = encodeURIComponent(data.filePath)
        const audioUrl = `mmosinal-audio://${encodedPath}`
        
        await webAudioManager.play(audioUrl, data.position, data.volume)
      } catch (error) {
        console.error('💥 Web Audio API play error:', error)
      }
    }

    // NOVO: Adicionado um manipulador de eventos para o evento `audio-preload`
    const handlePreload = async (data: { filePath: string; volume: number; position: number }) => {
      console.log('🎵 Web Audio API received preload command:', data)
      try {
        const encodedPath = encodeURIComponent(data.filePath)
        const audioUrl = `mmosinal-audio://${encodedPath}`
        
        // Carrega o buffer de áudio na memória cache
        const audioBuffer = await webAudioManager.loadAudioBuffer(audioUrl)
        
        // Atualiza a posição e a duração no estado do WebAudioManager sem iniciar a reprodução.
        // Isso garantirá que o `getState` retorne os valores corretos.
        if (window.electronAPI?.audio?.updatePosition) {
          window.electronAPI.audio.updatePosition(data.position, audioBuffer.duration)
        }
      } catch (error) {
        console.error('💥 Web Audio API preload error:', error)
      }
    }

    const handlePause = () => {
      webAudioManager.pause()
    }

    const handleResume = async () => {
      try {
        await webAudioManager.resume()
      } catch (error) {
        console.error('💥 Web Audio API resume error:', error)
      }
    }

    const handleStop = () => {
      webAudioManager.stop()
      
      // Update main process
      if (window.electronAPI?.audio?.updatePosition) {
        window.electronAPI.audio.updatePosition(0, 0)
      }
    }

    const handleVolume = (volume: number) => {
      webAudioManager.setVolume(volume)
    }

    const handleSeek = (position: number) => {
      webAudioManager.seek(position)
    }

    // Set up callbacks
    webAudioManager.onTimeUpdate((currentTime, duration) => {
      if (window.electronAPI?.audio?.updatePosition) {
        window.electronAPI.audio.updatePosition(currentTime, duration)
      }
    })

    webAudioManager.onEnded(() => {
      console.log('🏁 Web Audio API playback finished.')
      if (window.electronAPI?.audio?.onSongEnded) {
        window.electronAPI.audio.onSongEnded()
      }
    })

    // Register IPC event handlers
    const removePlay = window.electronAPI.audioEvents.onPlay(handlePlay)
    // NOVO: Registra o manipulador de eventos para o preload
    const removePreload = window.electronAPI.audioEvents.onPreload(handlePreload)
    const removePause = window.electronAPI.audioEvents.onPause(handlePause)
    const removeResume = window.electronAPI.audioEvents.onResume(handleResume)
    const removeStop = window.electronAPI.audioEvents.onStop(handleStop)
    const removeVolume = window.electronAPI.audioEvents.onVolume(handleVolume)
    const removeSeek = window.electronAPI.audioEvents.onSeek ? window.electronAPI.audioEvents.onSeek(handleSeek) : () => {}

    return () => {
      removePlay()
      removePreload() // NOVO: Remove o listener do preload no cleanup
      removePause()
      removeResume()
      removeStop()
      removeVolume()
      removeSeek()
    }
  }, [])

  return webAudioManagerRef.current
}
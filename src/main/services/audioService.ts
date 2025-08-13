// CÓDIGO CORRIGIDO E COMPLETO para src/main/services/audioService.ts

import { join } from 'path'
import { app } from 'electron'
import { database } from '../database/database'
import type { Song, MusicFolder } from '../../shared/types'
import { loggingService } from './loggingService'

export interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
  executionType?: 'manual' | 'scheduled'
}

export class AudioService {
  private currentSong: Song | null = null
  private volume: number = 0.8
  private state: AudioState = {
    isPlaying: false,
    volume: 0.8,
    position: 0,
    duration: 0,
    isPaused: false,
    executionType: 'manual'
  }
  private mainWindow: any = null
  private positionUpdater: NodeJS.Timeout | null = null

  constructor() {}

  async initialize(): Promise<void> {
    try {
      await loggingService.info('Initializing AudioService', 'AUDIO')
      
      await this.loadVolumeFromSettings()
      await this.loadLastPlayedSong()
      console.log('AudioService initialized. Last song loaded from position:', this.state.position)
      
      if (this.currentSong && this.state.position > 0) {
        console.log('Preloading audio for resumed playback:', this.currentSong.title)
        await this.preloadAudioForResume()
        await loggingService.logAudioOperation('preload_resume', this.currentSong.filename, true)
      }
      
      await loggingService.info('AudioService initialized successfully', 'AUDIO')
    } catch (error: any) {
      await loggingService.logAudioOperation('initialize', undefined, false, { error: error.message })
      throw error
    }
  }

  setMainWindow(window: any): void {
    this.mainWindow = window
  }

  getMainWindow(): any {
    return this.mainWindow
  }

  private async loadLastPlayedSong(): Promise<void> {
    try {
      const lastSongId = database.getSetting('current_song_id')
      if (lastSongId) {
        const song = database.getSongById(lastSongId)
        if (song) {
          const position = parseInt(database.getSetting(`song_position_${song.id}`) || '0')
          const wasPlaying = database.getSetting('audio_was_playing') === 'true'
          const executionType = database.getSetting('execution_type') as 'manual' | 'scheduled' || 'manual'
          
          this.currentSong = song
          this.state.currentSong = song
          this.state.position = position
          this.state.duration = song.duration
          this.state.executionType = executionType
          
          if ((wasPlaying || position > 5) && position > 0) {
            this.state.isPaused = true
            console.log(`Last song was playing at position ${position}s, ready to resume`)
          }
          
          console.log(`Loaded last played song: ${song.title} at position ${position}s (${executionType})`)
        }
      }
    } catch (error) {
      console.error('Error loading last played song:', error)
    }
  }

  private async loadVolumeFromSettings(): Promise<void> {
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      const volumeSetting = database.getSetting('volume')
      if (volumeSetting) {
        const volumeValue = parseInt(volumeSetting)
        this.volume = volumeValue / 100
        this.state.volume = volumeValue
      }
    } catch (error) {
      console.error('Error loading volume setting:', error)
      this.volume = 0.8
      this.state.volume = 80
    }
  }

  private getMusicPath(folder: MusicFolder, filename: string): string {
    const userDataPath = app.getPath('userData')
    return join(userDataPath, 'music', folder, filename)
  }

  async playSong(song: Song, executionType: 'manual' | 'scheduled' = 'manual'): Promise<boolean> {
    try {
      await loggingService.logAudioOperation(`play_song_${executionType}`, song.filename, true, { 
        songId: song.id, 
        title: song.title, 
        folder: song.folder,
        executionType 
      })
      
      if (this.state.isPlaying || (this.state.isPaused && this.currentSong?.id !== song.id)) {
        this.stop(false)
      }

      const filePath = this.getMusicPath(song.folder, song.filename)
      let startPosition = 0
      
      if (executionType === 'scheduled') {
        startPosition = parseInt(database.getSetting(`song_position_${song.id}`) || '0')
        console.log(`Scheduled playback starting at saved position: ${startPosition}s`)
      } else {
        if (this.state.isPaused && this.currentSong?.id === song.id) {
          startPosition = this.state.position
          console.log(`Resuming manual playback from saved position: ${startPosition}s`)
        } else {
          startPosition = 0
          // Don't reset position in database for manual playback
          await loggingService.info('Starting new manual playback from beginning', 'AUDIO', {
            songId: song.id,
            title: song.title,
            executionType
          })
        }
      }
      
      if (this.mainWindow?.webContents) {
        this.mainWindow.webContents.send('audio-play', {
          filePath,
          volume: this.volume,
          position: startPosition
        })
      } else {
        return false
      }

      this.currentSong = song
      this.state = { ...this.state, currentSong: song, isPlaying: true, isPaused: false, position: startPosition, duration: song.duration || 0, executionType }

      database.setSetting('current_song_id', song.id)
      database.setSetting('audio_was_playing', 'true')
      database.setSetting('execution_type', executionType)
      database.logExecution({ song_played: song.title, type: executionType, schedule_id: executionType === 'scheduled' ? database.getSetting('last_schedule_id') : undefined })
      this.startPositionUpdater()

      await loggingService.info(`Playing ${executionType} song: ${song.title} from position ${startPosition}s`, 'AUDIO', {
        songId: song.id,
        title: song.title,
        filename: song.filename,
        folder: song.folder,
        executionType,
        startPosition
      })
      return true
    } catch (error) {
      console.error('Error playing song:', error)
      return false
    }
  }

  async playFromFolder(folder: MusicFolder, executionType: 'manual' | 'scheduled' = 'manual'): Promise<boolean> {
    try {
      await loggingService.logAudioOperation(`play_from_folder_${executionType}`, folder, true, { folder, executionType })
      
      const songs = database.getSongsByFolder(folder)
      if (songs.length === 0) {
        await loggingService.logAudioOperation(`play_from_folder_${executionType}`, folder, false, { error: 'No songs in folder' })
        return false
      }

      if (executionType === 'scheduled') {
        if (this.state.isPlaying || this.state.isPaused) {
          this.stop(false)
        }
      } else {
        if (this.state.isPaused && this.currentSong?.folder === folder) {
          return this.resume()
        }
        if (this.state.isPaused && this.currentSong?.folder !== folder) {
          this.stop(true)
        }
      }

      const currentSongId = database.getSetting(`current_song_${folder}`)
      let currentSongIndex = currentSongId ? songs.findIndex(s => s.id === currentSongId) : -1
      if (currentSongIndex === -1) currentSongIndex = 0

      const songToPlay = songs[currentSongIndex]
      database.setSetting(`current_song_${folder}`, songToPlay.id)
      return await this.playSong(songToPlay, executionType)
    } catch (error) {
      console.error('Error playing from folder:', error)
      return false
    }
  }

  pause(): boolean {
    if (this.state.isPlaying) {
      loggingService.logAudioOperation('pause', this.currentSong?.filename, true, { 
        songId: this.currentSong?.id,
        position: this.state.position 
      })
      this.mainWindow?.webContents.send('audio-pause')
      this.state.isPlaying = false
      this.state.isPaused = true
      this.stopPositionUpdater()
      database.setSetting('audio_was_playing', 'false')
      return true
    }
    return false
  }

  resume(): boolean {
    if (this.state.isPaused && this.currentSong) {
      loggingService.logAudioOperation('resume', this.currentSong.filename, true, { 
        songId: this.currentSong.id,
        position: this.state.position 
      })
      this.mainWindow?.webContents.send('audio-resume')
      this.state.isPlaying = true
      this.state.isPaused = false
      this.startPositionUpdater()
      database.setSetting('audio_was_playing', 'true')
      return true
    }
    return false
  }

  stop(resetPosition = true): boolean {
    if (this.state.isPlaying || this.state.isPaused) {
      loggingService.logAudioOperation('stop', this.currentSong?.filename, true, { 
        songId: this.currentSong?.id,
        position: this.state.position,
        resetPosition 
      })
      this.mainWindow?.webContents.send('audio-stop')
      
      // Only save position for scheduled playback
      if (!resetPosition && this.currentSong && this.state.position > 0 && this.state.executionType === 'scheduled') {
        database.updateSongPosition(this.currentSong.id, Math.floor(this.state.position))
      }
      
      this.state.isPlaying = false
      this.state.isPaused = false
      this.stopPositionUpdater()
      database.setSetting('audio_was_playing', 'false')
      
      // Only reset position in database for scheduled playback
      if (resetPosition && this.currentSong && this.state.executionType === 'scheduled') {
        database.updateSongPosition(this.currentSong.id, 0)
      }
      
      if (resetPosition) {
        this.state.position = 0
      }
      return true
    }
    return false
  }

  setVolume(volume: number): boolean {
    loggingService.logAudioOperation('set_volume', undefined, true, { volume, normalizedVolume: volume / 100 })
    
    const normalizedVolume = Math.max(0, Math.min(1, volume / 100))
    this.volume = normalizedVolume
    this.state.volume = volume
    this.mainWindow?.webContents.send('audio-volume', normalizedVolume)
    database.setSetting('volume', volume.toString())
    return true
  }

  getState = () => ({ ...this.state })
  getCurrentSong = () => this.currentSong

  seek(position: number): boolean {
    this.mainWindow?.webContents.send('audio-seek', position)
    this.state.position = position
    return true
  }

  updatePosition(position: number, duration: number): void {
    this.state.position = position
    this.state.duration = duration
    
    // Only save position for scheduled playback, not manual
    if (this.currentSong && position > 0 && this.state.executionType === 'scheduled') {
      database.updateSongPosition(this.currentSong.id, Math.floor(position))
    }
    
    if (position >= duration - 0.5 && duration > 0) {
      this.stopPositionUpdater()
      if (this.currentSong) {
        // Only reset position for scheduled playback
        if (this.state.executionType === 'scheduled') {
          database.updateSongPosition(this.currentSong.id, 0)
        }
        this.onSongEnded()
      }
    }
  }

  private startPositionUpdater = () => {
    this.stopPositionUpdater()
    this.positionUpdater = setInterval(() => {
      if (this.state.isPlaying && this.currentSong && this.state.executionType === 'scheduled') {
        database.updateSongPosition(this.currentSong.id, this.state.position)
      }
    }, 1000)
  }

  private stopPositionUpdater = () => {
    if (this.positionUpdater) {
      clearInterval(this.positionUpdater)
      this.positionUpdater = null
    }
  }

  async playNext(folder: MusicFolder, executionType: 'manual' | 'scheduled' = 'manual'): Promise<boolean> {
    try {
      const songs = database.getSongsByFolder(folder)
      if (songs.length === 0) return false
      
      const randomMode = database.getSetting('random_mode') === '1'
      let nextSong: Song
      
      if (randomMode) {
        let randomIndex: number, attempts = 0
        do {
          randomIndex = Math.floor(Math.random() * songs.length)
          attempts++
        } while (songs.length > 1 && this.currentSong && songs[randomIndex].id === this.currentSong.id && attempts < 10)
        nextSong = songs[randomIndex]
      } else {
        const currentIndex = this.currentSong ? songs.findIndex(s => s.id === this.currentSong!.id) : -1
        const nextIndex = (currentIndex + 1) % songs.length
        nextSong = songs[nextIndex]
      }
      
      database.setSetting(`current_song_${folder}`, nextSong.id)
      return await this.playSong(nextSong, executionType)
    } catch (error) {
      console.error('Error playing next song:', error)
      return false
    }
  }

  async playPrevious(folder: MusicFolder, executionType: 'manual' | 'scheduled' = 'manual'): Promise<boolean> {
    try {
      const songs = database.getSongsByFolder(folder)
      if (songs.length === 0) return false
      
      const randomMode = database.getSetting('random_mode') === '1'
      let previousSong: Song
      
      if (randomMode) {
        let randomIndex: number, attempts = 0
        do {
          randomIndex = Math.floor(Math.random() * songs.length)
          attempts++
        } while (songs.length > 1 && this.currentSong && songs[randomIndex].id === this.currentSong.id && attempts < 10)
        previousSong = songs[randomIndex]
      } else {
        const currentIndex = this.currentSong ? songs.findIndex(s => s.id === this.currentSong!.id) : 0
        const previousIndex = currentIndex === 0 ? songs.length - 1 : currentIndex - 1
        previousSong = songs[previousIndex]
      }
      
      database.setSetting(`current_song_${folder}`, previousSong.id)
      return await this.playSong(previousSong, executionType)
    } catch (error) {
      console.error('Error playing previous song:', error)
      return false
    }
  }

  private async preloadAudioForResume(): Promise<void> {
    if (!this.currentSong || !this.mainWindow?.webContents) return
    const filePath = this.getMusicPath(this.currentSong.folder, this.currentSong.filename)
    this.mainWindow.webContents.send('audio-preload', { filePath, volume: this.volume, position: this.state.position, duration: this.currentSong.duration })
  }

  async resumeLastSong(): Promise<boolean> {
    if (this.state.isPaused && this.currentSong) {
      return await this.playSong(this.currentSong, this.state.executionType || 'manual')
    }
    return false
  }

  hasResumeAvailable = () => this.state.isPaused && this.currentSong !== null && this.state.position >= 0

  async onSongEnded(): Promise<boolean> {
    if (!this.currentSong) return false

    console.log(`Song ended: ${this.currentSong.title}, execution type: ${this.state.executionType}`)
    
    // Only reset position in database for scheduled playback
    if (this.state.executionType === 'scheduled') {
      database.updateSongPosition(this.currentSong.id, 0)
    }
    
    this.state.position = 0
    this.state.isPlaying = false
    this.state.isPaused = false

    // For hymns folder, stop playback after one song (single-play behavior)
    if (this.currentSong.folder === 'hinos') {
      console.log('Hymn ended, stopping playback (single-play mode)')
      return false
    }

    // For other folders, continue playing next song for continuity
    console.log('Song ended, playing next song in folder to ensure continuity.')
    return await this.playNext(this.currentSong.folder, this.state.executionType)
  }

  stopScheduled(): boolean {
    if (this.state.isPlaying || this.state.isPaused) {
      // Always save position for scheduled playback (this method is only called for scheduled)
      if (this.currentSong && this.state.position > 0) {
        database.updateSongPosition(this.currentSong.id, Math.floor(this.state.position))
      }
      this.mainWindow?.webContents.send('audio-pause')
      this.state.isPlaying = false
      this.state.isPaused = true
      this.stopPositionUpdater()
      database.setSetting('audio_was_playing', 'false')
      return true
    }
    return false
  }

  cleanup(): void {
    try {
      if (this.mainWindow && !this.mainWindow.webContents.isDestroyed()) {
        this.mainWindow.webContents.send('audio-cleanup')
      }
    } catch (error) { /* Ignora o erro se a janela já foi fechada */ }
    this.stopPositionUpdater()
  }
}

export const audioService = new AudioService()
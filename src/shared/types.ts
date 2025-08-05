// Database types
export interface Song {
  id: string
  filename: string
  title: string
  folder: MusicFolder
  duration: number
  position_seconds: number
  created_at: string
}

export interface Schedule {
  id: string
  day_of_week: number // 0-6 (Sunday-Saturday)
  time: string // HH:MM format
  folder: MusicFolder
  duration_seconds: number // duração da reprodução em segundos
  is_active: boolean
  created_at: string
}

export interface Hymn {
  id: string
  type: 'nacional' | 'colegio'
  filename: string
  title: string
  created_at: string
}

export interface Setting {
  key: string
  value: string
}

export interface ExecutionLog {
  id: string
  schedule_id?: string
  executed_at: string
  song_played: string
  type: 'scheduled' | 'manual' | 'hymn'
}

// Music folder types
export type MusicFolder = 'sinal' | 'oracao' | 'hinos' | 'entrada' | 'especiais'

export const MUSIC_FOLDERS: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais'
}

// Audio player types
export interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
}

// Backup types
export interface BackupMetadata {
  version: string
  created_at: string
  app_version: string
  hash: string
}

// UI types
export interface NextSignal {
  schedule: Schedule
  timeUntil: string
  countdown: number // seconds
}

// Error handling types
export interface StandardError {
  code: string
  message: string
  details?: any
  context?: string
  timestamp?: string
}

export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: StandardError
}
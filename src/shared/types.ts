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
  type: 'scheduled' | 'manual' | 'hymn' | 'license_activation' | 'login'
  details?: string
}

export interface Shortcut {
  id: string
  name: string
  description?: string
  key_combination: string
  song_id?: string
  folder?: MusicFolder
  display_order: number
  is_active: boolean
  created_at: string
}

// Music folder types
export type MusicFolder = 'sinal' | 'oracao' | 'hinos' | 'entrada' | 'especiais' | 'emergencia'

export const MUSIC_FOLDERS: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais',
  emergencia: 'Emergência'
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

// R2 Backup types
export interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  endpoint?: string
  region?: string
}

export interface R2BackupUploadResult {
  success: boolean
  url?: string
  key?: string
  error?: string
  uploadedAt: string
}

export interface R2BackupListItem {
  key: string
  size: number
  lastModified: Date
  url: string
}

// License types
export interface LicenseInfo {
  id: string
  userId: string
  deviceId: string
  licenseKey: string
  status: 'active' | 'expired' | 'trial' | 'inactive'
  expiresAt: string
  activatedAt: string
  trialStartedAt?: string
  trialEndsAt?: string
  features: string[]
  lastValidation: string
  offlineValidUntil: string
}

export interface LicenseStatus {
  licensed: boolean
  isTrialActive: boolean
  trialDaysLeft: number
  expiresAt?: string
  features: string[]
  status: 'active' | 'expired' | 'trial' | 'inactive'
  needsActivation: boolean
}

// Cloud backup types
export interface CloudBackup {
  id: string
  cloudKey: string
  fileName: string
  fileSize: number
  uploadDate: string
  backupHash: string
  status: 'uploaded' | 'failed' | 'deleted'
  errorMessage?: string
  createdAt: string
  updatedAt: string
}
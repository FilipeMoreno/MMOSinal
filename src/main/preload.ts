import { contextBridge, ipcRenderer } from 'electron'

// Define the API that will be available in the renderer process
const electronAPI = {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getCurrentChangelog: () => ipcRenderer.invoke('get-current-changelog'),
  
  // App operations
  app: {
    setAutoLaunch: (enable: boolean) => ipcRenderer.invoke('app-set-auto-launch', enable),
    getAutoLaunch: () => ipcRenderer.invoke('app-get-auto-launch'),
    resetProgram: () => ipcRenderer.invoke('app-reset-program'),
    restart: () => ipcRenderer.invoke('app-restart')
  },

  // Window operations
  setWindowTitle: (title: string) => ipcRenderer.invoke('window-set-title', title),

  settings: {
    isFirstRun: () => ipcRenderer.invoke('settings-is-first-run'),
    setFirstRunDone: () => ipcRenderer.invoke('settings-set-first-run-done'),
    markInitialized: () => ipcRenderer.invoke('settings-mark-initialized')
  },
  
  // Database operations
  database: {
    // Settings
    getSetting: (key: string) => ipcRenderer.invoke('db-get-setting', key),
    setSetting: (key: string, value: string) => ipcRenderer.invoke('db-set-setting', key, value),
    getAllSettings: () => ipcRenderer.invoke('db-get-all-settings'),
    
    // Songs
    getSongsByFolder: (folder: string) => ipcRenderer.invoke('db-get-songs-by-folder', folder),
    createSong: (song: any) => ipcRenderer.invoke('db-create-song', song),
    updateSongPosition: (id: string, position: number) => ipcRenderer.invoke('db-update-song-position', id, position),
    deleteSong: (id: string) => ipcRenderer.invoke('db-delete-song', id),
    
    // Schedules
    getAllSchedules: () => ipcRenderer.invoke('db-get-all-schedules'),
    getActiveSchedules: () => ipcRenderer.invoke('db-get-active-schedules'),
    createSchedule: (schedule: any) => ipcRenderer.invoke('db-create-schedule', schedule),
    updateSchedule: (id: string, updates: any) => ipcRenderer.invoke('db-update-schedule', id, updates),
    deleteSchedule: (id: string) => ipcRenderer.invoke('db-delete-schedule', id),
    
    // Hymns
    getHymnByType: (type: 'nacional' | 'colegio') => ipcRenderer.invoke('db-get-hymn-by-type', type),
    getAllHymns: () => ipcRenderer.invoke('db-get-all-hymns'),
    createHymn: (hymn: any) => ipcRenderer.invoke('db-create-hymn', hymn),
    
    // Shortcuts
    getAllShortcuts: () => ipcRenderer.invoke('db-get-all-shortcuts'),
    getActiveShortcuts: () => ipcRenderer.invoke('db-get-active-shortcuts'),
    getShortcutById: (id: string) => ipcRenderer.invoke('db-get-shortcut-by-id', id),
    getShortcutByKeyCombination: (keyCombination: string) => ipcRenderer.invoke('db-get-shortcut-by-key', keyCombination),
    createShortcut: (shortcut: any) => ipcRenderer.invoke('db-create-shortcut', shortcut),
    updateShortcut: (id: string, updates: any) => ipcRenderer.invoke('db-update-shortcut', id, updates),
    deleteShortcut: (id: string) => ipcRenderer.invoke('db-delete-shortcut', id),
    reorderShortcuts: (shortcutOrders: { id: string, display_order: number }[]) => ipcRenderer.invoke('db-reorder-shortcuts', shortcutOrders),
    
    // Execution log
    logExecution: (log: any) => ipcRenderer.invoke('db-log-execution', log),
    getRecentExecutions: (limit?: number) => ipcRenderer.invoke('db-get-recent-executions', limit)
  },
  
  // Audio operations
  audio: {
    playSong: (song: any) => ipcRenderer.invoke('audio-play-song', song),
    playFromFolder: (folder: string) => ipcRenderer.invoke('audio-play-from-folder', folder),
    pause: () => ipcRenderer.invoke('audio-pause'),
    resume: () => ipcRenderer.invoke('audio-resume'),
    stop: () => ipcRenderer.invoke('audio-stop'),
    stopScheduled: () => ipcRenderer.invoke('audio-stop-scheduled'),
    setVolume: (volume: number) => ipcRenderer.invoke('audio-set-volume', volume),
    getState: () => ipcRenderer.invoke('audio-get-state'),
    getCurrentSong: () => ipcRenderer.invoke('audio-get-current-song'),
    playNext: (folder: string) => ipcRenderer.invoke('audio-play-next', folder),
    playPrevious: (folder: string) => ipcRenderer.invoke('audio-play-previous', folder),
    seek: (position: number) => ipcRenderer.invoke('audio-seek', position),
    updatePosition: (position: number, duration: number) => ipcRenderer.invoke('audio-update-position', position, duration),
    resumeLastSong: () => ipcRenderer.invoke('audio-resume-last-song'),
    hasResumeAvailable: () => ipcRenderer.invoke('audio-has-resume-available'),
    onSongEnded: () => ipcRenderer.invoke('audio-on-song-ended')
  },
  
  // File system operations
  fs: {
    getMusicFolderPath: (folder?: string) => ipcRenderer.invoke('fs-get-music-folder-path', folder),
    listFilesInFolder: (folder: string) => ipcRenderer.invoke('fs-list-files-in-folder', folder),
    uploadMusicFiles: (folder: string) => ipcRenderer.invoke('fs-upload-music-files', folder),
    deleteMusicFile: (folder: string, fileName: string) => ipcRenderer.invoke('fs-delete-music-file', folder, fileName),
    getAllMusicFolders: () => ipcRenderer.invoke('fs-get-all-music-folders'),
    createMusicFolder: (folderName: string, displayName?: string) => ipcRenderer.invoke('fs-create-music-folder', folderName, displayName),
    deleteMusicFolder: (folderName: string) => ipcRenderer.invoke('fs-delete-music-folder', folderName),
    renameMusicFolder: (oldName: string, newName: string, displayName?: string) => ipcRenderer.invoke('fs-rename-music-folder', oldName, newName, displayName)
  },

  // Scheduler operations
  scheduler: {
    getNextSchedule: () => ipcRenderer.invoke('scheduler-get-next-schedule'),
    toggleSchedule: (scheduleId: string, isActive: boolean) => ipcRenderer.invoke('scheduler-toggle-schedule', scheduleId, isActive),
    getScheduleCount: () => ipcRenderer.invoke('scheduler-get-schedule-count'),
    setAutoStart: (enabled: boolean) => ipcRenderer.invoke('scheduler-set-auto-start', enabled)
  },

  // Backup operations
  backup: {
    create: () => ipcRenderer.invoke('backup-create'),
    createAuto: () => ipcRenderer.invoke('backup-create-auto'),
    selectFile: () => ipcRenderer.invoke('backup-select-file'),
    restore: () => ipcRenderer.invoke('backup-restore'),
    restoreFromFile: (filePath: string) => ipcRenderer.invoke('backup-restore-from-file', filePath),
    restoreWithRestart: (filePath?: string) => ipcRenderer.invoke('backup-restore-with-restart', filePath),
    restoreWithProgress: (filePath: string) => ipcRenderer.invoke('backup-restore-with-progress', filePath),
    validate: (filePath: string) => ipcRenderer.invoke('backup-validate', filePath),
    getList: () => ipcRenderer.invoke('backup-get-list'),
    cleanupOld: () => ipcRenderer.invoke('backup-cleanup-old'),
    startAuto: () => ipcRenderer.invoke('backup-start-auto'),
    stopAuto: () => ipcRenderer.invoke('backup-stop-auto'),
    delete: (filePath: string) => ipcRenderer.invoke('backup-delete', filePath),
    export: (fileName: string) => ipcRenderer.invoke('backup-export', fileName)
  },

  // Time operations
  time: {
    getCurrentTime: () => ipcRenderer.invoke('time-get-current'),
    getSyncStatus: () => ipcRenderer.invoke('time-get-sync-status'),
    forceSync: () => ipcRenderer.invoke('time-force-sync'),
    getTimeDifference: () => ipcRenderer.invoke('time-get-difference')
  },

  // Update operations
  update: {
    checkForUpdates: () => ipcRenderer.invoke('update-check-for-updates'),
    downloadUpdate: () => ipcRenderer.invoke('update-download-update'),
    quitAndInstall: () => ipcRenderer.invoke('update-quit-and-install'),
    getStatus: () => ipcRenderer.invoke('update-get-status'),
    
    // Event listeners for update events
    onUpdateChecking: (callback: () => void) => {
      ipcRenderer.on('update-checking', callback)
      return () => ipcRenderer.removeListener('update-checking', callback)
    },
    onUpdateAvailable: (callback: () => void) => {
      ipcRenderer.on('update-available', callback)
      return () => ipcRenderer.removeListener('update-available', callback)
    },
    onUpdateNotAvailable: (callback: () => void) => {
      ipcRenderer.on('update-not-available', callback)
      return () => ipcRenderer.removeListener('update-not-available', callback)
    },
    onUpdateError: (callback: (error: string) => void) => {
      const handler = (_: any, error: string) => callback(error)
      ipcRenderer.on('update-error', handler)
      return () => ipcRenderer.removeListener('update-error', handler)
    },
    onUpdateDownloadProgress: (callback: (progress: any) => void) => {
      const handler = (_: any, progress: any) => callback(progress)
      ipcRenderer.on('update-download-progress', handler)
      return () => ipcRenderer.removeListener('update-download-progress', handler)
    },
    onUpdateDownloaded: (callback: (info: any) => void) => {
      const handler = (_: any, info: any) => callback(info)
      ipcRenderer.on('update-downloaded', handler)
      return () => ipcRenderer.removeListener('update-downloaded', handler)
    },
    onShowRestartDialog: (callback: (data: { title: string; message: string; detail: string }) => void) => {
      const handler = (_: any, data: { title: string; message: string; detail: string }) => callback(data)
      ipcRenderer.on('show-restart-dialog', handler)
      return () => ipcRenderer.removeListener('show-restart-dialog', handler)
    },
    onAutoUpdateAvailable: (callback: (data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => void) => {
      const handler = (_: any, data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => callback(data)
      ipcRenderer.on('auto-update-available', handler)
      return () => ipcRenderer.removeListener('auto-update-available', handler)
    },
    onUpdateRestarting: (callback: (data: { message: string; detail: string }) => void) => {
      const handler = (_: any, data: { message: string; detail: string }) => callback(data)
      ipcRenderer.on('update-restarting', handler)
      return () => ipcRenderer.removeListener('update-restarting', handler)
    },
    onManualUpdateAvailable: (callback: (data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => void) => {
      const handler = (_: any, data: { version: string; releaseDate?: string; releaseName?: string; releaseNotes?: string }) => callback(data)
      ipcRenderer.on('manual-update-available', handler)
      return () => ipcRenderer.removeListener('manual-update-available', handler)
    },
    onManualUpdateNotAvailable: (callback: (data: { version: string }) => void) => {
      const handler = (_: any, data: { version: string }) => callback(data)
      ipcRenderer.on('manual-update-not-available', handler)
      return () => ipcRenderer.removeListener('manual-update-not-available', handler)
    },
    onManualUpdateError: (callback: (data: { error: string }) => void) => {
      const handler = (_: any, data: { error: string }) => callback(data)
      ipcRenderer.on('manual-update-error', handler)
      return () => ipcRenderer.removeListener('manual-update-error', handler)
    }
  },

  // Audio event listeners for renderer-side audio handling
  audioEvents: {
    onPlay: (callback: (data: any) => void) => {
      const handler = (_: any, data: any) => callback(data)
      ipcRenderer.on('audio-play', handler)
      return () => ipcRenderer.removeListener('audio-play', handler)
    },
    onPause: (callback: () => void) => {
      const handler = () => callback()
      ipcRenderer.on('audio-pause', handler)
      return () => ipcRenderer.removeListener('audio-pause', handler)
    },
    onResume: (callback: () => void) => {
      const handler = () => callback()
      ipcRenderer.on('audio-resume', handler)
      return () => ipcRenderer.removeListener('audio-resume', handler)
    },
    onStop: (callback: () => void) => {
      const handler = () => callback()
      ipcRenderer.on('audio-stop', handler)
      return () => ipcRenderer.removeListener('audio-stop', handler)
    },
    onVolume: (callback: (volume: number) => void) => {
      const handler = (_: any, volume: number) => callback(volume)
      ipcRenderer.on('audio-volume', handler)
      return () => ipcRenderer.removeListener('audio-volume', handler)
    },
    onSeek: (callback: (position: number) => void) => {
      const handler = (_: any, position: number) => callback(position)
      ipcRenderer.on('audio-seek', handler)
      return () => ipcRenderer.removeListener('audio-seek', handler)
    },
    onPreload: (callback: (data: any) => void) => {
      const handler = (_: any, data: any) => callback(data)
      ipcRenderer.on('audio-preload', handler)
      return () => ipcRenderer.removeListener('audio-preload', handler)
    },
    onCleanup: (callback: () => void) => {
      const handler = () => callback()
      ipcRenderer.on('audio-cleanup', handler)
      return () => ipcRenderer.removeListener('audio-cleanup', handler)
    }
  },

  // Navigation event listener
  navigation: {
    navigate: (destination: string) => ipcRenderer.invoke('navigation-navigate', destination),
    onNavigate: (callback: (tabId: string) => void) => {
      const handler = (_: any, tabId: string) => callback(tabId)
      ipcRenderer.on('navigate-to-tab', handler)
      return () => ipcRenderer.removeListener('navigate-to-tab', handler)
    },
    onShowCurrentVersionNotes: (callback: (data: { version: string }) => void) => {
      const handler = (_: any, data: { version: string }) => callback(data)
      ipcRenderer.on('show-current-version-notes', handler)
      return () => ipcRenderer.removeListener('show-current-version-notes', handler)  
    }
  },

  // Schedule event listeners
  schedule: {
    onScheduleStarted: (callback: (data: any) => void) => {
      const handler = (_: any, data: any) => callback(data)
      ipcRenderer.on('schedule-started', handler)
      return () => ipcRenderer.removeListener('schedule-started', handler)
    },
    onScheduleEnded: (callback: (data: any) => void) => {
      const handler = (_: any, data: any) => callback(data)
      ipcRenderer.on('schedule-ended', handler)
      return () => ipcRenderer.removeListener('schedule-ended', handler)
    }
  },

  // Logging operations
  logging: {
    getLogFiles: () => ipcRenderer.invoke('logging-get-log-files'),
    readLogFile: (filename?: string) => ipcRenderer.invoke('logging-read-log-file', filename),
    getRecentLogs: (lines?: number) => ipcRenderer.invoke('logging-get-recent-logs', lines),
    clearAllLogs: () => ipcRenderer.invoke('logging-clear-all-logs'),
    exportLogs: (outputPath: string) => ipcRenderer.invoke('logging-export-logs', outputPath),
    getConfig: () => ipcRenderer.invoke('logging-get-config'),
    updateConfig: (config: any) => ipcRenderer.invoke('logging-update-config', config)
  },


  // License operations
  license: {
    getStatus: () => ipcRenderer.invoke('license-get-status'),
    getInfo: () => ipcRenderer.invoke('license-get-info'),
    startTrial: () => ipcRenderer.invoke('license-start-trial'),
    openActivationFlow: () => ipcRenderer.invoke('license-open-activation-flow'),
    openSaaSDashboard: () => ipcRenderer.invoke('license-open-saas-dashboard'),
    openSupportTicket: (subject?: string, category?: string) => ipcRenderer.invoke('license-open-support-ticket', subject, category),
    activate: (activationToken: string) => ipcRenderer.invoke('license-activate', activationToken),
    validateLicense: () => ipcRenderer.invoke('license-validate'),
    deactivate: () => ipcRenderer.invoke('license-deactivate'),
    getDeviceId: () => ipcRenderer.invoke('license-get-device-id'),
    
    // Synchronization methods
    syncWithRemote: () => ipcRenderer.invoke('license-sync-with-remote'),
    checkRemoteStatus: () => ipcRenderer.invoke('license-check-remote-status'),
    activateFromProtocol: (activationToken: string) => ipcRenderer.invoke('license-activate-from-protocol', activationToken),
    
    // New integrated activation method
    activateLicenseWithCredentials: (credentials: {
      email: string;
      password: string;
      licenseKey?: string;
      deviceId?: string;
    }) => ipcRenderer.invoke('license-activate-with-credentials', credentials),
    
    // API to get SaaS URL for direct API calls
    getSaasApiUrl: () => ipcRenderer.invoke('license-get-saas-api-url'),
    
    // Get user account information
    getUserAccount: () => ipcRenderer.invoke('license-get-user-account'),
    
    // Event listeners for license tampering and updates
    onTampering: (callback: (data: { eventType: string; previousStatus?: string; currentStatus?: string; timestamp: string }) => void) => {
      const handler = (_: any, data: { eventType: string; previousStatus?: string; currentStatus?: string; timestamp: string }) => callback(data)
      ipcRenderer.on('license-tampering-detected', handler)
      return () => ipcRenderer.removeListener('license-tampering-detected', handler)
    },
    
    onActivationRequested: (callback: (data: { activationToken: string }) => void) => {
      const handler = (_: any, data: { activationToken: string }) => callback(data)
      ipcRenderer.on('license-activation-requested', handler)
      return () => ipcRenderer.removeListener('license-activation-requested', handler)
    },
    
    onLicenseUpdated: (callback: (status: any) => void) => {
      const handler = (_: any, status: any) => callback(status)
      ipcRenderer.on('license-updated', handler)
      return () => ipcRenderer.removeListener('license-updated', handler)
    }
  },

  // Cloud backup operations (via SaaS)
  cloudBackup: {
    testConnection: () => ipcRenderer.invoke('cloud-backup-test-connection'),
    upload: (filePath: string, customName?: string) => ipcRenderer.invoke('cloud-backup-upload', filePath, customName),
    list: () => ipcRenderer.invoke('cloud-backup-list'),
    download: (backupId: string, destinationPath: string) => ipcRenderer.invoke('cloud-backup-download', backupId, destinationPath),
    downloadDirect: (downloadUrl: string, destinationPath: string) => ipcRenderer.invoke('cloud-backup-download-direct', downloadUrl, destinationPath),
    downloadTemp: (backupId: string) => ipcRenderer.invoke('cloud-backup-download-temp', backupId),
    delete: (backupId: string) => ipcRenderer.invoke('cloud-backup-delete', backupId),
    getStorageInfo: () => ipcRenderer.invoke('cloud-backup-storage-info'),
    isAvailable: () => ipcRenderer.invoke('cloud-backup-is-available')
  },


  // Utility methods for API calls
  fetch: (url: string, options?: RequestInit) => ipcRenderer.invoke('fetch', url, options),
  
  // Dialog operations
  dialog: {
    showSaveDialog: (options?: any) => ipcRenderer.invoke('dialog-show-save-dialog', options),
    showOpenDialog: (options?: any) => ipcRenderer.invoke('dialog-show-open-dialog', options),
    showMessageBox: (options?: any) => ipcRenderer.invoke('dialog-show-message-box', options)
  }
}

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// Type definitions for TypeScript
export type ElectronAPI = typeof electronAPI
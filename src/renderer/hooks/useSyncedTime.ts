import React from 'react'

interface TimeSyncStatus {
  isSynced: boolean
  isOnline: boolean
  lastSyncTime: Date | null
  offsetMinutes: number
  nextSyncIn: number
}

interface TimeDifference {
  hasDifference: boolean
  differenceMinutes: number
  systemTime: Date
  syncedTime: Date
}

export function useSyncedTime() {
  const [currentTime, setCurrentTime] = React.useState(new Date())
  const [syncStatus, setSyncStatus] = React.useState<TimeSyncStatus | null>(null)
  const [timeDifference, setTimeDifference] = React.useState<TimeDifference | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  // Update current time
  React.useEffect(() => {
    const updateTime = async () => {
      if (window.electronAPI?.time) {
        try {
          const timeString = await window.electronAPI.time.getCurrentTime()
          setCurrentTime(new Date(timeString))
        } catch (error) {
          console.error('Error getting synced time:', error)
          setCurrentTime(new Date()) // Fallback to system time
        }
      } else {
        setCurrentTime(new Date()) // Fallback to system time
      }
    }

    // Update immediately
    updateTime()

    // Update every second
    const interval = setInterval(updateTime, 1000)

    return () => clearInterval(interval)
  }, [])

  // Get sync status
  React.useEffect(() => {
    const loadSyncStatus = async () => {
      if (window.electronAPI?.time) {
        try {
          const [status, difference] = await Promise.all([
            window.electronAPI.time.getSyncStatus(),
            window.electronAPI.time.getTimeDifference()
          ])
          
          setSyncStatus(status)
          setTimeDifference(difference)
        } catch (error) {
          console.error('Error loading time sync status:', error)
        }
      }
      setIsLoading(false)
    }

    loadSyncStatus()

    // Check sync status every 30 seconds
    const interval = setInterval(loadSyncStatus, 30000)

    return () => clearInterval(interval)
  }, [])

  // Force sync function
  const forceSync = React.useCallback(async () => {
    if (window.electronAPI?.time) {
      try {
        setIsLoading(true)
        const result = await window.electronAPI.time.forceSync()
        
        if (result.success) {
          // Refresh status after sync
          const [status, difference] = await Promise.all([
            window.electronAPI.time.getSyncStatus(),
            window.electronAPI.time.getTimeDifference()
          ])
          
          setSyncStatus(status)
          setTimeDifference(difference)
          
          return true
        }
        return false
      } catch (error) {
        console.error('Error forcing time sync:', error)
        return false
      } finally {
        setIsLoading(false)
      }
    }
    return false
  }, [])

  return {
    currentTime,
    syncStatus,
    timeDifference,
    isLoading,
    forceSync
  }
}
import { app } from 'electron'
import { net } from 'electron'
import { ErrorLogger } from '../../shared/errorCodes'

interface TimeSource {
  name: string
  url: string
  parser: (response: string) => Date | null
}

export class TimeService {
  private syncedTime: Date | null = null
  private lastSyncTime: number = 0
  private syncOffset: number = 0 // Difference between server time and local time
  private isOnline = true
  private syncInterval: NodeJS.Timeout | null = null
  private readonly SYNC_INTERVAL = 10 * 60 * 1000 // 10 minutes
  private readonly RETRY_INTERVAL = 60 * 1000 // 1 minute for retries

  // Multiple time sources for redundancy
  private readonly timeSources: TimeSource[] = [
    {
      name: 'WorldTimeAPI',
      url: 'http://worldtimeapi.org/api/timezone/America/Sao_Paulo',
      parser: (response: string) => {
        try {
          const data = JSON.parse(response)
          return new Date(data.datetime)
        } catch {
          return null
        }
      }
    },
    // {
    //   name: 'TimeAPI',
    //   url: 'http://timeapi.io/api/Time/current/zone?timeZone=America/Sao_Paulo',
    //   parser: (response: string) => {
    //     try {
    //       const data = JSON.parse(response)
    //       return new Date(data.dateTime)
    //     } catch {
    //       return null
    //     }
    //   }
    // },
    // {
    //   name: 'ClockAPI',
    //   url: 'http://date.jsontest.com/',
    //   parser: (response: string) => {
    //     try {
    //       const data = JSON.parse(response)
    //       // Format: "12-25-2024 03:45:30 PM"
    //       const dateStr = data.date + ' ' + data.time
    //       return new Date(dateStr)
    //     } catch {
    //       return null
    //     }
    //   }
    // }
  ]

  constructor() {
    this.initialize()
  }

  private async initialize() {
    ErrorLogger.info('Time Service: Initializing...', null, 'TimeService.initialize')
    
    // Try to sync immediately
    await this.syncTime()
    
    // Set up periodic sync
    this.setupPeriodicSync()
    
    ErrorLogger.success('Time Service: Initialized', null, 'TimeService.initialize')
  }

  private setupPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }

    this.syncInterval = setInterval(async () => {
      await this.syncTime()
    }, this.SYNC_INTERVAL)
  }

  private async fetchTimeFromSource(source: TimeSource): Promise<Date | null> {
    return new Promise((resolve) => {
      try {
        ErrorLogger.info(`Time Service: Fetching time from ${source.name}...`, null, 'TimeService.fetchTimeFromSource')
        
        const request = net.request({
          method: 'GET',
          url: source.url,
          headers: {
            'User-Agent': `MMOSinal/${app.getVersion()}`,
            'Accept': 'application/json'
          }
        })

        let responseData = ''

        console.log(responseData)

        request.on('response', (response) => {
          if (response.statusCode !== 200) {
            ErrorLogger.warning(`Time Service: HTTP ${response.statusCode} from ${source.name}`, { statusCode: response.statusCode, source: source.name }, 'TimeService.fetchTimeFromSource')
            resolve(null)
            return
          }

          response.on('data', (chunk) => {
            responseData += chunk.toString()
          })

          response.on('end', () => {
            try {
              const serverTime = source.parser(responseData)
              
              if (serverTime && !isNaN(serverTime.getTime())) {
                ErrorLogger.success(`Time Service: Got time from ${source.name}`, { time: serverTime.toISOString(), source: source.name }, 'TimeService.fetchTimeFromSource')
                resolve(serverTime)
              } else {
                ErrorLogger.warning(`Time Service: Invalid time format from ${source.name}`, { source: source.name }, 'TimeService.fetchTimeFromSource')
                resolve(null)
              }
            } catch (error: any) {
              ErrorLogger.warning(`Time Service: Parse error from ${source.name}`, { error: error.message || error, source: source.name }, 'TimeService.fetchTimeFromSource')
              resolve(null)
            }
          })
        })

        request.on('error', (error) => {
          ErrorLogger.warning(`Time Service: Network error from ${source.name}`, { error: error.message || error, source: source.name }, 'TimeService.fetchTimeFromSource')
          resolve(null)
        })

        // Set timeout
        const timeout = setTimeout(() => {
          request.abort()
          ErrorLogger.warning(`Time Service: Timeout from ${source.name}`, { source: source.name }, 'TimeService.fetchTimeFromSource')
          resolve(null)
        }, 5000)

        request.on('close', () => {
          clearTimeout(timeout)
        })

        request.end()
      } catch (error: any) {
        ErrorLogger.warning(`Time Service: Failed to fetch from ${source.name}`, { error: error.message || error, source: source.name }, 'TimeService.fetchTimeFromSource')
        resolve(null)
      }
    })
  }

  private async syncTime(): Promise<boolean> {
    ErrorLogger.info('Time Service: Starting time synchronization...', null, 'TimeService.syncTime')
    
    for (const source of this.timeSources) {
      const serverTime = await this.fetchTimeFromSource(source)
      
      if (serverTime) {
        const localTime = new Date()
        this.syncOffset = serverTime.getTime() - localTime.getTime()
        this.syncedTime = serverTime
        this.lastSyncTime = Date.now()
        this.isOnline = true
        
        const offsetMinutes = Math.round(this.syncOffset / 1000 / 60)
        ErrorLogger.success(`Time Service: Synchronized with ${source.name}`, { 
          serverTime: serverTime.toLocaleString('pt-BR'),
          localTime: localTime.toLocaleString('pt-BR'),
          offsetMinutes,
          source: source.name
        }, 'TimeService.syncTime')
        
        // If offset is significant (more than 1 minute), log a warning
        if (Math.abs(offsetMinutes) > 1) {
          ErrorLogger.warning(`Time Service: Significant time difference detected`, { offsetMinutes }, 'TimeService.syncTime')
        }
        
        return true
      }
    }
    
    // All sources failed
    this.isOnline = false
    ErrorLogger.warning('Time Service: Failed to synchronize with any time source', null, 'TimeService.syncTime')
    
    // Retry sooner if sync failed
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }
    
    this.syncInterval = setInterval(async () => {
      const success = await this.syncTime()
      if (success) {
        // Return to normal sync interval if successful
        this.setupPeriodicSync()
      }
    }, this.RETRY_INTERVAL)
    
    return false
  }

  /**
   * Get current synchronized time
   * If sync is available, returns server-synchronized time
   * Otherwise returns local system time
   */
  public getCurrentTime(): Date {
    if (this.syncedTime && this.lastSyncTime) {
      // Calculate current synced time based on offset
      const now = new Date()
      const syncedNow = new Date(now.getTime() + this.syncOffset)
      return syncedNow
    }
    
    // Fallback to system time
    return new Date()
  }

  /**
   * Get time sync status information
   */
  public getSyncStatus(): {
    isSynced: boolean
    isOnline: boolean
    lastSyncTime: Date | null
    offsetMinutes: number
    nextSyncIn: number
  } {
    const nextSyncIn = this.lastSyncTime ? 
      Math.max(0, (this.lastSyncTime + this.SYNC_INTERVAL) - Date.now()) : 0

    return {
      isSynced: this.syncedTime !== null,
      isOnline: this.isOnline,
      lastSyncTime: this.lastSyncTime ? new Date(this.lastSyncTime) : null,
      offsetMinutes: Math.round(this.syncOffset / 1000 / 60),
      nextSyncIn: Math.round(nextSyncIn / 1000)
    }
  }

  /**
   * Force immediate time synchronization
   */
  public async forceSyncTime(): Promise<boolean> {
    ErrorLogger.info('Time Service: Force sync requested', null, 'TimeService.forceSyncTime')
    return await this.syncTime()
  }

  /**
   * Check if local system time differs significantly from synced time
   */
  public getTimeDifference(): {
    hasDifference: boolean
    differenceMinutes: number
    systemTime: Date
    syncedTime: Date
  } {
    const systemTime = new Date()
    const syncedTime = this.getCurrentTime()
    const differenceMs = Math.abs(syncedTime.getTime() - systemTime.getTime())
    const differenceMinutes = Math.round(differenceMs / 1000 / 60)

    return {
      hasDifference: differenceMinutes > 1,
      differenceMinutes,
      systemTime,
      syncedTime
    }
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
    ErrorLogger.info('Time Service: Cleaned up', null, 'TimeService.cleanup')
  }
}

// Export singleton instance
export const timeService = new TimeService()
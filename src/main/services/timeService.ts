// CÓDIGO ATUALIZADO para src/main/services/timeService.ts

import { app, net } from 'electron'
import { ErrorLogger } from '../../shared/errorCodes'
import { loggingService } from './loggingService'
// --- ALTERADO ---
// Importamos a nova biblioteca e removemos a antiga 'sntp'.
import { NtpTimeSync } from 'ntp-time-sync'

// Callback para notificar mudanças significativas na sincronização
type TimeChangeCallback = (offsetMinutes: number, previousOffset: number) => void

interface HttpTimeSource {
  name: string
  url: string
  parser: (response: string) => Date | null
}

export class TimeService {
  private syncedTime: Date | null = null
  private lastSyncTime: number = 0
  private syncOffset: number = 0
  private previousSyncOffset: number = 0
  private isOnline = true
  private syncInterval: NodeJS.Timeout | null = null
  private readonly SYNC_INTERVAL = 10 * 60 * 1000 // 10 minutos
  private readonly RETRY_INTERVAL = 60 * 1000 // 1 minuto para tentativas
  private timeChangeCallbacks: TimeChangeCallback[] = []

  // --- NOVO ---
  // Instância singleton da nova biblioteca, como recomendado na documentação.
  private timeSyncInstance: NtpTimeSync;

  private readonly httpTimeSources: HttpTimeSource[] = [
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
    }
  ]

  constructor() {
    // --- NOVO ---
    // Inicializamos a instância singleton aqui.
    this.timeSyncInstance = NtpTimeSync.getInstance()
    this.initialize()
  }

  private async initialize() {
    ErrorLogger.info('Time Service: Initializing...', null, 'TimeService.initialize')
    await loggingService.info('Initializing Time Service', 'TIME_SERVICE')
    await this.syncTime()
    this.setupPeriodicSync()
    ErrorLogger.success('Time Service: Initialized', null, 'TimeService.initialize')
    await loggingService.info('Time Service initialized successfully', 'TIME_SERVICE')
  }

  private setupPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }
    this.syncInterval = setInterval(() => this.syncTime(), this.SYNC_INTERVAL)
  }

  // --- ALTERADO ---
  // A função para buscar o tempo via NTP agora usa a nova biblioteca.
  // O código ficou muito mais simples!
  private async fetchTimeFromNTP(): Promise<Date | null> {
    try {
      ErrorLogger.info('Time Service: Fetching time from NTP (using ntp-time-sync)...', null, 'TimeService.fetchTimeFromNTP')
      
      const result = await this.timeSyncInstance.getTime()
      
      // A biblioteca já retorna um objeto Date na propriedade 'now'.
      const serverTime = result.now
      
      ErrorLogger.success('Time Service: Got time successfully from NTP', { time: serverTime.toISOString() }, 'TimeService.fetchTimeFromNTP')
      return serverTime
    } catch (error: any) {
      ErrorLogger.warning('Time Service: NTP request failed', { error: error.message || error }, 'TimeService.fetchTimeFromNTP')
      return null
    }
  }

  private async fetchTimeFromHttp(source: HttpTimeSource): Promise<Date | null> {
    return new Promise((resolve) => {
      try {
        ErrorLogger.info(`Time Service: Fetching time from ${source.name}...`, null, 'TimeService.fetchTimeFromHttp')
        
        const request = net.request({
          method: 'GET',
          url: source.url,
          headers: { 'User-Agent': `MMOSinal/${app.getVersion()}`, 'Accept': 'application/json' }
        })

        let responseData = ''
        
        request.on('response', (response) => {
          if (response.statusCode !== 200) {
            resolve(null)
            return
          }
          response.on('data', (chunk) => { responseData += chunk.toString() })
          response.on('end', () => {
            const serverTime = source.parser(responseData)
            resolve(serverTime && !isNaN(serverTime.getTime()) ? serverTime : null)
          })
        })
        request.on('error', () => resolve(null))
        const timeout = setTimeout(() => { request.abort(); resolve(null); }, 5000)
        request.on('close', () => clearTimeout(timeout))
        request.end()
      } catch {
        resolve(null)
      }
    })
  }
  
  private async syncTime(): Promise<boolean> {
    ErrorLogger.info('Time Service: Starting time synchronization (NTP primary)...', null, 'TimeService.syncTime')
    await loggingService.info('Starting time synchronization', 'TIME_SERVICE')
    
    let serverTime = await this.fetchTimeFromNTP()
    let sourceName = 'NTP (ntp-time-sync)'
    
    if (!serverTime) {
      ErrorLogger.warning('Time Service: NTP failed, falling back to HTTP API...', null, 'TimeService.syncTime')
      const httpSource = this.httpTimeSources[0]
      serverTime = await this.fetchTimeFromHttp(httpSource)
      sourceName = httpSource.name
    }
    
    if (serverTime) {
      const localTime = new Date()
      const newSyncOffset = serverTime.getTime() - localTime.getTime()
      const offsetMinutes = Math.round(newSyncOffset / 1000 / 60)
      const previousOffsetMinutes = Math.round(this.previousSyncOffset / 1000 / 60)
      
      // Verifica se houve mudança significativa no offset (diferença > 1 minuto)
      const offsetChange = Math.abs(offsetMinutes - previousOffsetMinutes)
      
      this.previousSyncOffset = this.syncOffset
      this.syncOffset = newSyncOffset
      this.syncedTime = serverTime
      this.lastSyncTime = Date.now()
      this.isOnline = true
      
      ErrorLogger.success(`Time Service: Synchronized with ${sourceName}`, { 
        offsetMinutes,
        previousOffsetMinutes,
        source: sourceName,
        offsetChange
      }, 'TimeService.syncTime')
      
      await loggingService.info(`Time synchronized with ${sourceName}`, 'TIME_SERVICE', { offsetMinutes, sourceName })
      
      if (Math.abs(offsetMinutes) > 1) {
        ErrorLogger.warning(`Time Service: Significant time difference detected`, { offsetMinutes }, 'TimeService.syncTime')
      }
      
      // Notifica callbacks se houve mudança significativa
      if (offsetChange >= 1 && this.timeChangeCallbacks.length > 0) {
        ErrorLogger.info('Time Service: Notifying time change callbacks', { offsetChange }, 'TimeService.syncTime')
        this.timeChangeCallbacks.forEach(callback => {
          try {
            callback(offsetMinutes, previousOffsetMinutes)
          } catch (error) {
            ErrorLogger.warning('Time Service: Error calling time change callback', { error }, 'TimeService.syncTime')
          }
        })
      }
      
      return true
    }
    
    this.isOnline = false
    ErrorLogger.warning('Time Service: Failed to synchronize with any online time source', null, 'TimeService.syncTime')
    
    if (this.syncInterval) clearInterval(this.syncInterval)
    this.syncInterval = setInterval(async () => {
      if (await this.syncTime()) {
        this.setupPeriodicSync()
      }
    }, this.RETRY_INTERVAL)
    
    return false
  }

  public getCurrentTime(): Date {
    if (this.syncedTime && this.lastSyncTime) {
      const now = new Date()
      return new Date(now.getTime() + this.syncOffset)
    }
    return new Date()
  }

  public getSyncStatus(): {
    isSynced: boolean
    isOnline: boolean
    lastSyncTime: Date | null
    offsetMinutes: number
    nextSyncIn: number
  } {
    const nextSyncIn = this.lastSyncTime ? Math.max(0, (this.lastSyncTime + this.SYNC_INTERVAL) - Date.now()) : 0
    return {
      isSynced: this.syncedTime !== null,
      isOnline: this.isOnline,
      lastSyncTime: this.lastSyncTime ? new Date(this.lastSyncTime) : null,
      offsetMinutes: Math.round(this.syncOffset / 1000 / 60),
      nextSyncIn: Math.round(nextSyncIn / 1000)
    }
  }

  public async forceSyncTime(): Promise<boolean> {
    ErrorLogger.info('Time Service: Force sync requested', null, 'TimeService.forceSyncTime')
    return await this.syncTime()
  }

   public getTimeDifference(): {
    hasDifference: boolean
    differenceMinutes: number
    systemTime: Date
    syncedTime: Date
  } {
    const systemTime = new Date()
    const syncedTime = this.getCurrentTime()
    const differenceMs = systemTime.getTime() - syncedTime.getTime()
    const differenceMinutes = Math.round(differenceMs / 1000 / 60)

    return {
      // --- CORREÇÃO AQUI ---
      // Alterado de "> 1" para ">= 1" para incluir diferenças de 1 minuto.
      hasDifference: Math.abs(differenceMinutes) >= 1,
      differenceMinutes: -differenceMinutes,
      systemTime,
      syncedTime
    }
  }

  public onTimeChange(callback: TimeChangeCallback): void {
    this.timeChangeCallbacks.push(callback)
    ErrorLogger.info('Time Service: Added time change callback', null, 'TimeService.onTimeChange')
  }

  public removeTimeChangeCallback(callback: TimeChangeCallback): void {
    const index = this.timeChangeCallbacks.indexOf(callback)
    if (index !== -1) {
      this.timeChangeCallbacks.splice(index, 1)
      ErrorLogger.info('Time Service: Removed time change callback', null, 'TimeService.removeTimeChangeCallback')
    }
  }

  public cleanup(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
    this.timeChangeCallbacks = []
    ErrorLogger.info('Time Service: Cleaned up', null, 'TimeService.cleanup')
  }
}

export const timeService = new TimeService()
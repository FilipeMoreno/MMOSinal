import { app, shell, BrowserWindow } from 'electron'
import { join, dirname } from 'path'
import { promises as fs, watch } from 'fs'
import * as crypto from 'crypto'
import * as os from 'os'
import { timeService } from './timeService'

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
  userAccount?: {
    id: string
    email: string
    name: string
    subscriptionStatus?: string
    subscriptionPlan?: string
  }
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

export interface R2BackupConfig {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  endpoint: string
}

class LicenseService {
  private licenseInfo: LicenseInfo | null = null
  private deviceId: string
  private apiBaseUrl: string = process.env.LICENSE_API_URL || 'http://localhost:3001/api'
  private saasApiUrl: string = process.env.SAAS_API_URL || 'http://localhost:3001/api'
  private validationInterval: NodeJS.Timeout | null = null
  private readonly TRIAL_DAYS = 30 // Extended trial period for SaaS
  private readonly OFFLINE_GRACE_DAYS = 7

  private readonly LICENSE_SECRET: string = 'K5s7dF9J2hG1P4rW0aX8zY3bC6vN9mQ';
  private readonly ENCRYPTION_ALGORITHM = 'aes-256-gcm';
  private licensePath: string
  private fileWatcher: import('fs').FSWatcher | null = null
  private isWritingLicenseFile: boolean = false

  constructor() {
    this.deviceId = this.generateDeviceId()
    
    // Define o caminho do ficheiro de licença
    const userDataPath = app.getPath('userData')
    this.licensePath = join(userDataPath, 'license.json')
    
    this.loadLicenseInfo()
  }

  async initialize(): Promise<void> {
    try {
      await this.loadLicenseInfo()
      
      // Start validation interval (every 4 hours)
      this.startValidationInterval()
      
      // Start file monitoring for tampering detection
      this.watchLicenseFile()
      
      // Initial validation if we have a license
      if (this.licenseInfo) {
        await this.validateLicense()
      }
    } catch (error) {
      console.error('Error initializing license service:', error)
    }
  }

  private generateDeviceId(): string {
    const machineInfo = {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      cpus: os.cpus()[0]?.model || 'unknown',
      userInfo: os.userInfo().username
    }

    return crypto.createHash('sha256')
      .update(JSON.stringify(machineInfo))
      .digest('hex')
      .substring(0, 16)
  }

  private generateEncryptionKey(): Buffer {
    // Derive encryption key from machine-specific information + secret
    const machineInfo = {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      cpus: os.cpus()[0]?.model || 'unknown',
      userInfo: os.userInfo().username,
      secret: this.LICENSE_SECRET
    }

    return crypto.scryptSync(JSON.stringify(machineInfo), this.deviceId, 32)
  }

  private encryptLicenseData(data: string): string {
    try {
      const key = this.generateEncryptionKey()
      const iv = crypto.randomBytes(12) // 12 bytes for GCM
      const cipher = crypto.createCipheriv(this.ENCRYPTION_ALGORITHM, key, iv)
      cipher.setAAD(Buffer.from(this.deviceId))

      let encrypted = cipher.update(data, 'utf8', 'hex')
      encrypted += cipher.final('hex')
      
      const authTag = cipher.getAuthTag()
      
      // Combine iv, authTag, and encrypted data
      return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted
    } catch (error) {
      console.error('Error encrypting license data:', error)
      throw new Error('Failed to encrypt license data')
    }
  }

  private decryptLicenseData(encryptedData: string): string {
    try {
      const parts = encryptedData.split(':')
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted data format')
      }

      const iv = Buffer.from(parts[0], 'hex')
      const authTag = Buffer.from(parts[1], 'hex')
      const encrypted = parts[2]

      const key = this.generateEncryptionKey()
      const decipher = crypto.createDecipheriv(this.ENCRYPTION_ALGORITHM, key, iv)
      decipher.setAAD(Buffer.from(this.deviceId))
      decipher.setAuthTag(authTag)

      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      
      return decrypted
    } catch (error) {
      console.error('Error decrypting license data:', error)
      throw new Error('Failed to decrypt license data - possibly corrupted or tampered')
    }
  }

  private async loadLicenseInfo(): Promise<void> {
    try {
      const encryptedData = await fs.readFile(this.licensePath, 'utf8')
      const decryptedData = this.decryptLicenseData(encryptedData)
      this.licenseInfo = JSON.parse(decryptedData)
      
      // Validate integrity
      if (!this.validateLicenseIntegrity(this.licenseInfo!)) {
        console.warn('License integrity check failed, resetting license')
        this.licenseInfo = null
        await this.clearLicenseFile()
      }
    } catch (error) {
      // No license file exists or decryption failed
      this.licenseInfo = null
    }
  }

  private async saveLicenseInfo(): Promise<void> {
    if (!this.licenseInfo) return

    try {
      // Set flag to prevent file watcher from triggering on our own write
      this.isWritingLicenseFile = true
      
      // Add integrity hash
      const licenseWithHash = {
        ...this.licenseInfo,
        _hash: this.generateLicenseHash(this.licenseInfo)
      }
      
      const encryptedData = this.encryptLicenseData(JSON.stringify(licenseWithHash))
      await fs.writeFile(this.licensePath, encryptedData, 'utf8')
      
      // Small delay to ensure file system operations complete
      await new Promise(resolve => setTimeout(resolve, 100))
      
    } catch (error) {
      console.error('Error saving license info:', error)
      throw error
    } finally {
      // Reset flag after operation completes
      this.isWritingLicenseFile = false
    }
  }

  private generateLicenseHash(license: LicenseInfo): string {
    const dataToHash = {
      id: license.id,
      userId: license.userId,
      deviceId: license.deviceId,
      licenseKey: license.licenseKey,
      expiresAt: license.expiresAt
    }
    
    return crypto.createHash('sha256')
      .update(JSON.stringify(dataToHash) + this.deviceId + this.LICENSE_SECRET)
      .digest('hex')
  }

  private validateLicenseIntegrity(license: any): boolean {
    if (!license._hash) return false
    
    const expectedHash = this.generateLicenseHash(license)
    return license._hash === expectedHash
  }

  private async clearLicenseFile(): Promise<void> {
    try {
      await fs.unlink(this.licensePath)
    } catch (error) {
      // File doesn't exist, that's fine
    }
  }

  private watchLicenseFile(): void {
    try {
      this.fileWatcher = watch(this.licensePath, async (eventType, filename) => {
        if (filename) {
          // Skip file watcher if we're currently writing the license file ourselves
          if (this.isWritingLicenseFile) {
            console.log(`[License Security] Ignoring self-triggered file change (${eventType})`)
            return
          }
          
          console.warn(`[License Tampering] O ficheiro de licença (${filename}) foi modificado (evento: ${eventType}).`)
          
          // Log tampering attempt for security audit
          try {
            // Force immediate reload and revalidation of license
            // If decryption/validation fails, license will be invalidated
            const previousStatus = this.licenseInfo?.status
            await this.loadLicenseInfo()
            const newStatus = this.licenseInfo?.status
            
            if (previousStatus !== newStatus) {
              console.warn(`[License Tampering] Status da licença alterou de ${previousStatus} para ${newStatus}`)
            }
            
            await this.validateLicense()
            
            // Log the tampering attempt in security log
            try {
              const { database } = await import('../database/database')
              database.logSecurityEvent({
                id: crypto.randomUUID(),
                eventType: 'license_tampering',
                deviceId: this.deviceId,
                details: `License file modified - Event: ${eventType}`,
                previousStatus,
                currentStatus: newStatus,
                severity: 'high'
              })
            } catch (dbError) {
              console.error('[License Tampering] Erro ao registar no security log:', dbError)
            }
            
            // Console log for immediate visibility
            console.warn(`[LICENSE AUDIT] Tampering detected: ${eventType} | Previous: ${previousStatus} | Current: ${newStatus} | Time: ${new Date().toISOString()} | Device: ${this.deviceId}`)
            
            // Emit tampering event to renderer process
            const mainWindow = BrowserWindow.getAllWindows()[0]
            if (mainWindow) {
              mainWindow.webContents.send('license-tampering-detected', {
                eventType,
                previousStatus,
                currentStatus: newStatus,
                timestamp: new Date().toISOString()
              })
            }
          } catch (error) {
            console.error('[License Tampering] Erro ao processar modificação do ficheiro:', error)
            // If we can't process the change, invalidate the license for security
            this.licenseInfo = null
          }
        }
      })
      console.log(`[License Security] A vigiar ativamente o ficheiro: ${this.licensePath}`)
    } catch (error) {
      // May error if file doesn't exist yet, which is normal on first run
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error('[License Security] Não foi possível iniciar a vigilância do ficheiro de licença:', error)
      }
    }
  }

  async startTrial(): Promise<{ success: boolean; error?: string; trialEndsAt?: string; userAccount?: any }> {
    try {
      // Check if trial already started locally
      if (this.licenseInfo?.trialStartedAt) {
        return {
          success: false,
          error: 'Trial já foi iniciado neste dispositivo'
        }
      }

      // Check with SaaS API if deviceId already had a trial
      try {
        const fetch = require('node-fetch')
        const saasResponse = await fetch(`${this.saasApiUrl}/trial/check`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            deviceId: this.deviceId,
            deviceInfo: {
              platform: os.platform(),
              arch: os.arch(),
              hostname: os.hostname(),
              deviceName: os.hostname()
            }
          })
        })

        if (saasResponse.ok) {
          const saasData = await saasResponse.json()
          if (saasData.hasTrialHistory) {
            return {
              success: false,
              error: 'Este dispositivo já utilizou o período de avaliação'
            }
          }
          
          // SaaS returned user account info for trial
          const userAccount = saasData.userAccount
          console.log('SaaS trial approved, user account:', userAccount?.email)
        } else if (saasResponse.status === 404) {
          // Device not found in SaaS, create trial user
          console.log('Device not found in SaaS, creating trial user')
        } else {
          // SaaS error, but allow trial for user experience (will validate later)
          console.warn('SaaS check failed, allowing trial with warning')
        }
      } catch (error) {
        // Network error, allow trial offline but mark for later validation
        console.warn('Failed to check trial history with SaaS, proceeding offline:', error)
      }

      // Use trusted time for trial
      const now = timeService.getCurrentTime()
      const trialEndsAt = new Date(now.getTime() + (this.TRIAL_DAYS * 24 * 60 * 60 * 1000))
      
      this.licenseInfo = {
        id: crypto.randomUUID(),
        userId: 'trial-' + this.deviceId,
        deviceId: this.deviceId,
        licenseKey: 'TRIAL',
        status: 'trial',
        expiresAt: trialEndsAt.toISOString(),
        activatedAt: now.toISOString(),
        trialStartedAt: now.toISOString(),
        trialEndsAt: trialEndsAt.toISOString(),
        features: ['basic'],
        lastValidation: now.toISOString(),
        offlineValidUntil: new Date(now.getTime() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
      }

      await this.saveLicenseInfo()
      
      // Register trial with server (critical for preventing multiple trials)
      try {
        await this.registerTrialWithServer()
      } catch (error) {
        console.warn('Failed to register trial with server - trial may be revoked later:', error)
        // Continue with trial but warn user about potential issues
      }

      return {
        success: true,
        trialEndsAt: trialEndsAt.toISOString()
      }
    } catch (error) {
      console.error('Error starting trial:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  private async registerTrialWithServer(): Promise<void> {
    // Register with both legacy API and SaaS panel
    const registrationPromises = []
    
    // Legacy API registration
    const fetch = require('node-fetch')
    registrationPromises.push(
      fetch(`${this.apiBaseUrl}/trial/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          deviceInfo: {
            platform: os.platform(),
            arch: os.arch(),
            hostname: os.hostname()
          }
        })
      })
    )
    
    // SaaS panel registration
    registrationPromises.push(
      fetch(`${this.saasApiUrl}/trial/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          deviceInfo: {
            platform: os.platform(),
            arch: os.arch(),
            hostname: os.hostname(),
            deviceName: os.hostname(),
            appVersion: app.getVersion()
          },
          trialStartedAt: new Date().toISOString(),
          trialEndsAt: this.licenseInfo?.trialEndsAt
        })
      })
    )
    
    // Wait for at least one to succeed
    const results = await Promise.allSettled(registrationPromises)
    const hasSuccess = results.some(result => 
      result.status === 'fulfilled' && result.value.ok
    )
    
    if (!hasSuccess) {
      console.warn('All trial registrations failed, but continuing with local trial')
    }
  }

  async openActivationFlow(): Promise<void> {
    try {
      // Open SaaS panel activation page with protocol callback
      const saasUrl = this.saasApiUrl.replace('/api', '')
      const protocolCallback = encodeURIComponent('mmosinal://activate-license')
      const activationUrl = `${saasUrl}/auth/login?redirect=/dashboard/licenses/activate?deviceId=${this.deviceId}&callback=${protocolCallback}`
      await shell.openExternal(activationUrl)
    } catch (error) {
      console.error('Error opening activation flow:', error)
      throw error
    }
  }

  async activateLicenseWithCredentials(credentials: {
    email: string;
    password: string;
    licenseKey?: string;
    deviceId?: string;
  }): Promise<{ success: boolean; error?: string; r2Config?: R2BackupConfig; userAccount?: any }> {
    try {
      const deviceId = credentials.deviceId || this.deviceId

      // If there's an existing trial license, deactivate it first
      if (this.licenseInfo?.status === 'trial') {
        console.log('Deactivating existing trial license before activation')
        await this.deactivateLicense()
      }

      // Login and activate in one step
      const fetch = require('node-fetch')
      const response = await fetch(`${this.saasApiUrl}/licenses/activate-with-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
          licenseKey: credentials.licenseKey,
          deviceId,
          deviceInfo: {
            platform: os.platform(),
            arch: os.arch(),
            hostname: os.hostname(),
            deviceName: os.hostname(),
            appVersion: app.getVersion()
          }
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData?.message || errorData?.error || `Activation failed: ${response.status} ${response.statusText}`
        
        // Log 400 Bad Request specifically
        try {
          const { database } = await import('../database/database')
          database.addExecutionLog({
            song_played: 'License Activation Failed',
            type: 'license_activation',
            details: `HTTP ${response.status} error for user: ${credentials.email} | Error: ${errorMessage} | Device: ${deviceId}`
          })
        } catch (logError) {
          console.warn('Failed to log activation HTTP error:', logError)
        }
        
        return {
          success: false,
          error: errorMessage
        }
      }

      const data = await response.json()
      
      if (!data || !data.license) {
        return {
          success: false,
          error: 'Invalid response format from server'
        }
      }
      
      this.licenseInfo = {
        id: data.license.id,
        userId: data.license.userId,
        deviceId: this.deviceId,
        licenseKey: data.license.key || data.license.licenseKey,
        status: 'active',
        expiresAt: data.license.expiresAt,
        activatedAt: new Date().toISOString(),
        features: data.license.features || ['basic', 'cloud_backup'],
        lastValidation: new Date().toISOString(),
        offlineValidUntil: new Date(Date.now() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString(),
        userAccount: data.userAccount ? {
          id: data.userAccount.id,
          email: data.userAccount.email,
          name: data.userAccount.name,
          subscriptionStatus: data.userAccount.subscriptionStatus,
          subscriptionPlan: data.userAccount.subscriptionPlan
        } : undefined
      }

      await this.saveLicenseInfo()

      // Log successful license activation
      try {
        const { database } = await import('../database/database')
        database.addExecutionLog({
          song_played: 'License Activation',
          type: 'license_activation',
          details: `Successfully activated license with credentials for user: ${credentials.email} | License Key: ${credentials.licenseKey?.substring(0, 8)}*** | Device: ${deviceId}`
        })
      } catch (logError) {
        console.warn('Failed to log license activation:', logError)
      }

      // Refresh cloud backup availability
      try {
        const { cloudBackupService } = await import('./cloudBackupService')
        await cloudBackupService.refreshAvailability()
      } catch (refreshError) {
        console.warn('Failed to refresh cloud backup availability:', refreshError)
      }

      // Notify renderer about license status change
      try {
        const mainWindow = BrowserWindow.getAllWindows()[0]
        if (mainWindow) {
          mainWindow.webContents.send('license-status-changed', {
            status: 'active',
            licenseInfo: this.licenseInfo,
            timestamp: new Date().toISOString()
          })
        }
      } catch (notifyError) {
        console.warn('Failed to notify renderer about license activation:', notifyError)
      }

      return {
        success: true,
        r2Config: data.r2Config,
        userAccount: data.userAccount
      }
    } catch (error) {
      console.error('Error activating license with credentials:', error)
      
      // Log failed license activation attempt
      try {
        const { database } = await import('../database/database')
        database.addExecutionLog({
          song_played: 'License Activation Failed',
          type: 'license_activation',
          details: `Failed to activate license for user: ${credentials.email} | Error: ${error instanceof Error ? error.message : 'Unknown error'} | Device: ${credentials.deviceId || this.deviceId}`
        })
      } catch (logError) {
        console.warn('Failed to log license activation failure:', logError)
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error'
      }
    }
  }

  async activateLicense(activationToken: string): Promise<{ success: boolean; error?: string; r2Config?: R2BackupConfig; userAccount?: any }> {
    try {
      // If there's an existing trial license, deactivate it first
      if (this.licenseInfo?.status === 'trial') {
        console.log('Deactivating existing trial license before activation')
        await this.deactivateLicense()
      }

      // Try SaaS API first
      const fetch = require('node-fetch')
      const saasResponse = await fetch(`${this.saasApiUrl}/licenses/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          activationToken,
          deviceInfo: {
            platform: os.platform(),
            arch: os.arch(),
            hostname: os.hostname(),
            deviceName: os.hostname(),
            appVersion: app.getVersion()
          }
        })
      })

      let data
      let userAccount
      
      if (saasResponse.ok) {
        data = await saasResponse.json()
        userAccount = data.userAccount
        console.log('License activated via SaaS panel for user:', userAccount?.email)
      } else {
        // Fallback to legacy API
        const legacyResponse = await fetch(`${this.apiBaseUrl}/licenses/activate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            deviceId: this.deviceId,
            activationToken
          })
        })

        if (!legacyResponse.ok) {
          const errorData = await legacyResponse.json().catch(() => ({}))
          const errorMessage = errorData?.message || errorData?.error || `Activation failed: ${legacyResponse.status} ${legacyResponse.statusText}`
          
          // Log legacy API HTTP error
          try {
            const { database } = await import('../database/database')
            database.addExecutionLog({
              song_played: 'License Activation Failed',
              type: 'license_activation',
              details: `Legacy API HTTP ${legacyResponse.status} error | Error: ${errorMessage} | Device: ${this.deviceId} | Token: ${activationToken.substring(0, 8)}***`
            })
          } catch (logError) {
            console.warn('Failed to log legacy activation HTTP error:', logError)
          }
          
          return {
            success: false,
            error: errorMessage
          }
        }
        
        data = await legacyResponse.json()
        console.log('License activated via legacy API')
      }
      
      if (!data || !data.license) {
        return {
          success: false,
          error: 'Invalid response format from server'
        }
      }
      
      this.licenseInfo = {
        id: data.license.id,
        userId: data.license.userId,
        deviceId: this.deviceId,
        licenseKey: data.license.key || data.license.licenseKey,
        status: 'active',
        expiresAt: data.license.expiresAt,
        activatedAt: new Date().toISOString(),
        features: data.license.features || ['basic', 'cloud_backup'],
        lastValidation: new Date().toISOString(),
        offlineValidUntil: new Date(Date.now() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString(),
        userAccount: userAccount ? {
          id: userAccount.id,
          email: userAccount.email,
          name: userAccount.name,
          subscriptionStatus: userAccount.subscriptionStatus,
          subscriptionPlan: userAccount.subscriptionPlan
        } : undefined
      }

      await this.saveLicenseInfo()

      // Log successful license activation
      try {
        const { database } = await import('../database/database')
        database.addExecutionLog({
          song_played: 'License Activation',
          type: 'license_activation',
          details: `Successfully activated license with token for user: ${userAccount?.email || 'Unknown'} | Device: ${this.deviceId} | Token: ${activationToken.substring(0, 8)}***`
        })
      } catch (logError) {
        console.warn('Failed to log license activation:', logError)
      }

      // Refresh cloud backup availability
      try {
        const { cloudBackupService } = await import('./cloudBackupService')
        await cloudBackupService.refreshAvailability()
      } catch (refreshError) {
        console.warn('Failed to refresh cloud backup availability:', refreshError)
      }

      // Notify renderer about license status change
      try {
        const mainWindow = BrowserWindow.getAllWindows()[0]
        if (mainWindow) {
          mainWindow.webContents.send('license-status-changed', {
            status: 'active',
            licenseInfo: this.licenseInfo,
            timestamp: new Date().toISOString()
          })
        }
      } catch (notifyError) {
        console.warn('Failed to notify renderer about license activation:', notifyError)
      }

      return {
        success: true,
        r2Config: data.r2Config, // R2 credentials for automatic backup
        userAccount
      }
    } catch (error) {
      console.error('Error activating license:', error)
      
      // Log failed license activation attempt
      try {
        const { database } = await import('../database/database')
        database.addExecutionLog({
          song_played: 'License Activation Failed',
          type: 'license_activation',
          details: `Failed to activate license with token | Error: ${error instanceof Error ? error.message : 'Unknown error'} | Device: ${this.deviceId} | Token: ${activationToken.substring(0, 8)}***`
        })
      } catch (logError) {
        console.warn('Failed to log license activation failure:', logError)
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error'
      }
    }
  }

  async validateLicense(): Promise<boolean> {
    if (!this.licenseInfo) return false

    try {
      // Get trusted time (NTP if available, system time as fallback)
      const trustedTime = timeService.getCurrentTime()
      const systemTime = new Date()
      
      // Check for time manipulation (allow 5 minute difference)
      const timeDifference = Math.abs(trustedTime.getTime() - systemTime.getTime())
      if (timeDifference > 5 * 60 * 1000) {
        console.warn('Possible time manipulation detected:', {
          trustedTime: trustedTime.toISOString(),
          systemTime: systemTime.toISOString(),
          differenceMinutes: Math.round(timeDifference / 60000)
        })
        
        // Force offline validation due to time manipulation
        return false
      }

      // Use trusted time for all validations
      const now = trustedTime
      const expiresAt = new Date(this.licenseInfo.expiresAt)
      
      if (now > expiresAt) {
        this.licenseInfo.status = 'expired'
        await this.saveLicenseInfo()
        return false
      }

      // Try online validation first - essential for suspended license detection
      const onlineResult = await this.performOnlineValidation(now, false)
      if (onlineResult !== null) {
        // Online validation succeeded, use its result
        if (!onlineResult) {
          console.log('License validation failed via server (suspended/deactivated)')
          return false
        }
        return true
      }

      // Fallback to offline validation only if online fails (network issues)
      console.log('Online validation failed, using offline validation')
      
      // Check if license info still exists for offline validation
      if (!this.licenseInfo) {
        console.log('No license info available for offline validation')
        return false
      }
      
      const offlineValidUntil = new Date(this.licenseInfo.offlineValidUntil)
      if (now > offlineValidUntil) {
        this.licenseInfo.status = 'inactive'
        await this.saveLicenseInfo()
        console.log('Offline validation expired - license requires online validation')
        return false
      }

      // Only allow offline validation for active licenses, not suspended ones
      const isValidOffline = this.licenseInfo.status === 'active' || this.licenseInfo.status === 'trial'
      if (!isValidOffline) {
        console.log('License status not valid for offline mode:', this.licenseInfo.status)
        return false
      }

      return isValidOffline
    } catch (error) {
      console.error('Error validating license:', error)
      return false
    }
  }
  
  private async performOnlineValidation(trustedTime: Date, required: boolean = false): Promise<boolean | null> {
    try {
      // Check if we have license info
      if (!this.licenseInfo) {
        console.warn('No license info available for online validation')
        return null
      }
      
      // Try SaaS API validation first
      const fetch = require('node-fetch')
      const saasResponse = await fetch(`${this.saasApiUrl}/licenses/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          licenseKey: this.licenseInfo.licenseKey,
          lastHeartbeat: trustedTime.toISOString()
        })
      })

      if (saasResponse.ok) {
        const data = await saasResponse.json()
        if (!this.licenseInfo) {
          console.warn('License info became null during validation')
          return null
        }
        
        const previousStatus = this.licenseInfo.status
        this.licenseInfo.status = data.status
        this.licenseInfo.lastValidation = trustedTime.toISOString()
        
        // Update offline grace period only for active licenses
        if (data.status === 'active' && this.licenseInfo) {
          this.licenseInfo.offlineValidUntil = new Date(trustedTime.getTime() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
        }
        
        await this.saveLicenseInfo()
        
        // Log status changes
        if (previousStatus !== data.status) {
          console.log(`License status changed: ${previousStatus} -> ${data.status}`)
          
          // Log status change to database
          try {
            const { database } = await import('../database/database')
            database.addExecutionLog({
              song_played: 'License Status Change',
              type: 'license_activation',
              details: `License status changed from ${previousStatus} to ${data.status} via server validation | Device: ${this.deviceId} | Validation time: ${trustedTime.toISOString()}`
            })
          } catch (logError) {
            console.warn('Failed to log license status change:', logError)
          }
          
          // Refresh cloud backup availability
          try {
            const { cloudBackupService } = await import('./cloudBackupService')
            await cloudBackupService.refreshAvailability()
          } catch (refreshError) {
            console.warn('Failed to refresh cloud backup availability:', refreshError)
          }

          // Notify renderer about license status change
          try {
            const mainWindow = BrowserWindow.getAllWindows()[0]
            if (mainWindow) {
              mainWindow.webContents.send('license-status-changed', {
                status: data.status,
                licenseInfo: this.licenseInfo,
                timestamp: new Date().toISOString()
              })
            }
          } catch (notifyError) {
            console.warn('Failed to notify renderer about license status change:', notifyError)
          }
        }
        
        console.log('License validated via SaaS panel:', data.status)
        return data.status === 'active' || data.status === 'trial'
      }
      
      // Fallback to legacy API
      if (!this.licenseInfo) {
        console.warn('License info became null before legacy API call')
        return null
      }
      
      const legacyResponse = await fetch(`${this.apiBaseUrl}/licenses/validate/${this.deviceId}`, {
        headers: {
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`
        }
      })

      if (legacyResponse.ok) {
        const data = await legacyResponse.json()
        if (!this.licenseInfo) {
          console.warn('License info became null during legacy validation')
          return null
        }
        
        const previousStatus = this.licenseInfo.status
        this.licenseInfo.status = data.status
        this.licenseInfo.lastValidation = trustedTime.toISOString()
        
        // Update offline grace period only for active licenses
        if (data.status === 'active' && this.licenseInfo) {
          this.licenseInfo.offlineValidUntil = new Date(trustedTime.getTime() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
        }
        
        await this.saveLicenseInfo()
        
        // Log status changes
        if (previousStatus !== data.status) {
          console.log(`License status changed via legacy API: ${previousStatus} -> ${data.status}`)
          
          // Log status change to database
          try {
            const { database } = await import('../database/database')
            database.addExecutionLog({
              song_played: 'License Status Change',
              type: 'license_activation',
              details: `License status changed from ${previousStatus} to ${data.status} via legacy API validation | Device: ${this.deviceId} | Validation time: ${trustedTime.toISOString()}`
            })
          } catch (logError) {
            console.warn('Failed to log legacy license status change:', logError)
          }
          
          // Refresh cloud backup availability
          try {
            const { cloudBackupService } = await import('./cloudBackupService')
            await cloudBackupService.refreshAvailability()
          } catch (refreshError) {
            console.warn('Failed to refresh cloud backup availability:', refreshError)
          }

          // Notify renderer about license status change
          try {
            const mainWindow = BrowserWindow.getAllWindows()[0]
            if (mainWindow) {
              mainWindow.webContents.send('license-status-changed', {
                status: data.status,
                licenseInfo: this.licenseInfo,
                timestamp: new Date().toISOString()
              })
            }
          } catch (notifyError) {
            console.warn('Failed to notify renderer about legacy license status change:', notifyError)
          }
        }
        
        console.log('License validated via legacy API:', data.status)
        return data.status === 'active' || data.status === 'trial'
      }
      
      if (required) {
        console.error('Online validation required but all APIs failed')
        return false
      }
      
      return null // Allow offline validation
    } catch (error) {
      console.warn('Online validation failed:', error)
      if (required) {
        return false
      }
      return null // Allow offline validation
    }
  }

  getStatus(): LicenseStatus {
    if (!this.licenseInfo) {
      return {
        licensed: false,
        isTrialActive: false,
        trialDaysLeft: 0,
        features: [],
        status: 'inactive',
        needsActivation: true
      }
    }

    const now = new Date()
    const expiresAt = new Date(this.licenseInfo.expiresAt)
    const isExpired = now > expiresAt

    if (this.licenseInfo.status === 'trial') {
      const trialEndsAt = new Date(this.licenseInfo.trialEndsAt || this.licenseInfo.expiresAt)
      const trialTimeLeft = Math.max(0, trialEndsAt.getTime() - now.getTime())
      const trialDaysLeft = Math.ceil(trialTimeLeft / (24 * 60 * 60 * 1000))

      return {
        licensed: trialDaysLeft > 0,
        isTrialActive: trialDaysLeft > 0,
        trialDaysLeft,
        features: this.licenseInfo.features,
        status: trialDaysLeft > 0 ? 'trial' : 'expired',
        needsActivation: false,
        expiresAt: trialEndsAt.toISOString()
      }
    }

    return {
      licensed: !isExpired && (this.licenseInfo.status === 'active'),
      isTrialActive: false,
      trialDaysLeft: 0,
      features: this.licenseInfo.features,
      status: isExpired ? 'expired' : this.licenseInfo.status,
      needsActivation: false,
      expiresAt: this.licenseInfo.expiresAt
    }
  }

  async getR2BackupConfig(): Promise<R2BackupConfig | null> {
    if (!this.licenseInfo || this.licenseInfo.status !== 'active') {
      return null
    }

    try {
      // Try SaaS API first
      const fetch = require('node-fetch')
      const saasResponse = await fetch(`${this.saasApiUrl}/licenses/${this.licenseInfo.id}/backup-config`, {
        headers: {
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`,
          'Content-Type': 'application/json'
        }
      })

      if (saasResponse.ok) {
        console.log('R2 config obtained via SaaS panel')
        return await saasResponse.json()
      }
      
      // Fallback to legacy API
      const legacyResponse = await fetch(`${this.apiBaseUrl}/licenses/${this.licenseInfo.id}/r2-config`, {
        headers: {
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`
        }
      })

      if (legacyResponse.ok) {
        console.log('R2 config obtained via legacy API')
        return await legacyResponse.json()
      }
      
      throw new Error('Failed to get R2 config from both APIs')
    } catch (error) {
      console.error('Error getting R2 backup config:', error)
      return null
    }
  }

  private startValidationInterval(): void {
    // Validate every 30 minutes for faster detection of suspended licenses
    this.validationInterval = setInterval(async () => {
      console.log('Running periodic license validation...')
      await this.validateLicense()
    }, 30 * 60 * 1000)
    
    console.log('License validation interval started (every 30 minutes)')
  }

  async forceValidation(): Promise<{ success: boolean; status?: string; error?: string }> {
    try {
      console.log('Force license validation requested')
      const isValid = await this.validateLicense()
      return {
        success: true,
        status: this.licenseInfo?.status || 'inactive'
      }
    } catch (error) {
      console.error('Force validation failed:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  cleanup(): void {
    if (this.validationInterval) {
      clearInterval(this.validationInterval)
      this.validationInterval = null
    }
    
    if (this.fileWatcher) {
      this.fileWatcher.close()
      this.fileWatcher = null
      console.log('[License Security] File watcher stopped')
    }
  }

  getDeviceId(): string {
    return this.deviceId
  }
  
  getLicenseInfo(): LicenseInfo | null {
    return this.licenseInfo
  }
  
  getUserAccount(): { id: string; email: string; name: string; subscriptionStatus?: string; subscriptionPlan?: string } | null {
    return this.licenseInfo?.userAccount || null
  }
  
  getSaasApiUrl(): string {
    return this.saasApiUrl
  }
  
  async openSaaSDashboard(): Promise<void> {
    try {
      const saasUrl = this.saasApiUrl.replace('/api', '')
      const dashboardUrl = `${saasUrl}/auth/login?redirect=/dashboard`
      await shell.openExternal(dashboardUrl)
    } catch (error) {
      console.error('Error opening SaaS dashboard:', error)
      throw error
    }
  }
  
  async openSupportTicket(subject?: string, category?: string): Promise<void> {
    try {
      const saasUrl = this.saasApiUrl.replace('/api', '')
      const ticketUrl = `${saasUrl}/auth/login?redirect=/dashboard/tickets/new${subject ? `&subject=${encodeURIComponent(subject)}` : ''}${category ? `&category=${category}` : ''}`
      await shell.openExternal(ticketUrl)
    } catch (error) {
      console.error('Error opening support ticket:', error)
      throw error
    }
  }

  async deactivateLicense(): Promise<void> {
    if (!this.licenseInfo) return

    const deactivationPromises = []
    
    // Notify SaaS API about deactivation
    const fetch = require('node-fetch')
    deactivationPromises.push(
      fetch(`${this.saasApiUrl}/licenses/deactivate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          licenseKey: this.licenseInfo.licenseKey
        })
      })
    )
    
    // Notify legacy API about deactivation
    deactivationPromises.push(
      fetch(`${this.apiBaseUrl}/licenses/deactivate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          deviceId: this.deviceId
        })
      })
    )
    
    try {
      await Promise.allSettled(deactivationPromises)
      console.log('License deactivation notifications sent')
    } catch (error) {
      console.warn('Failed to notify servers about deactivation:', error)
    }

    // Clear local license
    this.licenseInfo = null
    await this.clearLicenseFile()
  }

  async checkRemoteLicenseStatus(): Promise<{ hasUpdates: boolean; licenseData?: any; error?: string }> {
    try {
      if (!this.licenseInfo) {
        return { hasUpdates: false, error: 'No local license found' }
      }

      const fetch = require('node-fetch')
      const response = await fetch(`${this.saasApiUrl}/licenses/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          licenseKey: this.licenseInfo.licenseKey
        })
      })

      if (!response.ok) {
        return { hasUpdates: false, error: `HTTP ${response.status}` }
      }

      const remoteData = await response.json()
      
      // Compare with local license data
      const hasUpdates = 
        remoteData.license.status !== this.licenseInfo.status ||
        remoteData.license.expiresAt !== this.licenseInfo.expiresAt ||
        JSON.stringify(remoteData.license.features || []) !== JSON.stringify(this.licenseInfo.features || [])

      return {
        hasUpdates,
        licenseData: hasUpdates ? remoteData : null
      }
    } catch (error) {
      console.error('Error checking remote license status:', error)
      return { 
        hasUpdates: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  async syncWithRemote(): Promise<{ success: boolean; updated?: boolean; error?: string }> {
    try {
      const statusCheck = await this.checkRemoteLicenseStatus()
      
      if (statusCheck.error) {
        return { success: false, error: statusCheck.error }
      }

      if (!statusCheck.hasUpdates) {
        return { success: true, updated: false }
      }

      const remoteData = statusCheck.licenseData
      
      // Update local license with remote data
      this.licenseInfo = {
        ...this.licenseInfo!,
        status: remoteData.license.status,
        expiresAt: remoteData.license.expiresAt,
        features: remoteData.license.features || this.licenseInfo!.features,
        lastValidation: new Date().toISOString()
      }

      await this.saveLicenseInfo()
      
      console.log('✅ License synchronized with SaaS')
      return { success: true, updated: true }
    } catch (error) {
      console.error('Error syncing with remote:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }
}

// Singleton instance
export const licenseService = new LicenseService()

// Additional types for SaaS integration
export interface SaaSSyncData {
  deviceId: string
  licenseKey?: string
  userId?: string
  lastBackup?: string
  backupCount?: number
  appVersion?: string
  deviceName?: string
  lastSeen?: string
}

export interface SaaSUserAccount {
  id: string
  email: string
  name: string
  subscriptionStatus: string
  subscriptionPlan: string
  trialEndsAt?: string
}
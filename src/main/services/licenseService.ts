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
  private apiBaseUrl: string = process.env.LICENSE_API_URL || 'https://api.mmosinal.com'
  private saasApiUrl: string = process.env.SAAS_API_URL || 'http://localhost:3001/api'
  private validationInterval: NodeJS.Timeout | null = null
  private readonly TRIAL_DAYS = 30 // Extended trial period for SaaS
  private readonly OFFLINE_GRACE_DAYS = 7

  private readonly LICENSE_SECRET: string = 'K5s7dF9J2hG1P4rW0aX8zY3bC6vN9mQ';
  private readonly ENCRYPTION_ALGORITHM = 'aes-256-gcm';
  private licensePath: string
  private fileWatcher: import('fs').FSWatcher | null = null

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
      // Add integrity hash
      const licenseWithHash = {
        ...this.licenseInfo,
        _hash: this.generateLicenseHash(this.licenseInfo)
      }
      
      const encryptedData = this.encryptLicenseData(JSON.stringify(licenseWithHash))
      await fs.writeFile(this.licensePath, encryptedData, 'utf8')
    } catch (error) {
      console.error('Error saving license info:', error)
      throw error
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
      // Open SaaS panel activation page
      const saasUrl = this.saasApiUrl.replace('/api', '')
      const activationUrl = `${saasUrl}/auth/login?redirect=/dashboard/licenses/activate&deviceId=${this.deviceId}`
      await shell.openExternal(activationUrl)
    } catch (error) {
      console.error('Error opening activation flow:', error)
      throw error
    }
  }

  async activateLicense(activationToken: string): Promise<{ success: boolean; error?: string; r2Config?: R2BackupConfig; userAccount?: any }> {
    try {
      // Try SaaS API first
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
          const errorData = await legacyResponse.json()
          return {
            success: false,
            error: errorData.message || 'Activation failed'
          }
        }
        
        data = await legacyResponse.json()
        console.log('License activated via legacy API')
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
        offlineValidUntil: new Date(Date.now() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
      }

      await this.saveLicenseInfo()

      return {
        success: true,
        r2Config: data.r2Config, // R2 credentials for automatic backup
        userAccount
      }
    } catch (error) {
      console.error('Error activating license:', error)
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
        
        // Force online validation if time manipulation suspected
        return await this.performOnlineValidation(trustedTime, true)
      }

      // Use trusted time for all validations
      const now = trustedTime
      const expiresAt = new Date(this.licenseInfo.expiresAt)
      
      if (now > expiresAt) {
        this.licenseInfo.status = 'expired'
        await this.saveLicenseInfo()
        return false
      }

      // Try online validation
      const onlineValidation = await this.performOnlineValidation(now)
      if (onlineValidation !== null) {
        return onlineValidation
      }

      // Fallback to offline validation (using trusted time)
      const offlineValidUntil = new Date(this.licenseInfo.offlineValidUntil)
      if (now > offlineValidUntil) {
        this.licenseInfo.status = 'inactive'
        await this.saveLicenseInfo()
        return false
      }

      return this.licenseInfo.status === 'active' || this.licenseInfo.status === 'trial'
    } catch (error) {
      console.error('Error validating license:', error)
      return false
    }
  }
  
  private async performOnlineValidation(trustedTime: Date, required: boolean = false): Promise<boolean | null> {
    try {
      // Try SaaS API validation first
      const saasResponse = await fetch(`${this.saasApiUrl}/licenses/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.licenseInfo?.licenseKey}`
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          licenseKey: this.licenseInfo?.licenseKey,
          lastHeartbeat: trustedTime.toISOString()
        })
      })

      if (saasResponse.ok) {
        const data = await saasResponse.json()
        this.licenseInfo!.status = data.status
        this.licenseInfo!.lastValidation = trustedTime.toISOString()
        this.licenseInfo!.offlineValidUntil = new Date(trustedTime.getTime() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
        await this.saveLicenseInfo()
        console.log('License validated via SaaS panel:', data.status)
        return data.status === 'active'
      }
      
      // Fallback to legacy API
      const legacyResponse = await fetch(`${this.apiBaseUrl}/licenses/validate/${this.deviceId}`, {
        headers: {
          'Authorization': `Bearer ${this.licenseInfo?.licenseKey}`
        }
      })

      if (legacyResponse.ok) {
        const data = await legacyResponse.json()
        this.licenseInfo!.status = data.status
        this.licenseInfo!.lastValidation = trustedTime.toISOString()
        this.licenseInfo!.offlineValidUntil = new Date(trustedTime.getTime() + (this.OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000)).toISOString()
        await this.saveLicenseInfo()
        console.log('License validated via legacy API:', data.status)
        return data.status === 'active'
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
    // Validate every 4 hours
    this.validationInterval = setInterval(async () => {
      await this.validateLicense()
    }, 4 * 60 * 60 * 1000)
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
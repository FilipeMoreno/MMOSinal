import { S3Client, PutObjectCommand, ListObjectsV2Command, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { createReadStream, promises as fs } from 'fs'
import { join, basename } from 'path'
import { app } from 'electron'

export interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  endpoint?: string
  region?: string
}

export interface BackupUploadResult {
  success: boolean
  url?: string
  key?: string
  error?: string
  uploadedAt: string
}

export interface BackupListItem {
  key: string
  size: number
  lastModified: Date
  url: string
}

class R2BackupService {
  private s3Client: S3Client | null = null
  private config: R2Config | null = null
  private isConfigured = false

  constructor() {
    this.loadConfiguration()
  }

  private async loadConfiguration(): Promise<void> {
    try {
      // First try to load from license service (automatic configuration)
      try {
        const { licenseService } = await import('./licenseService')
        const licenseConfig = await licenseService.getR2BackupConfig()
        
        if (licenseConfig) {
          await this.configure(licenseConfig)
          console.log('R2 configured automatically from license service')
          return
        }
      } catch (error) {
        console.log('No automatic R2 configuration available from license service')
      }

      // Fallback to manual configuration file (for backwards compatibility)
      const userDataPath = app.getPath('userData')
      const configPath = join(userDataPath, 'r2-config.json')
      
      try {
        const configData = await fs.readFile(configPath, 'utf8')
        const config = JSON.parse(configData) as R2Config
        await this.configure(config)
        console.log('R2 configured from manual configuration file')
      } catch (error) {
        // Config file doesn't exist or is invalid
        console.log('R2 configuration not found, service will be disabled until licensed')
      }
    } catch (error) {
      console.error('Error loading R2 configuration:', error)
    }
  }

  private async saveConfiguration(config: R2Config): Promise<void> {
    try {
      const userDataPath = app.getPath('userData')
      const configPath = join(userDataPath, 'r2-config.json')
      await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf8')
    } catch (error) {
      console.error('Error saving R2 configuration:', error)
      throw error
    }
  }

  async configure(config: R2Config): Promise<boolean> {
    try {
      // Validate required fields
      if (!config.accountId || !config.accessKeyId || !config.secretAccessKey || !config.bucketName) {
        throw new Error('Missing required R2 configuration fields')
      }

      // Build endpoint URL for Cloudflare R2
      const endpoint = config.endpoint || `https://${config.accountId}.r2.cloudflarestorage.com`
      const region = config.region || 'auto'

      // Create S3 client configured for Cloudflare R2
      this.s3Client = new S3Client({
        region,
        endpoint,
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
        forcePathStyle: true, // Required for R2
      })

      this.config = config
      this.isConfigured = true

      // Test the connection
      await this.testConnection()
      
      // Save configuration
      await this.saveConfiguration(config)
      
      console.log('R2 backup service configured successfully')
      return true
    } catch (error) {
      console.error('Error configuring R2 backup service:', error)
      this.s3Client = null
      this.config = null
      this.isConfigured = false
      throw error
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.s3Client || !this.config) {
      throw new Error('R2 service not configured')
    }

    try {
      // Test by listing objects (with limit to avoid large responses)
      const command = new ListObjectsV2Command({
        Bucket: this.config.bucketName,
        MaxKeys: 1
      })
      
      await this.s3Client.send(command)
      return true
    } catch (error) {
      console.error('R2 connection test failed:', error)
      throw error
    }
  }

  async uploadBackup(filePath: string, customName?: string): Promise<BackupUploadResult> {
    if (!this.s3Client || !this.config) {
      return {
        success: false,
        error: 'R2 service not configured',
        uploadedAt: new Date().toISOString()
      }
    }

    try {
      const fileName = customName || basename(filePath)
      const userId = await this.getUserId()
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const key = `backups/${userId}/${timestamp}-${fileName}`

      // Read file stats
      const stats = await fs.stat(filePath)
      
      // Create read stream
      const fileStream = createReadStream(filePath)

      // Upload to R2
      const command = new PutObjectCommand({
        Bucket: this.config.bucketName,
        Key: key,
        Body: fileStream,
        ContentType: 'application/zip',
        ContentLength: stats.size,
        Metadata: {
          'user-id': userId,
          'machine-id': await this.getMachineId(),
          'original-name': fileName,
          'upload-timestamp': new Date().toISOString(),
          'file-size': stats.size.toString()
        }
      })

      await this.s3Client.send(command)

      const url = `https://${this.config.bucketName}.${this.config.accountId}.r2.cloudflarestorage.com/${key}`

      return {
        success: true,
        url,
        key,
        uploadedAt: new Date().toISOString()
      }
    } catch (error) {
      console.error('Error uploading backup to R2:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        uploadedAt: new Date().toISOString()
      }
    }
  }

  async listBackups(): Promise<BackupListItem[]> {
    if (!this.s3Client || !this.config) {
      throw new Error('R2 service not configured')
    }

    try {
      const userId = await this.getUserId()
      const prefix = `backups/${userId}/`

      const command = new ListObjectsV2Command({
        Bucket: this.config.bucketName,
        Prefix: prefix,
        MaxKeys: 100 // Limit to prevent large responses
      })

      const response = await this.s3Client.send(command)

      if (!response.Contents) {
        return []
      }

      return response.Contents.map(item => ({
        key: item.Key!,
        size: item.Size || 0,
        lastModified: item.LastModified || new Date(),
        url: `https://${this.config!.bucketName}.${this.config!.accountId}.r2.cloudflarestorage.com/${item.Key}`
      })).sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime())
    } catch (error) {
      console.error('Error listing R2 backups:', error)
      throw error
    }
  }

  async downloadBackup(key: string, destinationPath: string): Promise<boolean> {
    if (!this.s3Client || !this.config) {
      throw new Error('R2 service not configured')
    }

    try {
      const command = new GetObjectCommand({
        Bucket: this.config.bucketName,
        Key: key
      })

      const response = await this.s3Client.send(command)
      
      if (!response.Body) {
        throw new Error('No data received from R2')
      }

      // Convert stream to buffer and save
      const chunks: Uint8Array[] = []
      const stream = response.Body as any

      for await (const chunk of stream) {
        chunks.push(chunk)
      }

      const buffer = Buffer.concat(chunks)
      await fs.writeFile(destinationPath, buffer)

      return true
    } catch (error) {
      console.error('Error downloading backup from R2:', error)
      throw error
    }
  }

  async deleteBackup(key: string): Promise<boolean> {
    if (!this.s3Client || !this.config) {
      throw new Error('R2 service not configured')
    }

    try {
      const command = new DeleteObjectCommand({
        Bucket: this.config.bucketName,
        Key: key
      })

      await this.s3Client.send(command)
      return true
    } catch (error) {
      console.error('Error deleting backup from R2:', error)
      throw error
    }
  }

  async getConfiguration(): Promise<Partial<R2Config> | null> {
    if (!this.config) {
      return null
    }

    // Return config without sensitive data
    return {
      accountId: this.config.accountId,
      bucketName: this.config.bucketName,
      endpoint: this.config.endpoint,
      region: this.config.region
    }
  }

  isServiceConfigured(): boolean {
    return this.isConfigured
  }

  async clearConfiguration(): Promise<void> {
    try {
      const userDataPath = app.getPath('userData')
      const configPath = join(userDataPath, 'r2-config.json')
      await fs.unlink(configPath)
    } catch (error) {
      // File doesn't exist, that's fine
    }

    this.s3Client = null
    this.config = null
    this.isConfigured = false
  }

  private async getUserId(): Promise<string> {
    try {
      const { licenseService } = await import('./licenseService')
      const status = licenseService.getStatus()
      
      if (status.licensed || status.isTrialActive) {
        // Use device ID for user identification (unique per device)
        return licenseService.getDeviceId()
      }
    } catch (error) {
      console.warn('Could not get user ID from license service:', error)
    }

    // Fallback to machine ID for unlicensed users
    return await this.getMachineId()
  }

  private async getMachineId(): Promise<string> {
    // Generate a unique machine ID based on system info
    const os = require('os')
    const crypto = require('crypto')
    
    const machineInfo = {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      cpus: os.cpus()[0]?.model || 'unknown'
    }

    return crypto.createHash('md5')
      .update(JSON.stringify(machineInfo))
      .digest('hex')
      .substring(0, 12)
  }

  async configureFromLicense(): Promise<boolean> {
    try {
      const { licenseService } = await import('./licenseService')
      const r2Config = await licenseService.getR2BackupConfig()
      
      if (r2Config) {
        await this.configure(r2Config)
        console.log('R2 backup service configured automatically from license')
        return true
      }
      
      return false
    } catch (error) {
      console.error('Error configuring R2 from license:', error)
      return false
    }
  }

  async uploadBackupIfLicensed(filePath: string, customName?: string): Promise<BackupUploadResult> {
    try {
      const { licenseService } = await import('./licenseService')
      const status = licenseService.getStatus()
      const licenseInfo = licenseService.getLicenseInfo()
      
      // Only upload if licensed or in trial
      if (!status.licensed && !status.isTrialActive) {
        return {
          success: false,
          error: 'Backup na nuvem requer licença ativa',
          uploadedAt: new Date().toISOString()
        }
      }

      if (!licenseInfo) {
        return {
          success: false,
          error: 'Informações de licença não disponíveis',
          uploadedAt: new Date().toISOString()
        }
      }

      // Use SaaS-managed upload instead of direct R2 access
      return await this.uploadBackupViaSaaS(filePath, customName, licenseInfo)
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        uploadedAt: new Date().toISOString()
      }
    }
  }
  
  private async uploadBackupViaSaaS(filePath: string, customName: string | undefined, licenseInfo: any): Promise<BackupUploadResult> {
    try {
      const fileName = customName || basename(filePath)
      const stats = await fs.stat(filePath)
      const saasApiUrl = licenseService.getSaasApiUrl()
      
      // Step 1: Request upload URL from SaaS
      const prepareResponse = await fetch(`${saasApiUrl}/cloud-backups/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          fileName,
          fileSize: stats.size,
          deviceId: licenseInfo.deviceId,
          appVersion: app.getVersion()
        })
      })

      if (!prepareResponse.ok) {
        const errorData = await prepareResponse.json()
        throw new Error(errorData.error || 'Failed to prepare upload')
      }

      const { uploadUrl, backupId, key } = await prepareResponse.json()

      // Step 2: Upload directly to R2 using presigned URL
      const fileBuffer = await fs.readFile(filePath)
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: fileBuffer,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Length': stats.size.toString()
        }
      })

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.statusText}`)
      }

      // Step 3: Calculate hash and notify SaaS of completion
      const crypto = require('crypto')
      const backupHash = crypto.createHash('sha256').update(fileBuffer).digest('hex')
      
      const completeResponse = await fetch(`${saasApiUrl}/cloud-backups/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          backupId,
          backupHash,
          actualFileSize: stats.size
        })
      })

      if (!completeResponse.ok) {
        console.warn('Failed to complete backup registration with SaaS')
      }

      console.log('✅ Backup uploaded via SaaS-managed R2')
      
      return {
        success: true,
        key,
        url: uploadUrl,
        uploadedAt: new Date().toISOString()
      }
      
    } catch (error) {
      console.error('SaaS backup upload failed:', error)
      throw error
    }
  }
  
  // Legacy method - kept for backward compatibility
  private async syncBackupWithSaaS(uploadResult: BackupUploadResult, fileName: string, backupPath: string): Promise<void> {
    console.log('⚠️ Using legacy sync method - consider upgrading to SaaS-managed uploads')
    
    try {
      const { licenseService } = await import('./licenseService')
      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) return
      
      const stats = await fs.stat(backupPath)
      const saasApiUrl = licenseService.getSaasApiUrl()
      
      // Calculate backup hash for integrity
      const crypto = require('crypto')
      const fileContent = await fs.readFile(backupPath)
      const backupHash = crypto.createHash('sha256').update(fileContent).digest('hex')
      
      const response = await fetch(`${saasApiUrl}/cloud-backups/legacy-sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          userId: licenseInfo.userId,
          licenseKeyId: licenseInfo.id,
          backupName: fileName,
          cloudKey: uploadResult.key,
          fileSize: stats.size,
          backupHash,
          appVersion: app.getVersion(),
          deviceName: require('os').hostname(),
          uploadDate: uploadResult.uploadedAt,
          retentionUntil: new Date(Date.now() + (90 * 24 * 60 * 60 * 1000)).toISOString(),
          status: 'uploaded',
          storageProvider: 'cloudflare_r2',
          compressionRatio: 0.65
        })
      })
      
      if (response.ok) {
        console.log('✅ Legacy backup metadata synced with SaaS panel')
      } else {
        console.warn('⚠️ Failed to sync backup metadata with SaaS panel:', response.status)
      }
    } catch (error) {
      console.warn('⚠️ Failed to sync backup metadata with SaaS panel:', error)
    }
  }
}

// Singleton instance
export const r2BackupService = new R2BackupService()
import { promises as fs } from 'fs'
import { basename } from 'path'
import { app } from 'electron'
import { licenseService } from './licenseService'

export interface BackupUploadResult {
  success: boolean
  backupId?: string
  downloadUrl?: string
  error?: string
  uploadedAt: string
  fileSize?: number
  fileName?: string
}

export interface CloudBackupItem {
  id: string
  fileName: string
  fileSize: number
  uploadedAt: string
  expiresAt: string
  downloadUrl: string
  status: 'uploaded' | 'processing' | 'failed' | 'expired'
  backupHash?: string
}

export interface BackupListResponse {
  backups: CloudBackupItem[]
  totalCount: number
  usedStorage: number
  storageLimit: number
}

class CloudBackupService {
  private isAvailable = false

  constructor() {
    this.checkAvailability()
  }

  private async checkAvailability(): Promise<void> {
    try {
      const status = licenseService.getStatus()
      // Cloud backup only available for paid licenses, not trial
      const isAvailable = status.licensed && status.status === 'active'
      
      console.log('CloudBackupService availability check:', {
        licensed: status.licensed,
        status: status.status,
        isTrialActive: status.isTrialActive,
        isAvailable,
        currentAvailability: this.isAvailable
      })
      
      this.isAvailable = isAvailable
    } catch (error) {
      console.error('Error checking cloud backup availability:', error)
      this.isAvailable = false
    }
  }

  /**
   * Verifica se o serviço está disponível (apenas usuários com licença ativa)
   */
  async isServiceAvailable(): Promise<boolean> {
    await this.checkAvailability()
    return this.isAvailable
  }

  /**
   * Force re-check of availability (called when license status changes)
   */
  async refreshAvailability(): Promise<void> {
    await this.checkAvailability()
  }

  /**
   * Envia um backup para a nuvem via SaaS
   */
  async uploadBackup(filePath: string, customName?: string, progressCallback?: (progress: number) => void): Promise<BackupUploadResult> {
    try {
      // Verificar disponibilidade do serviço
      if (!await this.isServiceAvailable()) {
        return {
          success: false,
          error: 'Backup na nuvem requer licença ativa (não disponível em período de teste)',
          uploadedAt: new Date().toISOString()
        }
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        return {
          success: false,
          error: 'Informações de licença não disponíveis',
          uploadedAt: new Date().toISOString()
        }
      }

      // Obter informações do arquivo
      const fileName = customName || basename(filePath)
      const stats = await fs.stat(filePath)
      const saasApiUrl = licenseService.getSaasApiUrl()

      console.log(`📤 Iniciando upload do backup: ${fileName} (${stats.size} bytes)`)
      console.log('🔐 License info for upload:', {
        deviceId: licenseInfo.deviceId,
        licenseKey: licenseInfo.licenseKey.substring(0, 8) + '***',
        status: licenseInfo.status,
        userId: licenseInfo.userId,
        saasApiUrl
      })

      // Reportar progresso inicial
      if (progressCallback) {
        progressCallback(5) // 5% - início da preparação
      }

      // Etapa 1: Solicitar URL de upload do SaaS
      const fetch = require('node-fetch')
      const prepareResponse = await fetch(`${saasApiUrl}/cloud-backups/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${licenseInfo.licenseKey}`,
          'X-Device-ID': licenseInfo.deviceId,
          'X-App-Version': app.getVersion()
        },
        body: JSON.stringify({
          fileName,
          fileSize: stats.size,
          deviceId: licenseInfo.deviceId,
          appVersion: app.getVersion()
        })
      })

      console.log('🌐 Server response status:', prepareResponse.status)
      
      if (!prepareResponse.ok) {
        const errorData = await prepareResponse.json().catch(() => ({}))
        console.log('❌ Server error response:', {
          status: prepareResponse.status,
          statusText: prepareResponse.statusText,
          error: errorData
        })
        throw new Error(errorData.error || `Preparação falhou: ${prepareResponse.statusText}`)
      }

      const { uploadUrl, backupId, key } = await prepareResponse.json()

      if (progressCallback) {
        progressCallback(10) // 10% - URL de upload obtida
      }

      // Etapa 2: Upload direto para R2 usando URL assinada
      const fileBuffer = await fs.readFile(filePath)
      
      // Calcular hash do arquivo
      const crypto = require('crypto')
      const hash = crypto.createHash('md5').update(fileBuffer).digest('hex')
      
      if (progressCallback) {
        progressCallback(20) // 20% - arquivo lido e hash calculado, iniciando upload
      }

      // Simular progresso de upload baseado no tamanho do arquivo
      const startTime = Date.now()
      const simulateProgress = () => {
        if (!progressCallback) return
        
        const elapsed = Date.now() - startTime
        const estimatedTime = Math.max(stats.size / (1024 * 1024 * 2), 2000) // Mín. 2s, ~2MB/s
        const progress = Math.min(20 + (elapsed / estimatedTime) * 60, 80) // 20% a 80%
        progressCallback(Math.floor(progress))
      }

      const progressInterval = setInterval(simulateProgress, 500)

      try {
        const uploadResponse = await fetch(uploadUrl, {
          method: 'PUT',
          body: new Uint8Array(fileBuffer),
          headers: {
            'Content-Type': 'application/zip',
            'Content-Length': stats.size.toString()
          }
        })

        clearInterval(progressInterval)
        
        if (!uploadResponse.ok) {
          throw new Error(`Upload falhou: ${uploadResponse.statusText}`)
        }

        if (progressCallback) {
          progressCallback(85) // 85% - upload concluído
        }
      } catch (error) {
        clearInterval(progressInterval)
        throw error
      }

      // Etapa 3: Notificar SaaS sobre conclusão do upload
      const completeResponse = await fetch(`${saasApiUrl}/cloud-backups/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${licenseInfo.licenseKey}`
        },
        body: JSON.stringify({
          backupId,
          actualFileSize: stats.size,
          backupHash: hash
        })
      })

      if (!completeResponse.ok) {
        console.warn('Falha ao notificar conclusão do upload')
      }

      if (progressCallback) {
        progressCallback(100) // 100% - concluído
      }

      console.log(`✅ Backup enviado com sucesso: ${backupId}`)

      return {
        success: true,
        backupId,
        uploadedAt: new Date().toISOString(),
        fileSize: stats.size,
        fileName
      }

    } catch (error) {
      console.error('❌ Erro no upload do backup:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        uploadedAt: new Date().toISOString()
      }
    }
  }

  /**
   * Lista backups disponíveis na nuvem
   */
  async listBackups(): Promise<BackupListResponse> {
    try {
      console.log('🔍 CloudBackupService: Verificando disponibilidade...')
      if (!await this.isServiceAvailable()) {
        throw new Error('Serviço de backup não disponível')
      }

      console.log('🔑 CloudBackupService: Obtendo informações de licença...')
      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        throw new Error('Informações de licença não disponíveis')
      }
      console.log('📋 CloudBackupService: LicenseInfo obtido:', { 
        hasLicenseKey: !!licenseInfo.licenseKey, 
        hasDeviceId: !!licenseInfo.deviceId 
      })

      const saasApiUrl = licenseService.getSaasApiUrl()
      console.log('🌐 CloudBackupService: URL da API:', saasApiUrl)
      
      const fetch = require('node-fetch')
      const url = `${saasApiUrl}/cloud-backups/list`
      console.log('📡 CloudBackupService: Fazendo requisição para:', url)
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${licenseInfo.licenseKey}`,
          'X-Device-ID': licenseInfo.deviceId
        }
      })

      console.log('📨 CloudBackupService: Status da resposta:', response.status, response.statusText)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ CloudBackupService: Erro na resposta:', errorText)
        throw new Error(`Erro ao listar backups: ${response.statusText}`)
      }

      const jsonResult = await response.json()
      console.log('📦 CloudBackupService: Resposta JSON:', JSON.stringify(jsonResult, null, 2))
      
      return jsonResult
    } catch (error) {
      console.error('❌ Erro ao listar backups:', error)
      throw error
    }
  }

  /**
   * Baixa um backup da nuvem usando downloadUrl direta
   */
  async downloadBackupDirect(downloadUrl: string, destinationPath: string): Promise<boolean> {
    try {
      console.log(`📥 Baixando backup diretamente: ${downloadUrl}`)
      
      const saasApiUrl = licenseService.getSaasApiUrl()
      const fullDownloadUrl = `${saasApiUrl}/${downloadUrl}`
      
      console.log(`📡 URL completa para download: ${fullDownloadUrl}`)
      
      const fetch = require('node-fetch')
      const response = await fetch(fullDownloadUrl, {
        method: 'GET'
      })
      
      console.log('📨 CloudBackupService Direct: Status da resposta:', response.status, response.statusText)
      
      if (!response.ok) {
        throw new Error(`Erro no download direto: ${response.statusText}`)
      }
      
      // Salvar arquivo
      const arrayBuffer = await response.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      await fs.writeFile(destinationPath, buffer)
      
      console.log(`✅ Backup baixado diretamente com sucesso: ${destinationPath}`)
      return true
    } catch (error) {
      console.error('❌ Erro no download direto do backup:', error)
      throw error
    }
  }

  /**
   * Baixa um backup da nuvem (método original com fallback para download direto)
   */
  async downloadBackup(backupId: string, destinationPath: string): Promise<boolean> {
    try {
      if (!await this.isServiceAvailable()) {
        throw new Error('Serviço de backup não disponível')
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        throw new Error('Informações de licença não disponíveis')
      }

      const saasApiUrl = licenseService.getSaasApiUrl()

      console.log(`📥 Iniciando download do backup: ${backupId}`)
      console.log('🔑 CloudBackupService Download: LicenseInfo:', { 
        hasLicenseKey: !!licenseInfo.licenseKey, 
        hasDeviceId: !!licenseInfo.deviceId,
        licenseKeyPrefix: licenseInfo.licenseKey?.substring(0, 10) + '...',
        deviceId: licenseInfo.deviceId
      })

      // Solicitar URL de download
      const fetch = require('node-fetch')
      const url = `${saasApiUrl}/cloud-backups/${backupId}/download`
      console.log('📡 CloudBackupService Download: Fazendo requisição POST para:', url)
      
      const headers = {
        'Authorization': `Bearer ${licenseInfo.licenseKey}`,
        'X-Device-ID': licenseInfo.deviceId
      }
      console.log('📋 CloudBackupService Download: Headers:', {
        hasAuth: !!headers.Authorization,
        hasDeviceId: !!headers['X-Device-ID'],
        authPrefix: headers.Authorization?.substring(0, 20) + '...',
        deviceId: headers['X-Device-ID']
      })
      
      const response = await fetch(url, {
        method: 'POST',
        headers
      })

      console.log('📨 CloudBackupService Download: Status da resposta:', response.status, response.statusText)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ CloudBackupService Download: Erro na resposta:', errorText)
        
        // If it's an authorization error, try multiple retry strategies
        if (response.status === 401) {
          console.log('🔄 CloudBackupService: Erro 401 detectado, tentando estratégias de recuperação...')
          
          // Strategy 1: Simple retry with delay (sometimes it's just a timing issue)
          console.log('🔄 CloudBackupService: Estratégia 1 - Retry simples...')
          await new Promise(resolve => setTimeout(resolve, 2000))
          
          const simpleRetryResponse = await fetch(url, {
            method: 'POST',
            headers
          })
          
          console.log('📨 CloudBackupService: Status do retry simples:', simpleRetryResponse.status)
          
          if (simpleRetryResponse.ok) {
            const { downloadUrl } = await simpleRetryResponse.json()
            console.log('✅ CloudBackupService: Retry simples funcionou! URL obtida:', downloadUrl.substring(0, 50) + '...')
            
            // Download the file
            const downloadResponse = await fetch(downloadUrl)
            if (!downloadResponse.ok) {
              throw new Error(`Erro no download: ${downloadResponse.statusText}`)
            }
            
            const buffer = await downloadResponse.arrayBuffer()
            await fs.writeFile(destinationPath, Buffer.from(buffer))
            
            console.log(`✅ Download concluído com sucesso após retry simples: ${destinationPath}`)
            return true
          }
          
          // Strategy 2: Force license validation and retry
          console.log('🔄 CloudBackupService: Estratégia 2 - Validação de licença...')
          try {
            await licenseService.validateLicense()
            await new Promise(resolve => setTimeout(resolve, 1000))
            
            const validationRetryResponse = await fetch(url, {
              method: 'POST',
              headers
            })
            
            console.log('📨 CloudBackupService: Status após validação:', validationRetryResponse.status)
            
            if (validationRetryResponse.ok) {
              const { downloadUrl } = await validationRetryResponse.json()
              console.log('✅ CloudBackupService: Validação funcionou! URL obtida:', downloadUrl.substring(0, 50) + '...')
              
              // Download the file
              const downloadResponse = await fetch(downloadUrl)
              if (!downloadResponse.ok) {
                throw new Error(`Erro no download: ${downloadResponse.statusText}`)
              }
              
              const buffer = await downloadResponse.arrayBuffer()
              await fs.writeFile(destinationPath, Buffer.from(buffer))
              
              console.log(`✅ Download concluído com sucesso após validação: ${destinationPath}`)
              return true
            }
          } catch (validationError) {
            console.warn('⚠️ CloudBackupService: Validação de licença falhou:', validationError)
          }
          
          // Strategy 3: Multiple quick retries (sometimes the server needs a moment)
          console.log('🔄 CloudBackupService: Estratégia 3 - Múltiplas tentativas rápidas...')
          for (let i = 0; i < 3; i++) {
            await new Promise(resolve => setTimeout(resolve, 1500 * (i + 1)))
            
            console.log(`🔄 CloudBackupService: Tentativa ${i + 1}/3...`)
            const quickRetryResponse = await fetch(url, {
              method: 'POST',
              headers
            })
            
            console.log(`📨 CloudBackupService: Status tentativa ${i + 1}:`, quickRetryResponse.status)
            
            if (quickRetryResponse.ok) {
              const { downloadUrl } = await quickRetryResponse.json()
              console.log(`✅ CloudBackupService: Tentativa ${i + 1} funcionou! URL obtida:`, downloadUrl.substring(0, 50) + '...')
              
              // Download the file
              const downloadResponse = await fetch(downloadUrl)
              if (!downloadResponse.ok) {
                throw new Error(`Erro no download: ${downloadResponse.statusText}`)
              }
              
              const buffer = await downloadResponse.arrayBuffer()
              await fs.writeFile(destinationPath, Buffer.from(buffer))
              
              console.log(`✅ Download concluído com sucesso na tentativa ${i + 1}: ${destinationPath}`)
              return true
            }
          }
          
          // If all strategies failed, throw error
          console.error('❌ CloudBackupService: Todas as estratégias de recuperação falharam')
          throw new Error(`Erro ao solicitar download após múltiplas tentativas: ${response.statusText}`)
        } else {
          throw new Error(`Erro ao solicitar download: ${response.statusText}`)
        }
      }

      // If we reach here, the first request was successful
      const { downloadUrl } = await response.json()

      // Baixar o arquivo
      const downloadResponse = await fetch(downloadUrl)
      if (!downloadResponse.ok) {
        throw new Error(`Erro no download: ${downloadResponse.statusText}`)
      }

      // Salvar arquivo
      const arrayBuffer = await downloadResponse.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      await fs.writeFile(destinationPath, buffer)

      console.log(`✅ Backup baixado com sucesso: ${destinationPath}`)
      return true

    } catch (error) {
      console.error('❌ Erro no download do backup:', error)
      throw error
    }
  }

  /**
   * Baixa um backup para um local temporário (usado para restauração)
   */
  async downloadBackupToTemp(backupId: string): Promise<{ success: boolean; filePath?: string; error?: string }> {
    try {
      if (!await this.isServiceAvailable()) {
        return {
          success: false,
          error: 'Serviço de backup não disponível'
        }
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        return {
          success: false,
          error: 'Informações de licença não disponíveis'
        }
      }

      const saasApiUrl = licenseService.getSaasApiUrl()
      const tempPath = require('path').join(app.getPath('temp'), `mmosinal_restore_${backupId}.mmosinal`)

      console.log(`📥 Baixando backup para restauração: ${backupId} -> ${tempPath}`)

      const fetch = require('node-fetch')
      const url = `${saasApiUrl}/cloud-backups/${backupId}/download`
      
      const headers = {
        'Authorization': `Bearer ${licenseInfo.licenseKey}`,
        'X-Device-ID': licenseInfo.deviceId
      }
      
      const response = await fetch(url, {
        method: 'POST',
        headers
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Erro ao solicitar download temporário:', errorText)
        return {
          success: false,
          error: `Erro ao solicitar download: ${response.statusText}`
        }
      }

      const { downloadUrl } = await response.json()

      // Baixar o arquivo
      const downloadResponse = await fetch(downloadUrl)
      if (!downloadResponse.ok) {
        return {
          success: false,
          error: `Erro no download: ${downloadResponse.statusText}`
        }
      }

      // Salvar arquivo temporário
      const arrayBuffer = await downloadResponse.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      await fs.writeFile(tempPath, buffer)

      console.log(`✅ Backup baixado para local temporário: ${tempPath}`)
      return {
        success: true,
        filePath: tempPath
      }

    } catch (error) {
      console.error('❌ Erro no download temporário:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      }
    }
  }

  /**
   * Remove um backup da nuvem
   */
  async deleteBackup(backupId: string): Promise<boolean> {
    try {
      if (!await this.isServiceAvailable()) {
        throw new Error('Serviço de backup não disponível')
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        throw new Error('Informações de licença não disponíveis')
      }

      const saasApiUrl = licenseService.getSaasApiUrl()

      const fetch = require('node-fetch')
      const response = await fetch(`${saasApiUrl}/cloud-backups/${backupId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${licenseInfo.licenseKey}`,
          'X-Device-ID': licenseInfo.deviceId
        }
      })

      if (!response.ok) {
        throw new Error(`Erro ao deletar backup: ${response.statusText}`)
      }

      console.log(`✅ Backup deletado com sucesso: ${backupId}`)
      return true

    } catch (error) {
      console.error('❌ Erro ao deletar backup:', error)
      throw error
    }
  }

  /**
   * Obtém informações de uso do armazenamento
   */
  async getStorageInfo(): Promise<{ used: number; limit: number; backupCount: number }> {
    try {
      if (!await this.isServiceAvailable()) {
        return { used: 0, limit: 0, backupCount: 0 }
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        return { used: 0, limit: 0, backupCount: 0 }
      }

      const saasApiUrl = licenseService.getSaasApiUrl()

      const fetch = require('node-fetch')
      const response = await fetch(`${saasApiUrl}/cloud-backups/storage-info`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${licenseInfo.licenseKey}`,
          'X-Device-ID': licenseInfo.deviceId
        }
      })

      if (!response.ok) {
        return { used: 0, limit: 0, backupCount: 0 }
      }

      const data = await response.json()
      return {
        used: data.usedStorage || 0,
        limit: data.storageLimit || 0,
        backupCount: data.backupCount || 0
      }
    } catch (error) {
      console.error('❌ Erro ao obter informações de armazenamento:', error)
      return { used: 0, limit: 0, backupCount: 0 }
    }
  }

  /**
   * Cria FormData para upload do arquivo
   */
  private async createFormData(filePath: string, fileName: string, fileSize: number): Promise<FormData> {
    const formData = new FormData()
    const fileBuffer = await fs.readFile(filePath)
    const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'application/zip' })
    
    formData.append('backup', blob, fileName)
    formData.append('fileName', fileName)
    formData.append('fileSize', fileSize.toString())
    formData.append('deviceName', require('os').hostname())
    formData.append('appVersion', app.getVersion())
    
    return formData
  }

  /**
   * Verifica conectividade com o serviço SaaS
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!await this.isServiceAvailable()) {
        return false
      }

      const licenseInfo = licenseService.getLicenseInfo()
      if (!licenseInfo) {
        return false
      }

      const saasApiUrl = licenseService.getSaasApiUrl()

      const fetch = require('node-fetch')
      const response = await fetch(`${saasApiUrl}/cloud-backups/health`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${licenseInfo.licenseKey}`
        }
      })

      return response.ok
    } catch (error) {
      return false
    }
  }
}

// Singleton instance
export const cloudBackupService = new CloudBackupService()
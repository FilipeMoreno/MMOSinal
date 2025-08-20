// src/main/services/licenseService.ts - SISTEMA DE LICENÇA INTEGRADO
// Sistema avançado de licença com suporte a trial, ativação online/offline e validação de hardware

import { database } from '../database/database'
import { app } from 'electron'
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'crypto'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import { loggingService } from './loggingService'
import https from 'https'
import { URL } from 'url'

// URL do servidor de licença (Supabase Function)
const LICENSE_SERVER_URL = 'https://uenrhtrgwhkrrqfwgfav.supabase.co/functions/v1/verify-license'
const APP_NAME = 'MMOSinal'
const APP_VERSION = app.getVersion()

// Estrutura de dados para uma licença ativada
interface LicenseInfo {
  key: string
  type: 'trial' | 'standard' | 'professional' | 'enterprise'
  expiryDate?: Date
  activationDate: Date
  hardwareId: string
  deviceFingerprint: string
  maxActivations?: number
  currentActivations?: number
  features: string[]
  isOnlineActivated: boolean
  lastVerification?: Date
  customerInfo?: {
    name: string
    email: string
    company?: string
  }
  serverData?: {
    customer_name: string
    expires_at: string | null
    max_activations: number
    current_activations: number
  }
}

// Estrutura de dados para as informações do período de avaliação
interface TrialInfo {
  startDate: Date
  daysUsed: number
  maxDays: number
  isExpired: boolean
  remainingDays: number
  gracePeriodDays: number
  isInGracePeriod: boolean
}

// Resposta do servidor de licença
interface LicenseServerResponse {
  valid: boolean
  error?: string
  license?: {
    customer_name: string
    expires_at: string | null
    max_activations: number
    current_activations: number
  }
  application?: {
    name: string
    current_version: string
  }
  latest_release?: {
    version: string
    download_url: string
    changelog: string
  }
}

export class LicenseService {
  private readonly ENCRYPTION_KEY = 'MMOSinal-License-Key-2024-v2'
  private readonly TRIAL_DURATION_DAYS = 30
  private readonly GRACE_PERIOD_DAYS = 7
  private readonly HARDWARE_ID_ALGORITHM = 'sha256'
  private readonly VERIFICATION_INTERVAL_MS = 24 * 60 * 60 * 1000 // 24 horas
  private verificationTimer: NodeJS.Timeout | null = null

  // Banco de dados local de licenças válidas (fallback offline)
  // O servidor Supabase é a fonte principal de verdade
  private VALID_LICENSES: Record<
    string,
    Omit<LicenseInfo, 'key' | 'activationDate' | 'expiryDate' | 'hardwareId' | 'deviceFingerprint' | 'isOnlineActivated'> & { durationDays?: number }
  > = {
    // Licenças Trial (30 dias + 7 dias de graça)
    'TRIAL-MMO-2025-0001': {
      type: 'trial',
      durationDays: 30,
      maxActivations: 1,
      features: ['basic_audio', 'basic_scheduling', 'limited_folders', 'backup_restore']
    },
    'TRIAL-MMO-2025-0002': {
      type: 'trial',
      durationDays: 30,
      maxActivations: 1,
      features: ['basic_audio', 'basic_scheduling', 'limited_folders', 'backup_restore']
    },

    // Licenças Standard (1 ano)
    'STD-MMO-2025-A1B2C3': {
      type: 'standard',
      durationDays: 365,
      maxActivations: 3,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts'
      ]
    },
    'STD-MMO-2025-D4E5F6': {
      type: 'standard',
      durationDays: 365,
      maxActivations: 3,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts'
      ]
    },

    // Licenças Professional (2 anos)
    'PRO-MMO-2025-G7H8I9': {
      type: 'professional',
      durationDays: 730,
      maxActivations: 10,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts',
        'priority_support',
        'network_sync',
        'advanced_logging',
        'time_sync'
      ]
    },
    'PRO-MMO-2025-J0K1L2': {
      type: 'professional',
      durationDays: 730,
      maxActivations: 10,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts',
        'priority_support',
        'network_sync',
        'advanced_logging',
        'time_sync'
      ]
    },

    // Licenças Enterprise (permanente)
    'ENT-MMO-2025-M3N4O5': {
      type: 'enterprise',
      maxActivations: 100,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts',
        'priority_support',
        'network_sync',
        'advanced_logging',
        'time_sync',
        'multi_campus',
        'api_access',
        'white_label',
        'custom_branding'
      ]
    },
    'ENT-MMO-2025-P6Q7R8': {
      type: 'enterprise',
      maxActivations: 100,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'system_tray',
        'shortcuts',
        'priority_support',
        'network_sync',
        'advanced_logging',
        'time_sync',
        'multi_campus',
        'api_access',
        'white_label',
        'custom_branding'
      ]
    }
  }

  constructor() {
    console.log('🔐 MMOSinal License Service initialized')
    this.initializeTrial()
    this.startPeriodicVerification()
  }

  // Métodos privados de segurança
  private generateHardwareId(): string {
    const os = require('os')
    const crypto = require('crypto')

    // Combina informações do sistema para criar um ID único
    const systemInfo = [
      os.hostname(),
      os.platform(),
      os.arch(),
      os.cpus()[0]?.model || 'unknown',
      os.totalmem().toString()
    ].join('|')

    return crypto
      .createHash(this.HARDWARE_ID_ALGORITHM)
      .update(systemInfo)
      .digest('hex')
      .substring(0, 16)
  }

  private generateDeviceFingerprint(): string {
    const os = require('os')
    const crypto = require('crypto')

    // Cria um fingerprint mais detalhado para o servidor
    const deviceInfo = [
      os.hostname(),
      os.platform(),
      os.arch(),
      os.release(),
      os.cpus()[0]?.model || 'unknown',
      os.totalmem().toString(),
      os.homedir(),
      process.platform,
      process.arch
    ].join('||')

    return crypto
      .createHash('sha256')
      .update(deviceInfo + this.ENCRYPTION_KEY)
      .digest('hex')
  }

  private encryptData(data: string): string {
    try {
      const key = Buffer.alloc(32, this.ENCRYPTION_KEY) // AES-256 key
      const iv = randomBytes(16)
      const cipher = createCipheriv('aes-256-cbc', key, iv)
      let encrypted = cipher.update(data, 'utf8', 'hex')
      encrypted += cipher.final('hex')
      return iv.toString('hex') + ':' + encrypted
    } catch (error) {
      console.error('Encryption error:', error)
      // Log error sem await para evitar problema de sincronização
      loggingService.error('License encryption failed', 'LICENSE_SERVICE', { error: error instanceof Error ? error.message : 'Unknown error' }).catch(err => 
        console.error('Failed to log encryption error:', err)
      )
      return data
    }
  }

  private decryptData(encryptedData: string): string {
    try {
      const [ivHex, encrypted] = encryptedData.split(':')
      if (!ivHex || !encrypted) {
        throw new Error('Invalid encrypted data format')
      }
      const iv = Buffer.from(ivHex, 'hex')
      const key = Buffer.alloc(32, this.ENCRYPTION_KEY) // AES-256 key
      const decipher = createDecipheriv('aes-256-cbc', key, iv)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    } catch (error) {
      console.error('Decryption error:', error)
      loggingService.error('License decryption failed', 'LICENSE_SERVICE', { error: error instanceof Error ? error.message : 'Unknown error' })
      return encryptedData
    }
  }

  private getLicenseFilePath(): string {
    const userDataPath = app.getPath('userData')
    return join(userDataPath, '.license')
  }

  private initializeTrial(): void {
    const trialStartKey = 'trial_start_date'
    const existingTrialStart = database.getSetting(trialStartKey)

    if (!existingTrialStart) {
      const trialStart = new Date().toISOString()
      database.setSetting(trialStartKey, trialStart)
      console.log('🎯 MMOSinal trial period started - 30 days available')
      loggingService.info('Trial period initiated', 'LICENSE_SERVICE', { durationDays: this.TRIAL_DURATION_DAYS })
    }
  }

  private startPeriodicVerification(): void {
    // Verificação periódica da licença (a cada 24 horas)
    this.verificationTimer = setInterval(async () => {
      await this.performPeriodicVerification()
    }, this.VERIFICATION_INTERVAL_MS)
  }

  private async performPeriodicVerification(): Promise<void> {
    const licenseInfo = this.getActivatedLicenseInfo()
    if (licenseInfo && licenseInfo.isOnlineActivated) {
      console.log('Performing periodic license verification...')
      await this.verifyLicenseOnline(licenseInfo.key)
    }
  }

  private async verifyLicenseOnline(licenseKey: string): Promise<{ success: boolean; error?: string; data?: LicenseServerResponse }> {
    try {
      const deviceFingerprint = this.generateDeviceFingerprint()
      
      const requestData = JSON.stringify({
        licenseKey,
        deviceFingerprint,
        appName: APP_NAME,
        appVersion: APP_VERSION
      })

      const result = await this.makeHttpsRequest(LICENSE_SERVER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(requestData)
        }
      }, requestData)

      const response: LicenseServerResponse = JSON.parse(result)
      
      if (response.valid) {
        await loggingService.info('License verified online successfully', 'LICENSE_SERVICE', { key: licenseKey })
        return { success: true, data: response }
      } else {
        await loggingService.warning('License verification failed', 'LICENSE_SERVICE', { key: licenseKey, error: response.error })
        return { success: false, error: response.error }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      console.warn('Online license verification failed:', errorMessage)
      await loggingService.warning('Online license verification failed', 'LICENSE_SERVICE', { error: errorMessage })
      return { success: false, error: errorMessage }
    }
  }

  private makeHttpsRequest(url: string, options: any, data?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(url)
      const requestOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || 443,
        path: parsedUrl.pathname + parsedUrl.search,
        ...options
      }

      const req = https.request(requestOptions, (res) => {
        let responseData = ''
        res.on('data', (chunk) => {
          responseData += chunk
        })
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(responseData)
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${responseData}`))
          }
        })
      })

      req.on('error', (error) => {
        reject(error)
      })

      req.setTimeout(10000, () => {
        req.destroy()
        reject(new Error('Request timeout'))
      })

      if (data) {
        req.write(data)
      }
      req.end()
    })
  }

  // --- MÉTODOS PÚBLICOS ---

  /**
   * Verifica se existe uma licença ativa e válida ou se ainda está no período trial
   * @returns {boolean} Verdadeiro se a licença for válida ou trial ativo, falso caso contrário
   */
  isLicensed(): boolean {
    const licenseInfo = this.getActivatedLicenseInfo()
    
    // Se tem licença ativada, verifica se é válida
    if (licenseInfo) {
      // Verifica se a licença expirou
      if (licenseInfo.expiryDate && new Date() > new Date(licenseInfo.expiryDate)) {
        console.warn('License has expired.')
        loggingService.warning('License has expired', 'LICENSE_SERVICE', { key: licenseInfo.key, expiryDate: licenseInfo.expiryDate })
        return false
      }

      // Verifica se o Hardware ID corresponde
      if (licenseInfo.hardwareId && licenseInfo.hardwareId !== this.generateHardwareId()) {
        console.error('Hardware ID mismatch. License is invalid for this machine.')
        loggingService.error('Hardware ID mismatch', 'LICENSE_SERVICE', { 
          storedId: licenseInfo.hardwareId, 
          currentId: this.generateHardwareId() 
        })
        return false
      }

      loggingService.info(`Valid license found: ${licenseInfo.key} (${licenseInfo.type})`, 'LICENSE_SERVICE')
      return true
    }
    
    // Se não tem licença, verifica se ainda está no período trial
    const trialInfo = this.getTrialInfo()
    if (trialInfo) {
      if (!trialInfo.isExpired) {
        console.log(`🎯 Trial period active: ${trialInfo.remainingDays} days remaining`)
        return true
      } else if (trialInfo.isInGracePeriod) {
        console.log(`⚠️ Trial expired, but in grace period: ${trialInfo.gracePeriodDays - (trialInfo.daysUsed - trialInfo.maxDays)} days remaining`)
        return true
      }
    }
    
    console.log('❌ No valid license and trial expired')
    return false
  }

  /**
   * Valida uma chave de licença primeiro online (servidor), depois offline (local)
   * @param licenseKey A chave de licença a ser validada
   * @returns objeto com informações de validação
   */
  async validateLicense(licenseKey: string): Promise<{
    isValid: boolean
    error?: string
    licenseInfo?: LicenseInfo
    isOnline: boolean
  }> {
    try {
      const cleanKey = licenseKey.trim().toUpperCase()

      if (!cleanKey) {
        return { isValid: false, error: 'Chave de licença vazia', isOnline: false }
      }

      // Tenta validação online primeiro
      const onlineValidation = await this.verifyLicenseOnline(cleanKey)
      if (onlineValidation.success && onlineValidation.data?.valid) {
        const serverData = onlineValidation.data
        const activationDate = new Date()
        let expiryDate: Date | undefined
        
        if (serverData.license?.expires_at) {
          expiryDate = new Date(serverData.license.expires_at)
        }

        const licenseInfo: LicenseInfo = {
          key: cleanKey,
          type: this.determineLicenseTypeFromServer(serverData),
          activationDate,
          expiryDate,
          hardwareId: this.generateHardwareId(),
          deviceFingerprint: this.generateDeviceFingerprint(),
          maxActivations: serverData.license?.max_activations,
          currentActivations: serverData.license?.current_activations,
          features: this.getFeaturesFromLicenseType(this.determineLicenseTypeFromServer(serverData)),
          isOnlineActivated: true,
          lastVerification: new Date(),
          serverData: serverData.license
        }
        
        return { isValid: true, licenseInfo, isOnline: true }
      }

      // Fallback para validação offline
      console.log('Online validation failed, trying offline validation...')
      const licenseTemplate = this.VALID_LICENSES[cleanKey]
      if (!licenseTemplate) {
        return { isValid: false, error: 'Chave de licença inválida', isOnline: false }
      }
      
      const activationDate = new Date()
      let expiryDate: Date | undefined
      if (licenseTemplate.durationDays) {
        expiryDate = new Date(activationDate)
        expiryDate.setDate(activationDate.getDate() + licenseTemplate.durationDays)
      }

      const licenseInfo: LicenseInfo = {
        key: cleanKey,
        ...(licenseTemplate as any),
        activationDate,
        expiryDate,
        hardwareId: this.generateHardwareId(),
        deviceFingerprint: this.generateDeviceFingerprint(),
        isOnlineActivated: false
      }
      
      return { isValid: true, licenseInfo, isOnline: false }
    } catch (error) {
      console.error('Erro na validação da licença:', error)
      loggingService.error('License validation error', 'LICENSE_SERVICE', { error: error instanceof Error ? error.message : 'Unknown error' })
      return { isValid: false, error: 'Erro inesperado ao validar a licença', isOnline: false }
    }
  }

  private determineLicenseTypeFromServer(serverData: LicenseServerResponse): 'trial' | 'standard' | 'professional' | 'enterprise' {
    // Lógica para determinar o tipo baseado nos dados do servidor
    const maxActivations = serverData.license?.max_activations || 1
    
    if (maxActivations === 1) return 'trial'
    if (maxActivations <= 3) return 'standard'
    if (maxActivations <= 10) return 'professional'
    return 'enterprise'
  }

  private getFeaturesFromLicenseType(type: 'trial' | 'standard' | 'professional' | 'enterprise'): string[] {
    const baseFeatures = ['basic_audio', 'basic_scheduling']
    
    switch (type) {
      case 'trial':
        return [...baseFeatures, 'limited_folders', 'backup_restore']
      case 'standard':
        return [...baseFeatures, 'unlimited_folders', 'backup_restore', 'auto_updates', 'system_tray', 'shortcuts']
      case 'professional':
        return [...baseFeatures, 'unlimited_folders', 'backup_restore', 'auto_updates', 'system_tray', 'shortcuts', 'priority_support', 'network_sync', 'advanced_logging', 'time_sync']
      case 'enterprise':
        return [...baseFeatures, 'unlimited_folders', 'backup_restore', 'auto_updates', 'system_tray', 'shortcuts', 'priority_support', 'network_sync', 'advanced_logging', 'time_sync', 'multi_campus', 'api_access', 'white_label', 'custom_branding']
      default:
        return baseFeatures
    }
  }
  
  /**
   * Ativa uma licença, guardando-a de forma segura após validação online/offline
   * @param key A chave de licença para ativar
   * @param customerInfo Informações do cliente (opcional)
   * @returns objeto com o resultado da ativação
   */
  async activateLicense(key: string, customerInfo?: { name: string; email: string; company?: string }): Promise<{ success: boolean; error?: string; isOnline: boolean }> {
    const validation = await this.validateLicense(key)
    if (!validation.isValid || !validation.licenseInfo) {
      return { success: false, error: validation.error || 'Falha ao validar a licença.', isOnline: validation.isOnline }
    }

    try {
      const licenseToSave: LicenseInfo = {
        ...validation.licenseInfo,
        customerInfo: customerInfo
      }
      
      const licenseData = JSON.stringify(licenseToSave)
      const encryptedData = this.encryptData(licenseData)
      
      writeFileSync(this.getLicenseFilePath(), encryptedData, 'utf8')
      console.log(`✅ License ${licenseToSave.key} activated successfully (${validation.isOnline ? 'online' : 'offline'})!`)
      
      loggingService.info('License activated successfully', 'LICENSE_SERVICE', { 
        key: licenseToSave.key, 
        type: licenseToSave.type,
        isOnline: validation.isOnline,
        customerName: customerInfo?.name
      })
      
      return { success: true, isOnline: validation.isOnline }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      console.error('Failed to activate license:', error)
      loggingService.error('License activation failed', 'LICENSE_SERVICE', { error: message })
      return { success: false, error: `Falha ao guardar o arquivo de licença: ${message}`, isOnline: validation.isOnline }
    }
  }

  /**
   * Desativa a licença atual, removendo o arquivo de licença
   * @returns objeto com o resultado da desativação
   */
  deactivateLicense(): { success: boolean; error?: string } {
    const licensePath = this.getLicenseFilePath()
    const currentLicense = this.getActivatedLicenseInfo()
    
    try {
      if (existsSync(licensePath)) {
        unlinkSync(licensePath)
        console.log('License deactivated successfully.')
        
        if (currentLicense) {
          loggingService.info('License deactivated', 'LICENSE_SERVICE', { 
            key: currentLicense.key, 
            type: currentLicense.type 
          })
        }
        
        return { success: true }
      }
      return { success: false, error: 'Nenhuma licença ativa para desativar.' }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      console.error('Error deactivating license:', error)
      loggingService.error('License deactivation failed', 'LICENSE_SERVICE', { error: message })
      return { success: false, error: `Erro ao remover o arquivo de licença: ${message}` }
    }
  }

  /**
   * Documentação: Obtém as informações da licença ativada.
   * @returns O objeto LicenseInfo ou null se não houver licença.
   */
  getActivatedLicenseInfo(): LicenseInfo | null {
    const licensePath = this.getLicenseFilePath()
    if (!existsSync(licensePath)) {
      return null
    }

    try {
      const encryptedData = readFileSync(licensePath, 'utf8')
      const decryptedData = this.decryptData(encryptedData)
      return JSON.parse(decryptedData) as LicenseInfo
    } catch (error) {
      console.error('Could not read or parse license file:', error)
      return null
    }
  }

  /**
   * Documentação: Obtém apenas a chave da licença ativada.
   * @returns A string da chave da licença ou null.
   */
  getActivatedLicense(): string | null {
    return this.getActivatedLicenseInfo()?.key || null
  }

  /**
   * Obtém informações sobre o período de avaliação (trial) incluindo período de graça
   * @returns O objeto TrialInfo ou null
   */
  getTrialInfo(): TrialInfo | null {
    const trialStartString = database.getSetting('trial_start_date')
    if (!trialStartString) {
      return null
    }

    const startDate = new Date(trialStartString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - startDate.getTime())
    const daysUsed = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    const isExpired = daysUsed > this.TRIAL_DURATION_DAYS
    const totalAllowedDays = this.TRIAL_DURATION_DAYS + this.GRACE_PERIOD_DAYS
    const isInGracePeriod = isExpired && daysUsed <= totalAllowedDays
    const remainingDays = Math.max(0, this.TRIAL_DURATION_DAYS - daysUsed)

    return {
      startDate,
      daysUsed: Math.min(daysUsed, totalAllowedDays),
      maxDays: this.TRIAL_DURATION_DAYS,
      isExpired,
      remainingDays,
      gracePeriodDays: this.GRACE_PERIOD_DAYS,
      isInGracePeriod
    }
  }

  /**
   * Verifica se a licença atual possui uma determinada funcionalidade
   * @param feature A funcionalidade a verificar (ex: 'backup_restore')
   * @returns {boolean} Verdadeiro se a funcionalidade estiver incluída
   */
  hasFeature(feature: string): boolean {
    const licenseInfo = this.getActivatedLicenseInfo()
    if (!licenseInfo) {
      // Durante o trial, permite features básicas
      const trialInfo = this.getTrialInfo()
      if (trialInfo && (!trialInfo.isExpired || trialInfo.isInGracePeriod)) {
        const trialFeatures = this.getFeaturesFromLicenseType('trial')
        return trialFeatures.includes(feature)
      }
      return false
    }
    return licenseInfo.features.includes(feature)
  }

  /**
   * Gera um relatório completo do status da licença
   * @returns Um objeto com todas as informações relevantes da licença
   */
  generateLicenseReport(): {
    isLicensed: boolean
    hardwareId: string
    deviceFingerprint: string
    licenseInfo: LicenseInfo | null
    trialInfo: TrialInfo | null
    appInfo: {
      name: string
      version: string
    }
    systemInfo: {
      platform: string
      arch: string
      hostname: string
    }
  } {
    const licenseInfo = this.getActivatedLicenseInfo()
    const trialInfo = this.getTrialInfo()
    const hardwareId = this.generateHardwareId()
    const deviceFingerprint = this.generateDeviceFingerprint()
    const os = require('os')

    return {
      isLicensed: this.isLicensed(),
      hardwareId,
      deviceFingerprint,
      licenseInfo,
      trialInfo,
      appInfo: {
        name: APP_NAME,
        version: APP_VERSION
      },
      systemInfo: {
        platform: os.platform(),
        arch: os.arch(),
        hostname: os.hostname()
      }
    }
  }

  /**
   * Cleanup - para o timer de verificação periódica
   */
  cleanup(): void {
    if (this.verificationTimer) {
      clearInterval(this.verificationTimer)
      this.verificationTimer = null
    }
  }
}
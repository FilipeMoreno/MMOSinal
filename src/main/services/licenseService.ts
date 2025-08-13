// src/main/services/licenseService.ts

import { database } from '../database/database'
import { app } from 'electron'
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'crypto'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import { loggingService } from './loggingService'

// Documentação: Define a estrutura de dados para uma licença ativada.
interface LicenseInfo {
  key: string
  type: 'trial' | 'standard' | 'professional' | 'enterprise'
  expiryDate?: Date
  activationDate: Date
  hardwareId?: string
  maxActivations?: number
  currentActivations?: number
  features: string[]
  customerInfo?: {
    name: string
    email: string
    company?: string
  }
}

// Documentação: Define a estrutura de dados para as informações do período de avaliação.
interface TrialInfo {
  startDate: Date
  daysUsed: number
  maxDays: number
  isExpired: boolean
}

export class LicenseService {
  private readonly ENCRYPTION_KEY = 'MMOSinal-License-Key-2024'
  private readonly TRIAL_DURATION_DAYS = 15
  private readonly HARDWARE_ID_ALGORITHM = 'sha256'

  // Documentação: Um "banco de dados" local de licenças válidas.
  // Numa aplicação real, isto seria verificado num servidor online.
  private VALID_LICENSES: Record<
    string,
    Omit<LicenseInfo, 'key' | 'activationDate' | 'expiryDate'> & { durationDays?: number }
  > = {
    // Licenças Trial (15 dias)
    'TRIAL-MMO-2024-0001': {
      type: 'trial',
      durationDays: 15,
      maxActivations: 1,
      features: ['basic_audio', 'basic_scheduling', 'limited_folders']
    },
    'TRIAL-MMO-2024-0002': {
      type: 'trial',
      durationDays: 15,
      maxActivations: 1,
      features: ['basic_audio', 'basic_scheduling', 'limited_folders']
    },

    // Licenças Standard (1 ano)
    'STD-MMO-2024-A1B2C3': {
      type: 'standard',
      durationDays: 365,
      maxActivations: 2,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates'
      ]
    },
    'STD-MMO-2024-D4E5F6': {
      type: 'standard',
      durationDays: 365,
      maxActivations: 2,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates'
      ]
    },

    // Licenças Professional (2 anos)
    'PRO-MMO-2024-G7H8I9': {
      type: 'professional',
      durationDays: 730,
      maxActivations: 5,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'priority_support',
        'network_sync'
      ]
    },
    'PRO-MMO-2024-J0K1L2': {
      type: 'professional',
      durationDays: 730,
      maxActivations: 5,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'priority_support',
        'network_sync'
      ]
    },

    // Licenças Enterprise (permanente)
    'ENT-MMO-2024-M3N4O5': {
      type: 'enterprise',
      maxActivations: 50,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'priority_support',
        'network_sync',
        'multi_campus',
        'api_access',
        'white_label'
      ]
    },
    'ENT-MMO-2024-P6Q7R8': {
      type: 'enterprise',
      maxActivations: 50,
      features: [
        'full_audio',
        'advanced_scheduling',
        'unlimited_folders',
        'backup_restore',
        'auto_updates',
        'priority_support',
        'network_sync',
        'multi_campus',
        'api_access',
        'white_label'
      ]
    }
  }

  constructor() {
    console.log('🔐 Advanced License Service initialized')
    this.initializeTrial()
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

  private encryptData(data: string): string {
    try {
      const key = Buffer.alloc(24, this.ENCRYPTION_KEY)
      const iv = randomBytes(16)
      const cipher = createCipheriv('aes-192-cbc', key, iv)
      let encrypted = cipher.update(data, 'utf8', 'hex')
      encrypted += cipher.final('hex')
      return iv.toString('hex') + ':' + encrypted
    } catch (error) {
      console.error('Encryption error:', error)
      return data
    }
  }

  private decryptData(encryptedData: string): string {
    try {
      const [ivHex, encrypted] = encryptedData.split(':')
      const iv = Buffer.from(ivHex, 'hex')
      const key = Buffer.alloc(24, this.ENCRYPTION_KEY)
      const decipher = createDecipheriv('aes-192-cbc', key, iv)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    } catch (error) {
      console.error('Decryption error:', error)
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
      console.log('🎯 Trial period started')
    }
  }

  // --- MÉTODOS PÚBLICOS (ADICIONADOS) ---

  /**
   * Documentação: Verifica se existe uma licença ativa e válida.
   * @returns {boolean} Verdadeiro se a licença for válida, falso caso contrário.
   */
  isLicensed(): boolean {
    const licenseInfo = this.getActivatedLicenseInfo()
    
    // Se tem licença ativada, verifica se é válida
    if (licenseInfo) {
      // Verifica se a licença expirou
      if (licenseInfo.expiryDate && new Date() > new Date(licenseInfo.expiryDate)) {
        console.warn('License has expired.')
        return false
      }

      // Verifica se o Hardware ID corresponde
      if (licenseInfo.hardwareId && licenseInfo.hardwareId !== this.generateHardwareId()) {
        console.error('Hardware ID mismatch. License is invalid for this machine.')
        return false
      }

      loggingService.info(`Valid license found: ${licenseInfo.key} (${licenseInfo.type})`, 'LICENSE_SERVICE')
      return true
    }
    
    // Se não tem licença, verifica se ainda está no período trial
    const trialInfo = this.getTrialInfo()
    if (trialInfo && !trialInfo.isExpired) {
      console.log(`🎯 Trial period active: ${trialInfo.maxDays - trialInfo.daysUsed} days remaining`)
      return true
    }
    
    console.log('❌ No valid license or trial expired')
    return false
  }

  /**
   * Documentação: Valida uma chave de licença contra as chaves pré-definidas.
   * @param licenseKey A chave de licença a ser validada.
   * @returns objeto com informações de validação.
   */
  validateLicense(licenseKey: string): {
    isValid: boolean
    error?: string
    licenseInfo?: LicenseInfo
  } {
    try {
      const cleanKey = licenseKey.trim().toUpperCase()

      if (!cleanKey) {
        return { isValid: false, error: 'Chave de licença vazia' }
      }

      const licenseTemplate = this.VALID_LICENSES[cleanKey]
      if (!licenseTemplate) {
        return { isValid: false, error: 'Chave de licença inválida' }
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
        expiryDate
      }
      
      return { isValid: true, licenseInfo }
    } catch (error) {
      console.error('Erro na validação da licença:', error)
      return { isValid: false, error: 'Erro inesperado ao validar a licença' }
    }
  }
  
  /**
   * Documentação: Ativa uma licença, guardando-a de forma segura.
   * @param key A chave de licença para ativar.
   * @param customerInfo Informações do cliente (opcional).
   * @returns objeto com o resultado da ativação.
   */
  async activateLicense(key: string, customerInfo?: { name: string; email: string; company?: string }): Promise<{ success: boolean; error?: string }> {
    const validation = this.validateLicense(key)
    if (!validation.isValid || !validation.licenseInfo) {
      return { success: false, error: validation.error || 'Falha ao validar a licença.' }
    }

    try {
      const licenseToSave: LicenseInfo = {
        ...validation.licenseInfo,
        hardwareId: this.generateHardwareId(),
        customerInfo: customerInfo
      }
      
      const licenseData = JSON.stringify(licenseToSave)
      const encryptedData = this.encryptData(licenseData)
      
      writeFileSync(this.getLicenseFilePath(), encryptedData, 'utf8')
      console.log(`✅ License ${licenseToSave.key} activated successfully!`)
      
      return { success: true }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      console.error('Failed to activate license:', error)
      return { success: false, error: `Falha ao guardar o arquivo de licença: ${message}` }
    }
  }

  /**
   * Documentação: Desativa a licença atual, removendo o arquivo de licença.
   * @returns objeto com o resultado da desativação.
   */
  deactivateLicense(): { success: boolean; error?: string } {
    const licensePath = this.getLicenseFilePath()
    try {
      if (existsSync(licensePath)) {
        unlinkSync(licensePath)
        console.log('License deactivated successfully.')
        return { success: true }
      }
      return { success: false, error: 'Nenhuma licença ativa para desativar.' }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      console.error('Error deactivating license:', error)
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
   * Documentação: Obtém informações sobre o período de avaliação (trial).
   * @returns O objeto TrialInfo ou null.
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

    return {
      startDate,
      daysUsed: Math.min(daysUsed, this.TRIAL_DURATION_DAYS),
      maxDays: this.TRIAL_DURATION_DAYS,
      isExpired
    }
  }

  /**
   * Documentação: Verifica se a licença atual possui uma determinada funcionalidade.
   * @param feature A funcionalidade a verificar (ex: 'backup_restore').
   * @returns {boolean} Verdadeiro se a funcionalidade estiver incluída.
   */
  hasFeature(feature: string): boolean {
    const licenseInfo = this.getActivatedLicenseInfo()
    if (!licenseInfo) {
      // Licenças trial podem ter features padrão
      const trialFeatures = this.VALID_LICENSES['TRIAL-MMO-2024-0001'].features
      return trialFeatures.includes(feature)
    }
    return licenseInfo.features.includes(feature)
  }

  /**
   * Documentação: Gera um relatório completo do status da licença.
   * @returns Um objeto com todas as informações relevantes da licença.
   */
  generateLicenseReport(): object {
    const licenseInfo = this.getActivatedLicenseInfo()
    const trialInfo = this.getTrialInfo()
    const hardwareId = this.generateHardwareId()

    return {
      isLicensed: this.isLicensed(),
      hardwareId,
      licenseInfo,
      trialInfo
    }
  }
}
// src/renderer/hooks/useLicenseFeatures.ts
// Hook para gerenciar acesso a funcionalidades baseado na licença

import { useState, useEffect, useCallback } from 'react'

interface FeatureAccessInfo {
  hasAccess: boolean
  isLicensed: boolean
  reason: 'allowed' | 'trial_limited' | 'trial_expired' | 'license_limited'
  licenseType: string | null
  upgradeRequired: boolean
}

interface LicenseRestrictions {
  maxFolders: number
  maxSchedules: number
  maxBackups: number
  advancedFeatures: boolean
  networkSync: boolean
  prioritySupport: boolean
}

export function useLicenseFeatures() {
  const [restrictions, setRestrictions] = useState<LicenseRestrictions | null>(null)
  const [isLicensed, setIsLicensed] = useState<boolean>(false)
  const [licenseStatus, setLicenseStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadLicenseInfo = useCallback(async () => {
    if (!window.electronAPI?.license) {
      setLoading(false)
      return
    }

    try {
      const [status, licenseRestrictions] = await Promise.all([
        window.electronAPI.license.getStatus(),
        window.electronAPI.licenseGetRestrictions()
      ])

      setLicenseStatus(status)
      setIsLicensed(status?.licensed || false)
      setRestrictions(licenseRestrictions)
    } catch (error) {
      console.error('Error loading license info:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadLicenseInfo()
  }, [loadLicenseInfo])

  const checkFeatureAccess = useCallback(async (feature: string): Promise<FeatureAccessInfo> => {
    if (!window.electronAPI?.licenseCheckFeatureAccess) {
      return {
        hasAccess: false,
        isLicensed: false,
        reason: 'trial_expired',
        licenseType: null,
        upgradeRequired: false
      }
    }

    try {
      return await window.electronAPI.licenseCheckFeatureAccess(feature)
    } catch (error) {
      console.error('Error checking feature access:', error)
      return {
        hasAccess: false,
        isLicensed: false,
        reason: 'trial_expired',
        licenseType: null,
        upgradeRequired: false
      }
    }
  }, [])

  const hasFeature = useCallback(async (feature: string): Promise<boolean> => {
    if (!window.electronAPI?.license?.hasFeature) {
      return false
    }

    try {
      return await window.electronAPI.license.hasFeature(feature)
    } catch (error) {
      console.error('Error checking feature:', error)
      return false
    }
  }, [])

  const isAdvancedFeaturesAvailable = useCallback(async (): Promise<boolean> => {
    if (!window.electronAPI?.licenseIsAdvancedFeaturesAvailable) {
      return false
    }

    try {
      return await window.electronAPI.licenseIsAdvancedFeaturesAvailable()
    } catch (error) {
      console.error('Error checking advanced features:', error)
      return false
    }
  }, [])

  // Helper functions for common feature checks
  const canCreateFolder = useCallback(async (currentCount: number): Promise<boolean> => {
    if (!restrictions) return false
    if (restrictions.maxFolders === -1) return true // unlimited
    return currentCount < restrictions.maxFolders
  }, [restrictions])

  const canCreateSchedule = useCallback(async (currentCount: number): Promise<boolean> => {
    if (!restrictions) return false
    if (restrictions.maxSchedules === -1) return true // unlimited
    return currentCount < restrictions.maxSchedules
  }, [restrictions])

  const canCreateBackup = useCallback(async (currentCount: number): Promise<boolean> => {
    if (!restrictions) return false
    if (restrictions.maxBackups === -1) return true // unlimited
    return currentCount < restrictions.maxBackups
  }, [restrictions])

  const getFeatureRestrictionMessage = useCallback((feature: string): string => {
    if (!restrictions || !licenseStatus) return 'Funcionalidade não disponível'

    if (!isLicensed) {
      const trialInfo = licenseStatus.trialInfo
      if (trialInfo?.isExpired) {
        if (trialInfo.isInGracePeriod) {
          return 'Trial expirado - período de graça ativo. Ative uma licença para continuar.'
        }
        return 'Trial expirado. Ative uma licença para acessar esta funcionalidade.'
      }
      return 'Funcionalidade limitada no período de demonstração. Ative uma licença para acesso completo.'
    }

    // Licensed but feature not available
    switch (feature) {
      case 'network_sync':
        return 'Sincronização de rede disponível apenas nas licenças Professional e Enterprise.'
      case 'priority_support':
        return 'Suporte prioritário disponível apenas nas licenças Professional e Enterprise.'
      case 'advanced_logging':
        return 'Log avançado disponível apenas nas licenças Professional e Enterprise.'
      case 'multi_campus':
        return 'Multi-campus disponível apenas na licença Enterprise.'
      case 'api_access':
        return 'Acesso à API disponível apenas na licença Enterprise.'
      case 'white_label':
        return 'White label disponível apenas na licença Enterprise.'
      default:
        return 'Esta funcionalidade requer uma licença mais avançada.'
    }
  }, [restrictions, licenseStatus, isLicensed])

  return {
    // State
    loading,
    isLicensed,
    licenseStatus,
    restrictions,

    // Functions
    loadLicenseInfo,
    checkFeatureAccess,
    hasFeature,
    isAdvancedFeaturesAvailable,

    // Helper functions
    canCreateFolder,
    canCreateSchedule,
    canCreateBackup,
    getFeatureRestrictionMessage
  }
}
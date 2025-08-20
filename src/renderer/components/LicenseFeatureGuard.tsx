// src/renderer/components/LicenseFeatureGuard.tsx
// Componente para proteger funcionalidades baseado na licença

import React from 'react'
import { AlertTriangle, Lock, Crown, Zap } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { useLicenseFeatures } from '../hooks/useLicenseFeatures'

interface LicenseFeatureGuardProps {
  feature: string
  children: React.ReactNode
  fallback?: React.ReactNode
  showUpgrade?: boolean
  upgradeMessage?: string
}

export function LicenseFeatureGuard({ 
  feature, 
  children, 
  fallback,
  showUpgrade = true,
  upgradeMessage
}: LicenseFeatureGuardProps) {
  const { loading, isLicensed, getFeatureRestrictionMessage } = useLicenseFeatures()
  const [hasAccess, setHasAccess] = React.useState<boolean>(false)
  const [featureInfo, setFeatureInfo] = React.useState<any>(null)

  React.useEffect(() => {
    const checkAccess = async () => {
      if (!window.electronAPI?.licenseCheckFeatureAccess) {
        setHasAccess(false)
        return
      }

      try {
        const info = await window.electronAPI.licenseCheckFeatureAccess(feature)
        setFeatureInfo(info)
        setHasAccess(info.hasAccess)
      } catch (error) {
        console.error('Error checking feature access:', error)
        setHasAccess(false)
      }
    }

    if (!loading) {
      checkAccess()
    }
  }, [feature, loading])

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
      </div>
    )
  }

  if (hasAccess) {
    return <>{children}</>
  }

  // Custom fallback
  if (fallback) {
    return <>{fallback}</>
  }

  // Default restriction message
  if (!showUpgrade) {
    return null
  }

  const getUpgradeCard = () => {
    const message = upgradeMessage || getFeatureRestrictionMessage(feature)
    
    return (
      <Card className="border-dashed border-2 border-gray-300">
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center space-y-3 max-w-sm">
            <div className="flex justify-center">
              {featureInfo?.reason === 'trial_expired' ? (
                <AlertTriangle className="h-12 w-12 text-orange-500" />
              ) : featureInfo?.reason === 'trial_limited' ? (
                <Lock className="h-12 w-12 text-blue-500" />
              ) : (
                <Crown className="h-12 w-12 text-purple-500" />
              )}
            </div>
            
            <div>
              <h3 className="font-semibold text-lg mb-2">
                {featureInfo?.reason === 'trial_expired' 
                  ? 'Trial Expirado' 
                  : featureInfo?.reason === 'trial_limited'
                  ? 'Funcionalidade Premium'
                  : 'Upgrade Necessário'
                }
              </h3>
              <p className="text-muted-foreground text-sm">
                {message}
              </p>
            </div>

            {featureInfo?.licenseType && (
              <Badge variant="outline" className="mt-2">
                Licença atual: {featureInfo.licenseType}
              </Badge>
            )}

            <Button 
              size="sm" 
              className="mt-4"
              onClick={() => {
                // Navigate to license management
                if (window.electronAPI?.navigation?.navigateToTab) {
                  window.electronAPI.navigation.navigateToTab('settings')
                }
              }}
            >
              <Zap className="h-4 w-4 mr-2" />
              {featureInfo?.reason === 'trial_expired' ? 'Ativar Licença' : 'Fazer Upgrade'}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return getUpgradeCard()
}

// Hook para usar o guard programaticamente
export function useLicenseGuard(feature: string) {
  const { loading } = useLicenseFeatures()
  const [hasAccess, setHasAccess] = React.useState<boolean>(false)
  const [featureInfo, setFeatureInfo] = React.useState<any>(null)

  React.useEffect(() => {
    const checkAccess = async () => {
      if (!window.electronAPI?.licenseCheckFeatureAccess) {
        setHasAccess(false)
        return
      }

      try {
        const info = await window.electronAPI.licenseCheckFeatureAccess(feature)
        setFeatureInfo(info)
        setHasAccess(info.hasAccess)
      } catch (error) {
        console.error('Error checking feature access:', error)
        setHasAccess(false)
      }
    }

    if (!loading) {
      checkAccess()
    }
  }, [feature, loading])

  return {
    hasAccess,
    featureInfo,
    loading
  }
}

// Componente simples para mostrar badge de funcionalidade premium
interface FeatureBadgeProps {
  feature: string
  children?: React.ReactNode
}

export function FeatureBadge({ feature, children }: FeatureBadgeProps) {
  const { hasAccess, loading } = useLicenseGuard(feature)

  if (loading || hasAccess) {
    return <>{children}</>
  }

  return (
    <div className="relative">
      {children}
      <Badge 
        variant="secondary" 
        className="absolute -top-2 -right-2 text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0"
      >
        <Crown className="h-3 w-3 mr-1" />
        Premium
      </Badge>
    </div>
  )
}

// Componente para mostrar limitações de quantidade
interface LimitIndicatorProps {
  current: number
  max: number
  feature: string
  className?: string
}

export function LimitIndicator({ current, max, feature, className = "" }: LimitIndicatorProps) {
  if (max === -1) return null // unlimited

  const percentage = (current / max) * 100
  const isNearLimit = percentage >= 80
  const isAtLimit = current >= max

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex justify-between items-center text-sm">
        <span className="text-muted-foreground">
          {current} / {max === -1 ? '∞' : max}
        </span>
        <Badge 
          variant={isAtLimit ? 'destructive' : isNearLimit ? 'default' : 'secondary'}
          className="text-xs"
        >
          {isAtLimit ? 'Limite atingido' : isNearLimit ? 'Próximo ao limite' : 'OK'}
        </Badge>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className={`h-2 rounded-full transition-all duration-300 ${
            isAtLimit ? 'bg-red-500' : isNearLimit ? 'bg-yellow-500' : 'bg-green-500'
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      
      {isAtLimit && (
        <p className="text-xs text-muted-foreground">
          Faça upgrade da sua licença para aumentar este limite.
        </p>
      )}
    </div>
  )
}
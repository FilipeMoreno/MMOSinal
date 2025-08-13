import React from 'react'

export interface EmergencyState {
  isActive: boolean
  activeType?: {
    id: string
    name: string
    description: string
    color: string
  }
  startTime?: Date
  duration: number
  volume: number
}

interface EmergencyStateContextType {
  emergencyState: EmergencyState
  setEmergencyState: (state: EmergencyState) => void
  isEmergencyActive: () => boolean
  getEmergencyDuration: () => number
  activateEmergency: (type: { id: string, name: string, description: string, color: string }) => void
  deactivateEmergency: () => void
}

const EmergencyStateContext = React.createContext<EmergencyStateContextType | null>(null)

export function EmergencyStateProvider({ children }: { children: React.ReactNode }) {
  const [emergencyState, setEmergencyState] = React.useState<EmergencyState>({
    isActive: false,
    duration: 0,
    volume: 100
  })

  // Timer for duration
  React.useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    
    if (emergencyState.isActive && emergencyState.startTime) {
      interval = setInterval(() => {
        const now = new Date()
        const duration = Math.floor((now.getTime() - emergencyState.startTime!.getTime()) / 1000)
        setEmergencyState(prev => ({ ...prev, duration }))
      }, 1000)
    }
    
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [emergencyState.isActive, emergencyState.startTime])

  // Persist emergency state in localStorage
  React.useEffect(() => {
    if (emergencyState.isActive && emergencyState.activeType) {
      localStorage.setItem('mmosinal_emergency_state', JSON.stringify({
        ...emergencyState,
        startTime: emergencyState.startTime?.toISOString()
      }))
    } else {
      localStorage.removeItem('mmosinal_emergency_state')
    }
  }, [emergencyState])

  // Restore emergency state on load
  React.useEffect(() => {
    const savedState = localStorage.getItem('mmosinal_emergency_state')
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState)
        setEmergencyState({
          ...parsed,
          startTime: parsed.startTime ? new Date(parsed.startTime) : undefined
        })
      } catch (error) {
        console.error('Error restoring emergency state:', error)
        localStorage.removeItem('mmosinal_emergency_state')
      }
    }
  }, [])

  const isEmergencyActive = React.useCallback(() => {
    return emergencyState.isActive
  }, [emergencyState.isActive])

  const getEmergencyDuration = React.useCallback(() => {
    return emergencyState.duration
  }, [emergencyState.duration])

  const activateEmergency = React.useCallback((type: { id: string, name: string, description: string, color: string }) => {
    setEmergencyState({
      isActive: true,
      activeType: type,
      startTime: new Date(),
      duration: 0,
      volume: 100
    })
  }, [])

  const deactivateEmergency = React.useCallback(() => {
    setEmergencyState({
      isActive: false,
      activeType: undefined,
      startTime: undefined,
      duration: 0,
      volume: 100
    })
  }, [])

  const contextValue = React.useMemo(() => ({
    emergencyState,
    setEmergencyState,
    isEmergencyActive,
    getEmergencyDuration,
    activateEmergency,
    deactivateEmergency
  }), [emergencyState, isEmergencyActive, getEmergencyDuration, activateEmergency, deactivateEmergency])

  return (
    <EmergencyStateContext.Provider value={contextValue}>
      {children}
    </EmergencyStateContext.Provider>
  )
}

export function useEmergencyState() {
  const context = React.useContext(EmergencyStateContext)
  if (!context) {
    throw new Error('useEmergencyState must be used within EmergencyStateProvider')
  }
  return context
}
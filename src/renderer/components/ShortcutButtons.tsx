import React from 'react'
import { Bell, Music, Flame, Users, Volume2, Keyboard, GripVertical } from 'lucide-react'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import type { Shortcut, MusicFolder } from '@/shared/types'

interface ShortcutButtonsProps {
  shortcuts: Shortcut[]
  onShortcutClick: (shortcut: Shortcut) => void
  emergencyButton?: React.ReactNode
  onOpenDialog?: (dialogType: string, shortcut: Shortcut) => void
  onReorderShortcuts?: (reorderedShortcuts: Shortcut[]) => void
  isDraggable?: boolean
}

const FOLDER_ICONS: Record<MusicFolder, React.ReactNode> = {
  sinal: <Bell className="h-6 w-6" />,
  oracao: <span className="text-lg">🙏</span>,
  hinos: <span className="text-lg">🎵</span>,
  entrada: <Users className="h-6 w-6" />,
  especiais: <span className="text-lg">⭐</span>,
  emergencia: <Flame className="h-6 w-6" />
}

const FALLBACK_SHORTCUTS = [
  {
    id: 'manual-signal',
    name: 'Sinal Manual',
    description: 'Toca sinal manualmente',
    key_combination: 'F4',
    folder: 'sinal' as MusicFolder,
    display_order: 4,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'hino-nacional',
    name: 'Hino Nacional',
    description: 'Toca o hino nacional brasileiro',
    key_combination: 'F1',
    folder: 'hinos' as MusicFolder,
    display_order: 1,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'hino-colegio',
    name: 'Hino do Colégio',
    description: 'Toca o hino do colégio',
    key_combination: 'F2',
    folder: 'hinos' as MusicFolder,
    display_order: 2,
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'fundo-oracao',
    name: 'Fundo Oração',
    description: 'Inicia música de fundo para oração',
    key_combination: 'F3',
    folder: 'oracao' as MusicFolder,
    display_order: 3,
    is_active: true,
    created_at: new Date().toISOString()
  }
]

export function ShortcutButtons({ 
  shortcuts, 
  onShortcutClick, 
  emergencyButton, 
  onOpenDialog,
  onReorderShortcuts,
  isDraggable = false
}: ShortcutButtonsProps) {
  // Use fallback shortcuts if none are configured
  const displayShortcuts = shortcuts.length > 0 ? shortcuts : FALLBACK_SHORTCUTS
  
  // Drag and drop state
  const [draggedShortcut, setDraggedShortcut] = React.useState<Shortcut | null>(null)
  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null)

  const getShortcutIcon = (shortcut: Shortcut) => {
    if (shortcut.folder && FOLDER_ICONS[shortcut.folder]) {
      return FOLDER_ICONS[shortcut.folder]
    }
    return <Keyboard className="h-6 w-6" />
  }

  const handleShortcutClick = (shortcut: Shortcut) => {
    // If onOpenDialog is provided, check if shortcut needs dynamic dialog
    if (onOpenDialog && shortcut.folder) {
      // Use dynamic dialog for shortcuts without specific songs
      if (!shortcut.song_id) {
        onOpenDialog('dynamicShortcut', shortcut)
        return
      }
      
      // Map folder to dialog type for specific songs
      let dialogType = ''
      switch (shortcut.folder) {
        case 'sinal':
          dialogType = 'sinalManual'
          break
        case 'hinos':
          // Determine if it's national or school hymn based on name
          if (shortcut.name.toLowerCase().includes('nacional')) {
            dialogType = 'hinoNacional'
          } else if (shortcut.name.toLowerCase().includes('colégio') || shortcut.name.toLowerCase().includes('colegio')) {
            dialogType = 'hinoColegio'
          } else {
            dialogType = 'hinoNacional' // Default to national
          }
          break
        case 'oracao':
          dialogType = 'fundoOracao'
          break
        default:
          dialogType = 'sinalManual' // Fallback
      }
      
      onOpenDialog(dialogType, shortcut)
    } else {
      // Fallback to direct playback
      handleDirectPlayback(shortcut)
    }
    
    // Always call the click callback
    onShortcutClick(shortcut)
  }

  const handleDirectPlayback = async (shortcut: Shortcut) => {
    try {
      if (!window.electronAPI?.audio || !shortcut.folder) return

      if (shortcut.song_id) {
        // Toca música específica
        const songs = await window.electronAPI.database.getSongsByFolder(shortcut.folder)
        const song = songs.find((s: any) => s.id === shortcut.song_id)
        if (song) {
          await window.electronAPI.audio.playSong(song)
        }
      } else {
        // Toca da pasta
        await window.electronAPI.audio.playFromFolder(shortcut.folder)
      }
    } catch (error) {
      console.error('Error executing shortcut:', error)
    }
  }

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, shortcut: Shortcut, index: number) => {
    if (!isDraggable) return
    
    console.log('Drag start:', shortcut.name, 'index:', index)
    setDraggedShortcut(shortcut)
    
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', shortcut.id)
    e.dataTransfer.setData('application/json', JSON.stringify({ shortcut, index }))
    
    // Add visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5'
    }
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    if (!isDraggable) return
    
    e.preventDefault()
    e.stopPropagation()
    
    e.dataTransfer.dropEffect = 'move'
    
    // Only update if different index
    if (dragOverIndex !== index) {
      setDragOverIndex(index)
    }
  }

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    if (!isDraggable) return
    e.preventDefault()
    setDragOverIndex(index)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isDraggable) return
    
    // Only clear if leaving the container completely
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX
    const y = e.clientY
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setDragOverIndex(null)
    }
  }

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    if (!isDraggable || !onReorderShortcuts) return
    
    e.preventDefault()
    e.stopPropagation()
    
    console.log('Drop at index:', dropIndex)
    
    const draggedData = e.dataTransfer.getData('application/json')
    if (!draggedData) return
    
    try {
      const { shortcut: draggedShortcut, index: draggedIndex } = JSON.parse(draggedData)
      
      console.log('Dragged from:', draggedIndex, 'to:', dropIndex)
      
      if (draggedIndex === dropIndex) {
        setDraggedShortcut(null)
        setDragOverIndex(null)
        return
      }

      // Create new order
      const reorderedShortcuts = [...displayShortcuts]
      const [draggedItem] = reorderedShortcuts.splice(draggedIndex, 1)
      reorderedShortcuts.splice(dropIndex, 0, draggedItem)

      // Update display_order values
      const updatedShortcuts = reorderedShortcuts.map((shortcut, index) => ({
        ...shortcut,
        display_order: index + 1
      }))

      console.log('New order:', updatedShortcuts.map(s => `${s.name}:${s.display_order}`))

      // Update database
      const shortcutOrders = updatedShortcuts.map(s => ({
        id: s.id,
        display_order: s.display_order
      }))
      
      await window.electronAPI.database.reorderShortcuts(shortcutOrders)
      onReorderShortcuts(updatedShortcuts)
      
      console.log('Reorder successful')
      
    } catch (error) {
      console.error('Error reordering shortcuts:', error)
    } finally {
      setDraggedShortcut(null)
      setDragOverIndex(null)
    }
  }

  const handleDragEnd = (e: React.DragEvent) => {
    if (!isDraggable) return
    
    // Reset visual feedback
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1'
    }
    
    setDraggedShortcut(null)
    setDragOverIndex(null)
    
    console.log('Drag end')
  }

  // Calculate how many shortcuts to show (reserve space for emergency button)
  const maxShortcuts = emergencyButton ? 9 : 10
  const shortcutsToShow = displayShortcuts.slice(0, maxShortcuts)
  const needsConfigButton = displayShortcuts.length < 4 && !emergencyButton

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {shortcutsToShow.map((shortcut, index) => (
        <Button 
          key={shortcut.id}
          variant="outline" 
          className={`h-20 flex flex-col gap-2 relative transition-all duration-200 ${
            isDraggable ? 'cursor-grab active:cursor-grabbing' : ''
          } ${
            dragOverIndex === index ? 'border-primary border-2 scale-105 bg-primary/5' : ''
          } ${
            draggedShortcut?.id === shortcut.id ? 'opacity-50 scale-95' : ''
          }`}
          onClick={(e) => {
            // Prevent click when dragging
            if (draggedShortcut) {
              e.preventDefault()
              return
            }
            handleShortcutClick(shortcut)
          }}
          disabled={!shortcut.is_active}
          draggable={isDraggable && shortcut.is_active}
          onDragStart={(e) => handleDragStart(e, shortcut, index)}
          onDragOver={(e) => handleDragOver(e, index)}
          onDragEnter={(e) => handleDragEnter(e, index)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, index)}
          onDragEnd={handleDragEnd}
        >
          {isDraggable && (
            <GripVertical className="h-3 w-3 absolute top-1 left-1 text-muted-foreground opacity-50" />
          )}
          
          {getShortcutIcon(shortcut)}
          <span className="text-center text-sm leading-tight">{shortcut.name}</span>
          
          {/* Key combination badge */}
          <Badge 
            variant="secondary" 
            className="absolute top-1 right-1 text-xs px-1 py-0.5 font-mono"
          >
            {shortcut.key_combination}
          </Badge>
          
          {/* Inactive overlay */}
          {!shortcut.is_active && (
            <div className="absolute inset-0 bg-muted/50 rounded-md flex items-center justify-center">
              <span className="text-xs text-muted-foreground">Inativo</span>
            </div>
          )}
        </Button>
      ))}
      
      {/* Show config button if few shortcuts and no emergency button */}
      {needsConfigButton && (
        <Button 
          variant="outline" 
          className="h-20 flex flex-col gap-2 border-dashed"
          onClick={() => {
            // Navigate to shortcuts config
            if (window.electronAPI?.navigation) {
              window.electronAPI.navigation.showShortcutsConfig?.()
            }
          }}
        >
          <Keyboard className="h-6 w-6 text-muted-foreground" />
          <span className="text-center text-sm leading-tight text-muted-foreground">
            Configurar Atalhos
          </span>
        </Button>
      )}
      
      {/* Emergency button always at the end */}
      {emergencyButton && (
        <div className="h-20">
          {emergencyButton}
        </div>
      )}
    </div>
  )
}
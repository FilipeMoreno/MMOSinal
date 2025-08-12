import React from 'react'
import type { Song, MusicFolder } from '@/shared/types'

interface FolderSongs {
  [key: string]: Song[]
}

interface MusicSelectionContextValue {
  // Data
  folderSongs: FolderSongs
  customFolders: Record<string, string>
  selectedSongs: Song[]
  activeFolder: MusicFolder
  loading: boolean
  
  // Actions
  loadAllSongs: () => Promise<void>
  toggleSongSelection: (song: Song) => void
  selectAllInFolder: (folder: string) => void
  clearSelection: () => void
  setActiveFolder: (folder: MusicFolder) => void
  
  // Utilities
  isSongSelected: (song: Song) => boolean
  getFolderLabel: (folder: string) => string
  getAvailableFolders: () => string[]
  isAllSelected: (folder: string) => boolean
}

const MusicSelectionContext = React.createContext<MusicSelectionContextValue | null>(null)

const folderLabels: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais'
}

interface MusicSelectionProviderProps {
  children: React.ReactNode
  initialFolder?: MusicFolder
}

export function MusicSelectionProvider({ children, initialFolder = 'sinal' }: MusicSelectionProviderProps) {
  const [folderSongs, setFolderSongs] = React.useState<FolderSongs>({})
  const [customFolders, setCustomFolders] = React.useState<Record<string, string>>({})
  const [selectedSongs, setSelectedSongs] = React.useState<Song[]>([])
  const [activeFolder, setActiveFolder] = React.useState<MusicFolder>(initialFolder)
  const [loading, setLoading] = React.useState(false)

  const loadAllSongs = async () => {
    if (!window.electronAPI) return

    try {
      setLoading(true)

      // Load default folders
      const folders: MusicFolder[] = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      const folderPromises = folders.map(async (folder) => {
        const songs = await window.electronAPI.database.getSongsByFolder(folder)
        return { folder, songs }
      })

      const results = await Promise.all(folderPromises)
      const newFolderSongs: FolderSongs = {}

      results.forEach(({ folder, songs }) => {
        newFolderSongs[folder] = songs
      })

      // Load custom folders
      const allFolders = await window.electronAPI.fs.getAllMusicFolders()
      const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
      
      const customFolderNames = Object.keys(allFolders).filter(f => !defaultFolders.includes(f))
      
      for (const folderName of customFolderNames) {
        const songs = await window.electronAPI.database.getSongsByFolder(folderName as MusicFolder)
        newFolderSongs[folderName] = songs
      }

      setFolderSongs(newFolderSongs)
      setCustomFolders(allFolders)
    } catch (error) {
      console.error('Error loading songs:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleSongSelection = (song: Song) => {
    setSelectedSongs(prev => {
      const isSelected = prev.some(s => s.id === song.id)
      if (isSelected) {
        return prev.filter(s => s.id !== song.id)
      } else {
        return [...prev, song]
      }
    })
  }

  const isSongSelected = (song: Song): boolean => {
    return selectedSongs.some(s => s.id === song.id)
  }

  const isAllSelected = (folder: string): boolean => {
    const songs = folderSongs[folder] || []
    return songs.length > 0 && songs.every(song => isSongSelected(song))
  }

  const selectAllInFolder = (folder: string) => {
    const songs = folderSongs[folder] || []
    const allSelected = isAllSelected(folder)
    
    if (allSelected) {
      // Deselect all songs from this folder
      const songsToRemove = songs.map(s => s.id)
      setSelectedSongs(prev => prev.filter(s => !songsToRemove.includes(s.id)))
    } else {
      // Select all songs from this folder that aren't already selected
      const songsToAdd = songs.filter(song => !isSongSelected(song))
      setSelectedSongs(prev => [...prev, ...songsToAdd])
    }
  }

  const clearSelection = () => {
    setSelectedSongs([])
  }

  const getFolderLabel = (folder: string): string => {
    return folderLabels[folder as MusicFolder] || customFolders[folder] || folder
  }

  const getAvailableFolders = (): string[] => {
    return Object.keys(folderSongs).filter(folder => folderSongs[folder].length > 0)
  }

  const contextValue: MusicSelectionContextValue = {
    folderSongs,
    customFolders,
    selectedSongs,
    activeFolder,
    loading,
    loadAllSongs,
    toggleSongSelection,
    selectAllInFolder,
    clearSelection,
    setActiveFolder,
    isSongSelected,
    getFolderLabel,
    getAvailableFolders,
    isAllSelected
  }

  return (
    <MusicSelectionContext.Provider value={contextValue}>
      {children}
    </MusicSelectionContext.Provider>
  )
}

export function useMusicSelection() {
  const context = React.useContext(MusicSelectionContext)
  if (!context) {
    throw new Error('useMusicSelection must be used within a MusicSelectionProvider')
  }
  return context
}

// Hook for persisting selection state across dialog opens/closes
export function usePersistentSelection() {
  const selectionRef = React.useRef<{
    selectedSongs: Song[]
    currentPlayingIndex: number
    activeFolder: MusicFolder
  } | null>(null)

  const saveState = (selectedSongs: Song[], currentPlayingIndex: number, activeFolder: MusicFolder) => {
    selectionRef.current = {
      selectedSongs: [...selectedSongs],
      currentPlayingIndex,
      activeFolder
    }
  }

  const restoreState = () => {
    return selectionRef.current
  }

  const clearState = () => {
    selectionRef.current = null
  }

  return {
    saveState,
    restoreState,
    clearState
  }
}
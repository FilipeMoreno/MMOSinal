import React from 'react'
import type { Song, MusicFolder } from '@/shared/types'
import { useToast } from './useToast'
import { useConfirmDialog } from './useConfirmDialog'

export interface FolderInfo {
  name: string
  displayName: string
  songCount: number
  totalDuration: number
  isDefault: boolean
  lastModified: Date
}

export interface MusicFile {
  name: string
  path: string
  size: number
  modified: Date
}

interface FolderValidationResult {
  isValid: boolean
  error?: string
}

interface FolderOperation {
  type: 'create' | 'rename' | 'delete' | 'upload'
  folderName: string
  status: 'idle' | 'loading' | 'success' | 'error'
  progress?: number
}

interface UseFolderManagerOptions {
  onFoldersChanged?: () => void
  onFolderSelect?: (folderName: string) => void
}

export function useFolderManager({ onFoldersChanged, onFolderSelect }: UseFolderManagerOptions = {}) {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  
  // State
  const [folders, setFolders] = React.useState<FolderInfo[]>([])
  const [songs, setSongs] = React.useState<Record<string, Song[]>>({})
  const [files, setFiles] = React.useState<Record<string, MusicFile[]>>({})
  const [loading, setLoading] = React.useState(false)
  const [operations, setOperations] = React.useState<Record<string, FolderOperation>>({})

  // Validation functions
  const validateFolderName = React.useCallback((name: string): FolderValidationResult => {
    if (!name.trim()) {
      return { isValid: false, error: 'Nome é obrigatório' }
    }
    
    if (name.length < 2) {
      return { isValid: false, error: 'Nome deve ter pelo menos 2 caracteres' }
    }
    
    if (name.length > 50) {
      return { isValid: false, error: 'Nome deve ter no máximo 50 caracteres' }
    }
    
    // Check for invalid characters
    const invalidChars = /[<>:"/\\|?*]/g
    if (invalidChars.test(name)) {
      return { isValid: false, error: 'Nome contém caracteres inválidos' }
    }
    
    // Check for reserved names
    const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9']
    if (reservedNames.includes(name.toUpperCase())) {
      return { isValid: false, error: 'Nome reservado pelo sistema' }
    }
    
    return { isValid: true }
  }, [])

  const checkFolderExists = React.useCallback((name: string, excludeId?: string): boolean => {
    return folders.some(folder => 
      folder.name === name && 
      folder.name !== excludeId
    )
  }, [folders])

  const sanitizeFolderName = React.useCallback((name: string): string => {
    return name
      .trim()
      .replace(/[<>:"/\\|?*]/g, '_') // Replace invalid chars with underscore
      .replace(/\s+/g, '_') // Replace spaces with underscores
  }, [])

  // Operation tracking
  const startOperation = (type: FolderOperation['type'], folderName: string) => {
    setOperations(prev => ({
      ...prev,
      [folderName]: { type, folderName, status: 'loading' }
    }))
  }

  const finishOperation = (folderName: string, status: 'success' | 'error') => {
    setOperations(prev => ({
      ...prev,
      [folderName]: { ...prev[folderName], status }
    }))
    
    // Clear operation after 3 seconds
    setTimeout(() => {
      setOperations(prev => {
        const { [folderName]: _, ...rest } = prev
        return rest
      })
    }, 3000)
  }

  // Core folder operations
  const loadFolders = React.useCallback(async () => {
    if (!window.electronAPI?.fs) return

    try {
      setLoading(true)
      
      // Get all folders
      const allFolders = await window.electronAPI.fs.getAllMusicFolders()
      const folderInfos: FolderInfo[] = []
      const allSongs: Record<string, Song[]> = {}
      const allFiles: Record<string, MusicFile[]> = {}

      // Get songs and files for each folder
      for (const [folderName, displayName] of Object.entries(allFolders)) {
        try {
          // Load songs from database
          const folderSongs = await window.electronAPI.database.getSongsByFolder(folderName)
          allSongs[folderName] = folderSongs
          
          // Load files from filesystem
          try {
            const folderFiles = await window.electronAPI.fs.listFilesInFolder(folderName)
            allFiles[folderName] = folderFiles
          } catch (fileError) {
            console.warn(`Could not load files for folder ${folderName}:`, fileError)
            allFiles[folderName] = []
          }
          
          const totalDuration = folderSongs.reduce((sum: number, song: Song) => sum + (song.duration || 0), 0)
          const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais', 'emergencia']
          
          folderInfos.push({
            name: folderName,
            displayName,
            songCount: folderSongs.length,
            totalDuration,
            isDefault: defaultFolders.includes(folderName),
            lastModified: new Date()
          })
        } catch (error) {
          console.error(`Error loading data for folder ${folderName}:`, error)
        }
      }

      // Sort folders: default folders first, then custom folders alphabetically
      folderInfos.sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1
        if (!a.isDefault && b.isDefault) return 1
        return a.displayName.localeCompare(b.displayName)
      })

      setFolders(folderInfos)
      setSongs(allSongs)
      setFiles(allFiles)
    } catch (error) {
      console.error('Error loading folders:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar pastas",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  const createFolder = React.useCallback(async (name: string, displayName?: string): Promise<boolean> => {
    const sanitizedName = sanitizeFolderName(name)
    const finalDisplayName = displayName?.trim() || name.trim()
    
    // Validation
    const validation = validateFolderName(name)
    if (!validation.isValid) {
      toast({
        title: "Nome inválido",
        description: validation.error,
        variant: "destructive",
      })
      return false
    }

    if (checkFolderExists(sanitizedName)) {
      toast({
        title: "Pasta já existe",
        description: "Uma pasta com este nome já existe",
        variant: "destructive",
      })
      return false
    }

    if (!window.electronAPI?.fs) return false

    try {
      startOperation('create', sanitizedName)
      
      const result = await window.electronAPI.fs.createMusicFolder(sanitizedName, finalDisplayName)

      if (result.success) {
        toast({
          title: "Pasta criada",
          description: `Pasta "${result.displayName}" criada com sucesso`,
          variant: "success",
        })
        
        finishOperation(sanitizedName, 'success')
        await loadFolders()
        onFoldersChanged?.()
        return true
      } else {
        throw new Error(result.error || "Erro ao criar pasta")
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao criar pasta",
        variant: "destructive",
      })
      finishOperation(sanitizedName, 'error')
      return false
    }
  }, [toast, loadFolders, onFoldersChanged, validateFolderName, checkFolderExists, sanitizeFolderName])

  const renameFolder = async (oldName: string, newName: string, newDisplayName?: string): Promise<boolean> => {
    const sanitizedNewName = sanitizeFolderName(newName)
    const finalDisplayName = newDisplayName?.trim() || newName.trim()
    
    // Validation
    const validation = validateFolderName(newName)
    if (!validation.isValid) {
      toast({
        title: "Nome inválido",
        description: validation.error,
        variant: "destructive",
      })
      return false
    }

    if (sanitizedNewName !== oldName && checkFolderExists(sanitizedNewName, oldName)) {
      toast({
        title: "Pasta já existe",
        description: "Uma pasta com este nome já existe",
        variant: "destructive",
      })
      return false
    }

    if (!window.electronAPI?.fs) return false

    try {
      startOperation('rename', oldName)
      
      const result = await window.electronAPI.fs.renameMusicFolder(
        oldName,
        sanitizedNewName,
        finalDisplayName
      )

      if (result.success) {
        toast({
          title: "Pasta renomeada",
          description: `Pasta renomeada para "${result.displayName}"`,
          variant: "success",
        })
        
        finishOperation(oldName, 'success')
        await loadFolders()
        onFoldersChanged?.()
        return true
      } else {
        throw new Error(result.error || "Erro ao renomear pasta")
      }
    } catch (error) {
      console.error('Error renaming folder:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao renomear pasta",
        variant: "destructive",
      })
      finishOperation(oldName, 'error')
      return false
    }
  }

  const deleteFolder = async (folderName: string): Promise<boolean> => {
    const folder = folders.find(f => f.name === folderName)
    if (!folder) return false

    if (folder.isDefault) {
      toast({
        title: "Operação não permitida",
        description: "Pastas padrão não podem ser excluídas",
        variant: "destructive",
      })
      return false
    }

    if (folder.songCount > 0) {
      const confirmed = await confirm({
        title: 'Excluir Pasta com Músicas',
        description: `A pasta "${folder.displayName}" contém ${folder.songCount} música(s). Tem certeza que deseja excluir? Todas as músicas serão permanentemente removidas.`,
        confirmText: 'Excluir Tudo',
        cancelText: 'Cancelar',
        variant: 'destructive'
      })

      if (!confirmed) return false
    } else {
      const confirmed = await confirm({
        title: 'Excluir Pasta',
        description: `Tem certeza que deseja excluir a pasta "${folder.displayName}"?`,
        confirmText: 'Excluir',
        cancelText: 'Cancelar',
        variant: 'destructive'
      })

      if (!confirmed) return false
    }

    if (!window.electronAPI?.fs) return false

    try {
      startOperation('delete', folderName)
      
      const result = await window.electronAPI.fs.deleteMusicFolder(folderName)

      if (result.success) {
        toast({
          title: "Pasta excluída",
          description: `Pasta "${folder.displayName}" excluída com sucesso`,
          variant: "success",
        })
        
        finishOperation(folderName, 'success')
        await loadFolders()
        onFoldersChanged?.()
        return true
      } else {
        throw new Error(result.error || "Erro ao excluir pasta")
      }
    } catch (error) {
      console.error('Error deleting folder:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao excluir pasta",
        variant: "destructive",
      })
      finishOperation(folderName, 'error')
      return false
    }
  }

  const uploadFiles = async (folderName: string): Promise<boolean> => {
    if (!window.electronAPI?.fs) return false

    try {
      startOperation('upload', folderName)
      
      const result = await window.electronAPI.fs.uploadMusicFiles(folderName)
      
      if (result.success && result.files.length > 0) {
        // Add songs to database
        for (const file of result.files) {
          try {
            await window.electronAPI.database.createSong({
              filename: file.fileName,
              title: file.originalFileName ? 
                file.originalFileName.replace(/\.[^/.]+$/, "") : 
                file.fileName.replace(/\.[^/.]+$/, ""),
              folder: folderName as MusicFolder,
              duration: file.duration || 0,
              position_seconds: 0
            })
          } catch (error) {
            console.error('Error adding song to database:', error)
          }
        }
        
        toast({
          title: "Upload concluído",
          description: `${result.files.length} arquivo(s) adicionado(s) com sucesso`,
          variant: "success",
        })
        
        finishOperation(folderName, 'success')
        await loadFolders()
        onFoldersChanged?.()
        return true
      } else if (result.success && result.files.length === 0) {
        toast({
          title: "Nenhum arquivo selecionado",
          description: "Selecione arquivos de música para fazer upload",
          variant: "default",
        })
        finishOperation(folderName, 'success')
        return false
      } else {
        throw new Error("Erro ao fazer upload dos arquivos")
      }
    } catch (error) {
      console.error('Error uploading files:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao fazer upload dos arquivos",
        variant: "destructive",
      })
      finishOperation(folderName, 'error')
      return false
    }
  }

  const deleteFile = async (folderName: string, fileName: string): Promise<boolean> => {
    const confirmed = await confirm({
      title: 'Excluir Arquivo',
      description: `Tem certeza que deseja excluir "${fileName}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return false

    try {
      // Remove from database first
      const song = songs[folderName]?.find(s => s.filename === fileName)
      if (song) {
        await window.electronAPI.database.deleteSong(song.id)
      }
      
      // Remove the physical file
      const result = await window.electronAPI.fs.deleteMusicFile(folderName, fileName)
      
      if (result.success) {
        toast({
          title: "Arquivo excluído",
          description: `"${fileName}" foi excluído com sucesso`,
          variant: "success",
        })
        await loadFolders()
        onFoldersChanged?.()
        return true
      } else {
        throw new Error(result.error || "Erro ao excluir arquivo")
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Erro ao excluir arquivo",
        variant: "destructive",
      })
      return false
    }
  }

  // Utility functions
  const getFolderIcon = (folderName: string) => {
    const iconMap: Record<string, string> = {
      sinal: '🔔',
      oracao: '🙏',
      hinos: '🎵',
      entrada: '🚪',
      especiais: '⭐'
    }
    return iconMap[folderName] || '📁'
  }

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`
    } else {
      return `${secs}s`
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getOperationStatus = (folderName: string) => {
    return operations[folderName] || null
  }

  // Load folders on mount
  React.useEffect(() => {
    loadFolders()
  }, [loadFolders])

  return {
    // State
    folders,
    songs,
    files,
    loading,
    operations,
    
    // Actions
    loadFolders,
    createFolder,
    renameFolder,
    deleteFolder,
    uploadFiles,
    deleteFile,
    
    // Utilities
    validateFolderName,
    checkFolderExists,
    sanitizeFolderName,
    getFolderIcon,
    formatDuration,
    formatFileSize,
    getOperationStatus,
    
    // Callbacks
    onFolderSelect: (folderName: string) => onFolderSelect?.(folderName)
  }
}
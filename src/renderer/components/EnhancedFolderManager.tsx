import React from 'react'
import { 
  Folder, 
  FolderPlus, 
  FolderEdit, 
  FolderX, 
  Music, 
  Upload,
  MoreVertical,
  ChevronLeft,
  Grid3X3,
  List,
  Search,
  FileText,
  Clock,
  Trash2,
  Play,
  Bell,
  Church,
  UserCheck,
  Star,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Badge } from './ui/badge'
import { useToast } from '../hooks/useToast'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import type { Song, MusicFolder } from '@/shared/types'

interface FolderInfo {
  name: string
  displayName: string
  songCount: number
  totalDuration: number
  isDefault: boolean
  lastModified: Date
}

interface MusicFile {
  name: string
  path: string
  size: number
  modified: Date
}

interface EnhancedFolderManagerProps {
  onFolderSelect?: (folderName: string) => void
  selectedFolder?: string
}

export function EnhancedFolderManager({ onFolderSelect, selectedFolder }: EnhancedFolderManagerProps) {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  
  // Main state
  const [folders, setFolders] = React.useState<FolderInfo[]>([])
  const [songs, setSongs] = React.useState<Record<string, Song[]>>({})
  const [files, setFiles] = React.useState<Record<string, MusicFile[]>>({})
  const [loading, setLoading] = React.useState(false)
  const [uploading, setUploading] = React.useState<Record<string, boolean>>({})
  
  // View state
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid')
  const [currentView, setCurrentView] = React.useState<'folders' | 'folder-detail'>('folders')
  const [selectedFolderDetail, setSelectedFolderDetail] = React.useState<FolderInfo | null>(null)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [expandedFolders, setExpandedFolders] = React.useState<Set<string>>(new Set())
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false)
  const [renameDialogOpen, setRenameDialogOpen] = React.useState(false)
  const [selectedFolderForAction, setSelectedFolderForAction] = React.useState<string>('')
  
  // Form states
  const [newFolderName, setNewFolderName] = React.useState('')
  const [newFolderDisplayName, setNewFolderDisplayName] = React.useState('')
  const [renameFolderName, setRenameFolderName] = React.useState('')
  const [renameFolderDisplayName, setRenameFolderDisplayName] = React.useState('')

  const getFolderIcon = (folderKey: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      sinal: <Bell className="h-6 w-6 text-blue-600" />,
      oracao: <Church className="h-6 w-6 text-purple-600" />,
      hinos: <Music className="h-6 w-6 text-green-600" />,
      entrada: <UserCheck className="h-6 w-6 text-orange-600" />,
      especiais: <Star className="h-6 w-6 text-yellow-600" />
    }
    return iconMap[folderKey] || <Folder className="h-6 w-6 text-blue-600" />
  }

  const loadFolders = async () => {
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
          const folderFiles = await window.electronAPI.fs.listFilesInFolder(folderName)
          allFiles[folderName] = folderFiles
          
          const totalDuration = folderSongs.reduce((sum: number, song: Song) => sum + (song.duration || 0), 0)
          const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
          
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
  }

  React.useEffect(() => {
    loadFolders()
  }, [])

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Digite um nome para a pasta",
        variant: "destructive",
      })
      return
    }

    if (!window.electronAPI?.fs) return

    try {
      const result = await window.electronAPI.fs.createMusicFolder(
        newFolderName.trim(),
        newFolderDisplayName.trim() || newFolderName.trim()
      )

      if (result.success) {
        toast({
          title: "Pasta criada",
          description: `Pasta "${result.displayName}" criada com sucesso`,
          variant: "success",
        })
        setCreateDialogOpen(false)
        setNewFolderName('')
        setNewFolderDisplayName('')
        loadFolders()
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao criar pasta",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error creating folder:', error)
      toast({
        title: "Erro",
        description: "Erro ao criar pasta",
        variant: "destructive",
      })
    }
  }

  const handleRenameFolder = async () => {
    if (!renameFolderName.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Digite um nome para a pasta",
        variant: "destructive",
      })
      return
    }

    if (!window.electronAPI?.fs) return

    try {
      const result = await window.electronAPI.fs.renameMusicFolder(
        selectedFolderForAction,
        renameFolderName.trim(),
        renameFolderDisplayName.trim() || renameFolderName.trim()
      )

      if (result.success) {
        toast({
          title: "Pasta renomeada",
          description: `Pasta renomeada para "${result.displayName}"`,
          variant: "success",
        })
        setRenameDialogOpen(false)
        setRenameFolderName('')
        setRenameFolderDisplayName('')
        setSelectedFolderForAction('')
        loadFolders()
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao renomear pasta",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error renaming folder:', error)
      toast({
        title: "Erro",
        description: "Erro ao renomear pasta",
        variant: "destructive",
      })
    }
  }

  const handleDeleteFolder = async (folderName: string) => {
    const folder = folders.find(f => f.name === folderName)
    if (!folder) return

    const confirmed = await confirm({
      title: 'Excluir Pasta',
      description: `Tem certeza que deseja excluir a pasta "${folder.displayName}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

    if (!window.electronAPI?.fs) return

    try {
      const result = await window.electronAPI.fs.deleteMusicFolder(folderName)

      if (result.success) {
        toast({
          title: "Pasta excluída",
          description: `Pasta "${folder.displayName}" excluída com sucesso`,
          variant: "success",
        })
        loadFolders()
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao excluir pasta",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deleting folder:', error)
      toast({
        title: "Erro",
        description: "Erro ao excluir pasta",
        variant: "destructive",
      })
    }
  }

  const handleUploadFiles = async (folderName: string) => {
    if (!window.electronAPI?.fs) return

    try {
      setUploading(prev => ({ ...prev, [folderName]: true }))
      
      const result = await window.electronAPI.fs.uploadMusicFiles(folderName)
      
      if (result.success && result.files.length > 0) {
        // Adiciona as músicas ao banco de dados
        for (const file of result.files) {
          try {
            await window.electronAPI.database.createSong({
              filename: file.fileName,
              title: file.originalFileName ? file.originalFileName.replace(/\.[^/.]+$/, "") : file.fileName.replace(/\.[^/.]+$/, ""),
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
        
        // Reload folder data
        loadFolders()
      } else if (result.success && result.files.length === 0) {
        toast({
          title: "Nenhum arquivo selecionado",
          description: "Selecione arquivos de música para fazer upload",
          variant: "default",
        })
      } else {
        toast({
          title: "Erro no upload",
          description: "Erro ao fazer upload dos arquivos",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error uploading files:', error)
      toast({
        title: "Erro",
        description: "Erro ao fazer upload dos arquivos",
        variant: "destructive",
      })
    } finally {
      setUploading(prev => ({ ...prev, [folderName]: false }))
    }
  }

  const handleDeleteFile = async (folderName: string, fileName: string) => {
    const confirmed = await confirm({
      title: 'Excluir Arquivo',
      description: `Tem certeza que deseja excluir "${fileName}"?`,
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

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
        loadFolders()
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao excluir arquivo",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deleting file:', error)
      toast({
        title: "Erro",
        description: "Erro ao excluir arquivo",
        variant: "destructive",
      })
    }
  }

  const handleFolderDoubleClick = (folder: FolderInfo) => {
    setSelectedFolderDetail(folder)
    setCurrentView('folder-detail')
    onFolderSelect?.(folder.name)
  }

  const handleBackToFolders = () => {
    setCurrentView('folders')
    setSelectedFolderDetail(null)
    setSearchQuery('')
  }

  const openRenameDialog = (folderName: string) => {
    const folder = folders.find(f => f.name === folderName)
    if (folder) {
      setSelectedFolderForAction(folderName)
      setRenameFolderName(folder.displayName)
      setRenameFolderDisplayName(folder.displayName)
      setRenameDialogOpen(true)
    }
  }

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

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

  const filteredFolders = folders.filter(folder =>
    folder.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredFiles = selectedFolderDetail ? 
    (files[selectedFolderDetail.name] || []).filter(file =>
      file.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) : []

  const toggleFolderExpansion = (folderName: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev)
      if (newSet.has(folderName)) {
        newSet.delete(folderName)
      } else {
        newSet.add(folderName)
      }
      return newSet
    })
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando pastas...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {currentView === 'folder-detail' && (
                <Button variant="ghost" size="sm" onClick={handleBackToFolders}>
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
              )}
              <CardTitle className="flex items-center gap-2">
                <Music className="h-5 w-5" />
                {currentView === 'folders' ? 'Gerenciar Músicas' : `Pasta: ${selectedFolderDetail?.displayName}`}
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={currentView === 'folders' ? "Buscar pastas..." : "Buscar arquivos..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-64"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
              </Button>
              {currentView === 'folders' && (
                <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <FolderPlus className="h-4 w-4 mr-2" />
                      Nova Pasta
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Criar Nova Pasta</DialogTitle>
                      <DialogDescription>
                        Crie uma nova pasta personalizada para organizar suas músicas.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="folder-name">Nome da Pasta</Label>
                        <Input
                          id="folder-name"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="ex: natal, formatura, eventos"
                        />
                      </div>
                      <div>
                        <Label htmlFor="folder-display-name">Nome de Exibição (opcional)</Label>
                        <Input
                          id="folder-display-name"
                          value={newFolderDisplayName}
                          onChange={(e) => setNewFolderDisplayName(e.target.value)}
                          placeholder="ex: Músicas de Natal, Cerimônia de Formatura"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                          Cancelar
                        </Button>
                        <Button onClick={handleCreateFolder}>
                          Criar Pasta
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
              {currentView === 'folder-detail' && selectedFolderDetail && (
                <Button 
                  onClick={() => handleUploadFiles(selectedFolderDetail.name)}
                  disabled={uploading[selectedFolderDetail.name]}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {uploading[selectedFolderDetail.name] ? 'Enviando...' : 'Adicionar Músicas'}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {currentView === 'folders' ? (
            // Folders View
            viewMode === 'grid' ? (
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredFolders.map((folder) => (
                  <Card 
                    key={folder.name}
                    className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                      selectedFolder === folder.name ? 'ring-2 ring-primary' : ''
                    }`}
                    onDoubleClick={() => handleFolderDoubleClick(folder)}
                  >
                    <CardContent className="p-4 flex flex-col items-center text-center space-y-3 relative">
                      <div className="flex-shrink-0">
                        {getFolderIcon(folder.name)}
                      </div>
                      <div>
                        <h3 className="font-medium text-sm truncate">
                          {folder.displayName}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                          <span className="flex items-center gap-1">
                            <Music className="h-3 w-3" />
                            {folder.songCount}
                          </span>
                          {folder.totalDuration > 0 && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDuration(folder.totalDuration)}
                            </span>
                          )}
                        </div>
                        <div className="mt-1">
                          <Badge variant={folder.isDefault ? "default" : "secondary"} className="text-xs">
                            {folder.isDefault ? 'Padrão' : 'Personalizada'}
                          </Badge>
                        </div>
                      </div>
                      {!folder.isDefault && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 absolute top-2 right-2">
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => openRenameDialog(folder.name)}>
                              <FolderEdit className="h-4 w-4 mr-2" />
                              Renomear
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteFolder(folder.name)}
                              disabled={folder.songCount > 0}
                              className="text-red-600"
                            >
                              <FolderX className="h-4 w-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              // List View with VSCode-style collapse
              <div className="space-y-1">
                {filteredFolders.map((folder) => {
                  const isExpanded = expandedFolders.has(folder.name)
                  const folderFiles = files[folder.name] || []
                  const filteredFolderFiles = folderFiles.filter(file =>
                    file.name.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  
                  return (
                    <div key={folder.name} className="border rounded-lg">
                      {/* Folder Header */}
                      <div 
                        className={`flex items-center p-3 hover:bg-muted/50 cursor-pointer transition-colors ${
                          selectedFolder === folder.name ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => toggleFolderExpansion(folder.name)}
                      >
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 w-6 p-0 mr-2"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFolderExpansion(folder.name)
                          }}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                        
                        <div className="flex-shrink-0 mr-3">
                          {getFolderIcon(folder.name)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            <h3 className="font-medium text-base truncate">
                              {folder.displayName}
                            </h3>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Music className="h-3 w-3" />
                                {folder.songCount} músicas
                              </span>
                              {folder.totalDuration > 0 && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDuration(folder.totalDuration)}
                                </span>
                              )}
                            </div>
                            <Badge variant={folder.isDefault ? "default" : "secondary"} className="text-xs">
                              {folder.isDefault ? 'Padrão' : 'Personalizada'}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleUploadFiles(folder.name)
                            }}
                            disabled={uploading[folder.name]}
                          >
                            <Upload className="h-4 w-4" />
                          </Button>
                          
                          {!folder.isDefault && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-8 w-8 p-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleFolderDoubleClick(folder)}>
                                  <Folder className="h-4 w-4 mr-2" />
                                  Abrir
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => openRenameDialog(folder.name)}>
                                  <FolderEdit className="h-4 w-4 mr-2" />
                                  Renomear
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDeleteFolder(folder.name)}
                                  disabled={folder.songCount > 0}
                                  className="text-red-600"
                                >
                                  <FolderX className="h-4 w-4 mr-2" />
                                  Excluir
                                  {folder.songCount > 0 && (
                                    <span className="ml-2 text-xs text-muted-foreground">
                                      ({folder.songCount} músicas)
                                    </span>
                                  )}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                      
                      {/* Expanded Files List */}
                      {isExpanded && (
                        <div className="border-t bg-muted/20">
                          {filteredFolderFiles.length === 0 ? (
                            <div className="p-6 text-center text-muted-foreground">
                              <Music className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">
                                {searchQuery ? 'Nenhum arquivo encontrado' : 'Pasta vazia'}
                              </p>
                            </div>
                          ) : (
                            <div className="p-2">
                              {filteredFolderFiles.map((file) => (
                                <div 
                                  key={file.name}
                                  className="flex items-center p-2 ml-8 hover:bg-muted/50 rounded transition-colors"
                                >
                                  <FileText className="h-4 w-4 text-blue-600 mr-3 flex-shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm truncate" title={file.name}>
                                      {file.name}
                                    </h4>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                      <span>{formatFileSize(file.size)}</span>
                                      <span>•</span>
                                      <span>{new Date(file.modified).toLocaleDateString('pt-BR')}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0"
                                      onClick={() => {
                                        const song = songs[folder.name]?.find(s => s.filename === file.name)
                                        if (song && window.electronAPI?.audio) {
                                          window.electronAPI.audio.playSong(song)
                                        }
                                      }}
                                    >
                                      <Play className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                                      onClick={() => handleDeleteFile(folder.name, file.name)}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          ) : (
            // Folder Detail View
            <div className="space-y-4">
              {uploading[selectedFolderDetail?.name || ''] && (
                <div className="flex items-center justify-center py-4 text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                  Enviando arquivos...
                </div>
              )}
              
              {filteredFiles.length === 0 ? (
                <div className="text-center py-12">
                  <Music className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground mb-2">
                    {searchQuery ? 'Nenhum arquivo encontrado' : 'Pasta vazia'}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {searchQuery ? 'Tente uma busca diferente' : 'Adicione músicas para começar'}
                  </p>
                  {!searchQuery && selectedFolderDetail && (
                    <Button onClick={() => handleUploadFiles(selectedFolderDetail.name)}>
                      <Upload className="h-4 w-4 mr-2" />
                      Adicionar Músicas
                    </Button>
                  )}
                </div>
              ) : (
                <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6' : 'grid-cols-1'}`}>
                  {filteredFiles.map((file) => (
                    <Card key={file.name} className="hover:bg-muted/50 transition-colors">
                      <CardContent className={`p-4 ${viewMode === 'list' ? 'flex items-center space-x-4' : 'flex flex-col items-center text-center space-y-2'}`}>
                        <div className="flex-shrink-0">
                          <FileText className={`${viewMode === 'grid' ? 'h-8 w-8' : 'h-5 w-5'} text-blue-600`} />
                        </div>
                        <div className={`${viewMode === 'list' ? 'flex-1 min-w-0' : ''}`}>
                          <h4 className={`font-medium ${viewMode === 'list' ? 'text-sm' : 'text-xs'} truncate`} title={file.name}>
                            {file.name}
                          </h4>
                          <div className={`flex items-center gap-2 text-xs text-muted-foreground ${viewMode === 'list' ? 'mt-1' : 'mt-1'}`}>
                            <span>{formatFileSize(file.size)}</span>
                            <span>•</span>
                            <span>{new Date(file.modified).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => {
                              const song = songs[selectedFolderDetail?.name || '']?.find(s => s.filename === file.name)
                              if (song && window.electronAPI?.audio) {
                                window.electronAPI.audio.playSong(song)
                              }
                            }}
                          >
                            <Play className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            onClick={() => selectedFolderDetail && handleDeleteFile(selectedFolderDetail.name, file.name)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear Pasta</DialogTitle>
            <DialogDescription>
              Altere o nome e o nome de exibição da pasta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rename-folder-name">Nome da Pasta</Label>
              <Input
                id="rename-folder-name"
                value={renameFolderName}
                onChange={(e) => setRenameFolderName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="rename-folder-display-name">Nome de Exibição</Label>
              <Input
                id="rename-folder-display-name"
                value={renameFolderDisplayName}
                onChange={(e) => setRenameFolderDisplayName(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleRenameFolder}>
                Renomear
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
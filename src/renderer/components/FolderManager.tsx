import React from 'react'
import { 
  Folder, 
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
  ChevronRight,
  FolderEdit,
  FolderX,
  RefreshCw,
  AlertTriangle
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { FolderCreationDialog } from './FolderCreationDialog'
import { useFolderManager } from '../hooks/useFolderManager'
import type { Song } from '@/shared/types'

interface FolderManagerProps {
  onFolderSelect?: (folderName: string) => void
  selectedFolder?: string
  onFoldersChanged?: () => void
}

export function FolderManager({ 
  onFolderSelect, 
  selectedFolder, 
  onFoldersChanged 
}: FolderManagerProps) {
  const folderManager = useFolderManager({ 
    onFoldersChanged, 
    onFolderSelect 
  })
  
  const {
    folders,
    songs,
    files,
    loading,
    operations,
    loadFolders,
    renameFolder,
    deleteFolder,
    uploadFiles,
    deleteFile,
    formatDuration,
    formatFileSize,
    getOperationStatus
  } = folderManager
  
  // View state
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid')
  const [currentView, setCurrentView] = React.useState<'folders' | 'folder-detail'>('folders')
  const [selectedFolderDetail, setSelectedFolderDetail] = React.useState<typeof folders[0] | null>(null)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [expandedFolders, setExpandedFolders] = React.useState<Set<string>>(new Set())

  // Enhanced folder icons
  const getFolderIcon = (folderName: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      sinal: <Bell className="h-6 w-6 text-blue-600" />,
      oracao: <Church className="h-6 w-6 text-purple-600" />,
      hinos: <Music className="h-6 w-6 text-green-600" />,
      entrada: <UserCheck className="h-6 w-6 text-orange-600" />,
      especiais: <Star className="h-6 w-6 text-yellow-600" />,
      emergencia: <AlertTriangle className="h-6 w-6 text-red-600" />
    }
    return iconMap[folderName] || <Folder className="h-6 w-6 text-blue-600" />
  }

  const handleFolderDoubleClick = (folder: typeof folders[0]) => {
    setSelectedFolderDetail(folder)
    setCurrentView('folder-detail')
    onFolderSelect?.(folder.name)
  }

  const handleBackToFolders = () => {
    setCurrentView('folders')
    setSelectedFolderDetail(null)
    setSearchQuery('')
  }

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

  const handlePlaySong = async (song: Song) => {
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.playSong(song)
      } catch (error) {
        console.error('Error playing song:', error)
      }
    }
  }

  // Filtering
  const filteredFolders = folders.filter(folder =>
    folder.displayName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredFiles = selectedFolderDetail ? 
    (files[selectedFolderDetail.name] || []).filter(file =>
      file.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) : []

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
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={currentView === 'folders' ? "Buscar pastas..." : "Buscar arquivos..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-64"
                />
              </div>
              
              {/* View Mode Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
              </Button>
              
              {/* Refresh */}
              <Button
                variant="outline"
                size="sm"
                onClick={loadFolders}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              
              {/* Context Actions */}
              {currentView === 'folders' && (
                <FolderCreationDialog onFolderCreated={(folderName) => onFolderSelect?.(folderName)} />
              )}
              
              {currentView === 'folder-detail' && selectedFolderDetail && (
                <Button 
                  onClick={() => uploadFiles(selectedFolderDetail.name)}
                  disabled={!!getOperationStatus(selectedFolderDetail.name)}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  {getOperationStatus(selectedFolderDetail.name)?.type === 'upload' ? 'Enviando...' : 'Adicionar Músicas'}
                </Button>
              )}
            </div>
          </div>
          
          {/* Operation Status */}
          {Object.values(operations).some(op => op.status === 'loading') && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {Object.values(operations)
                  .filter(op => op.status === 'loading')
                  .map(op => `${op.type === 'create' ? 'Criando' : op.type === 'upload' ? 'Enviando para' : 'Processando'} ${op.folderName}...`)
                  .join(', ')
                }
              </AlertDescription>
            </Alert>
          )}
        </CardHeader>
        
        <CardContent>
          {currentView === 'folders' ? (
            // Folders View
            viewMode === 'grid' ? (
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredFolders.map((folder) => {
                  const operationStatus = getOperationStatus(folder.name)
                  
                  return (
                    <Card 
                      key={folder.name}
                      className={`cursor-pointer hover:bg-muted/50 transition-colors relative ${
                        selectedFolder === folder.name ? 'ring-2 ring-primary' : ''
                      } ${operationStatus?.status === 'loading' ? 'opacity-70' : ''}`}
                      onDoubleClick={() => !operationStatus && handleFolderDoubleClick(folder)}
                    >
                      <CardContent className="p-4 flex flex-col items-center text-center space-y-3">
                        <div className="flex-shrink-0 relative">
                          {getFolderIcon(folder.name)}
                          {operationStatus?.status === 'loading' && (
                            <div className="absolute -top-1 -right-1">
                              <RefreshCw className="h-3 w-3 animate-spin text-primary" />
                            </div>
                          )}
                        </div>
                        
                        <div>
                          <h3 className="font-medium text-sm truncate" title={folder.displayName}>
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
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 w-6 p-0 absolute top-2 right-2"
                                disabled={!!operationStatus}
                              >
                                <MoreVertical className="h-3 w-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem onClick={() => handleFolderDoubleClick(folder)}>
                                <Folder className="h-4 w-4 mr-2" />
                                Abrir
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => uploadFiles(folder.name)}
                                disabled={!!getOperationStatus(folder.name)}
                              >
                                <Upload className="h-4 w-4 mr-2" />
                                Adicionar Músicas
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => deleteFolder(folder.name)}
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
                  )
                })}
              </div>
            ) : (
              // List View with Expand/Collapse
              <div className="space-y-1">
                {filteredFolders.map((folder) => {
                  const isExpanded = expandedFolders.has(folder.name)
                  const folderFiles = files[folder.name] || []
                  const folderSongs = songs[folder.name] || []
                  const operationStatus = getOperationStatus(folder.name)
                  
                  return (
                    <div key={folder.name} className="border rounded-lg">
                      {/* Folder Header */}
                      <div 
                        className={`flex items-center p-3 hover:bg-muted/50 cursor-pointer transition-colors ${
                          selectedFolder === folder.name ? 'bg-primary/10' : ''
                        } ${operationStatus?.status === 'loading' ? 'opacity-70' : ''}`}
                        onClick={() => toggleFolderExpansion(folder.name)}
                      >
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 w-6 p-0 mr-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                        
                        <div className="flex-shrink-0 mr-3 relative">
                          {getFolderIcon(folder.name)}
                          {operationStatus?.status === 'loading' && (
                            <RefreshCw className="absolute -top-1 -right-1 h-3 w-3 animate-spin text-primary" />
                          )}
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
                              uploadFiles(folder.name)
                            }}
                            disabled={!!operationStatus}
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
                                  disabled={!!operationStatus}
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
                                <DropdownMenuItem 
                                  onClick={() => deleteFolder(folder.name)}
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
                          {folderSongs.length === 0 ? (
                            <div className="p-6 text-center text-muted-foreground">
                              <Music className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">Pasta vazia</p>
                            </div>
                          ) : (
                            <div className="p-2">
                              {folderSongs.map((song) => (
                                <div 
                                  key={song.id}
                                  className="flex items-center p-2 ml-8 hover:bg-muted/50 rounded transition-colors"
                                >
                                  <FileText className="h-4 w-4 text-blue-600 mr-3 flex-shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm truncate" title={song.title}>
                                      {song.title}
                                    </h4>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                      <span className="truncate" title={song.filename}>{song.filename}</span>
                                      {song.duration && (
                                        <>
                                          <span className="flex-shrink-0">•</span>
                                          <span className="flex-shrink-0">{formatDuration(song.duration)}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0"
                                      onClick={() => handlePlaySong(song)}
                                    >
                                      <Play className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                                      onClick={() => deleteFile(folder.name, song.filename)}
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
              {getOperationStatus(selectedFolderDetail?.name || '')?.status === 'loading' && (
                <Alert>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <AlertDescription>
                    Processando arquivos...
                  </AlertDescription>
                </Alert>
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
                    <Button onClick={() => uploadFiles(selectedFolderDetail.name)}>
                      <Upload className="h-4 w-4 mr-2" />
                      Adicionar Músicas
                    </Button>
                  )}
                </div>
              ) : (
                <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6' : 'grid-cols-1'}`}>
                  {songs[selectedFolderDetail?.name || '']?.map((song) => (
                    <Card key={song.id} className="hover:bg-muted/50 transition-colors">
                      <CardContent className={`p-4 ${viewMode === 'list' ? 'flex items-center space-x-4' : 'flex flex-col items-center text-center space-y-2'}`}>
                        <div className="flex-shrink-0">
                          <FileText className={`${viewMode === 'grid' ? 'h-8 w-8' : 'h-5 w-5'} text-blue-600`} />
                        </div>
                        <div className={`${viewMode === 'list' ? 'flex-1 min-w-0' : 'w-full min-w-0'}`}>
                          <h4 className={`font-medium ${viewMode === 'list' ? 'text-sm' : 'text-xs'} truncate`} title={song.title}>
                            {song.title}
                          </h4>
                          <div className={`flex items-center gap-2 text-xs text-muted-foreground ${viewMode === 'list' ? 'mt-1' : 'mt-1'} ${viewMode === 'grid' ? 'flex-wrap justify-center' : ''}`}>
                            <span className="truncate" title={song.filename}>{song.filename}</span>
                            {song.duration && (
                              <>
                                <span className="flex-shrink-0">•</span>
                                <span className="flex-shrink-0">{formatDuration(song.duration)}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handlePlaySong(song)}
                          >
                            <Play className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            onClick={() => deleteFile(selectedFolderDetail?.name || '', song.filename)}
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
    </div>
  )
}
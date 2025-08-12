import React from 'react'
import { 
  Folder, 
  FolderPlus, 
  FolderEdit, 
  FolderX, 
  Music, 
  MoreVertical,
  ChevronRight,
  ChevronDown,
  FileText,
  Clock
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table'
import { useToast } from '../hooks/useToast'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import type { Song } from '@/shared/types'

interface FolderInfo {
  name: string
  displayName: string
  songCount: number
  totalDuration: number
  isDefault: boolean
  lastModified: Date
}

interface FolderManagerProps {
  onFolderSelect?: (folderName: string) => void
  selectedFolder?: string
  onFoldersChanged?: () => void
}

export function FolderManager({ onFolderSelect, selectedFolder, onFoldersChanged }: FolderManagerProps) {
  const { toast } = useToast()
  const { confirm } = useConfirmDialog()
  const [folders, setFolders] = React.useState<FolderInfo[]>([])
  const [songs, setSongs] = React.useState<Record<string, Song[]>>({})
  const [loading, setLoading] = React.useState(false)
  const [viewMode, setViewMode] = React.useState<'list' | 'details'>('details')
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

  const loadFolders = async () => {
    if (!window.electronAPI?.fs) return

    try {
      setLoading(true)
      
      // Get all folders
      const allFolders = await window.electronAPI.fs.getAllMusicFolders()
      const folderInfos: FolderInfo[] = []
      const allSongs: Record<string, Song[]> = {}

      // Get songs for each folder
      for (const [folderName, displayName] of Object.entries(allFolders)) {
        try {
          const folderSongs = await window.electronAPI.database.getSongsByFolder(folderName)
          allSongs[folderName] = folderSongs
          
          const totalDuration = folderSongs.reduce((sum: number, song: Song) => sum + (song.duration || 0), 0)
          const defaultFolders = ['sinal', 'oracao', 'hinos', 'entrada', 'especiais']
          
          folderInfos.push({
            name: folderName,
            displayName,
            songCount: folderSongs.length,
            totalDuration,
            isDefault: defaultFolders.includes(folderName),
            lastModified: new Date() as Date // In a real implementation, you'd get this from file stats
          })
        } catch (error) {
          console.error(`Error loading songs for folder ${folderName}:`, error)
        }
      }

      setFolders(folderInfos)
      setSongs(allSongs)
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
        onFoldersChanged?.()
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
        onFoldersChanged?.()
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
        onFoldersChanged?.()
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

  const toggleFolderExpansion = (folderName: string) => {
    const newExpanded = new Set(expandedFolders)
    if (newExpanded.has(folderName)) {
      newExpanded.delete(folderName)
    } else {
      newExpanded.add(folderName)
    }
    setExpandedFolders(newExpanded)
  }

  const handleFolderClick = (folderName: string) => {
    onFolderSelect?.(folderName)
  }

  const openRenameDialog = (folderName: string) => {
    const folder = folders.find(f => f.name === folderName)
    if (folder) {
      setSelectedFolderForAction(folderName)
      // Use display name as the default for user-friendly editing
      setRenameFolderName(folder.displayName)
      setRenameFolderDisplayName(folder.displayName)
      setRenameDialogOpen(true)
    }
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
            <CardTitle className="flex items-center gap-2">
              <Folder className="h-5 w-5" />
              Gerenciador de Pastas
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'list' ? 'details' : 'list')}
              >
                {viewMode === 'list' ? 'Detalhes' : 'Lista'}
              </Button>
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {viewMode === 'details' ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Músicas</TableHead>
                  <TableHead>Duração Total</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {folders.map((folder) => (
                  <React.Fragment key={folder.name}>
                    <TableRow 
                      className={`cursor-pointer hover:bg-muted/50 ${
                        selectedFolder === folder.name ? 'bg-primary/10' : ''
                      }`}
                      onClick={() => handleFolderClick(folder.name)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleFolderExpansion(folder.name)
                            }}
                          >
                            {expandedFolders.has(folder.name) ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                          </Button>
                          <Folder className="h-4 w-4 text-blue-600" />
                          <span className="font-medium">{folder.displayName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`text-xs px-2 py-1 rounded ${
                          folder.isDefault ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {folder.isDefault ? 'Padrão' : 'Personalizada'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Music className="h-3 w-3" />
                          {folder.songCount}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(folder.totalDuration)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleFolderClick(folder.name)}>
                              <Folder className="h-4 w-4 mr-2" />
                              Abrir
                            </DropdownMenuItem>
                            {!folder.isDefault && (
                              <>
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
                                      (contém {folder.songCount} músicas)
                                    </span>
                                  )}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                    {expandedFolders.has(folder.name) && songs[folder.name] && (
                      <>
                        {songs[folder.name].map((song) => (
                          <TableRow key={song.id} className="bg-muted/30">
                            <TableCell>
                              <div className="flex items-center gap-2 ml-8">
                                <FileText className="h-3 w-3 text-muted-foreground" />
                                <span className="text-sm">{song.title}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">Arquivo</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">-</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">
                                {song.duration ? formatDuration(song.duration) : '-'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">-</span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </>
                    )}
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {folders.map((folder) => (
                <Card 
                  key={folder.name}
                  className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                    selectedFolder === folder.name ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => handleFolderClick(folder.name)}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col items-center text-center space-y-2">
                      <Folder className="h-12 w-12 text-blue-600" />
                      <div>
                        <p className="font-medium text-sm">{folder.displayName}</p>
                        <p className="text-xs text-muted-foreground">
                          {folder.songCount} músicas
                        </p>
                      </div>
                      {!folder.isDefault && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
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
                    </div>
                  </CardContent>
                </Card>
              ))}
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
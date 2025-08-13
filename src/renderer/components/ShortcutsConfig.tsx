import React from 'react'
import {
  Keyboard,
  Plus,
  Edit,
  Trash2,
  Play,
  TestTube,
  Save,
  X,
  Power,
  Music,
  Volume2,
  GripVertical
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Switch } from './ui/switch'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from './ui/table'
import { ScrollArea } from './ui/scroll-area'
import { useToast } from '../hooks/useToast'
import { AudioDialog } from './AudioDialog'
import type { Shortcut, Song, MusicFolder } from '@/shared/types'

interface ShortcutsConfigProps {
  onShortcutsChanged?: () => void
}

interface ShortcutFormData {
  name: string
  description: string
  key_combination: string
  song_id?: string
  folder?: MusicFolder
  display_order: number
  is_active: boolean
}

const MUSIC_FOLDERS = [
  { value: 'sinal', label: 'Sinal Principal' },
  { value: 'oracao', label: 'Oração' },
  { value: 'hinos', label: 'Hinos' },
  { value: 'entrada', label: 'Entrada' },
  { value: 'especiais', label: 'Especiais' },
  { value: 'emergencia', label: 'Emergência' }
] as const

export function ShortcutsConfig({ onShortcutsChanged }: ShortcutsConfigProps = {}) {
  const { toast } = useToast()
  const [shortcuts, setShortcuts] = React.useState<Shortcut[]>([])
  const [songs, setSongs] = React.useState<Song[]>([])
  const [selectedFolder, setSelectedFolder] = React.useState<MusicFolder>('sinal')
  const [loading, setLoading] = React.useState(false)
  const [editingShortcut, setEditingShortcut] = React.useState<Shortcut | null>(null)
  const [formData, setFormData] = React.useState<ShortcutFormData>({
    name: '',
    description: '',
    key_combination: '',
    display_order: 0,
    is_active: true
  })
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [testDialogOpen, setTestDialogOpen] = React.useState(false)
  const [testSong, setTestSong] = React.useState<Song | null>(null)
  const [capturingKey, setCapturingKey] = React.useState(false)
  
  // Drag and drop state
  const [draggedShortcut, setDraggedShortcut] = React.useState<Shortcut | null>(null)
  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null)

  React.useEffect(() => {
    loadShortcuts()
    loadSongs()
  }, [])

  React.useEffect(() => {
    if (selectedFolder) {
      loadSongs()
    }
  }, [selectedFolder])

  const loadShortcuts = async () => {
    try {
      setLoading(true)
      const data = await window.electronAPI.database.getAllShortcuts()
      // Sort by display_order for consistent drag and drop
      const sortedData = data.sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
      setShortcuts(sortedData)
    } catch (error) {
      console.error('Error loading shortcuts:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao carregar atalhos',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const loadSongs = async () => {
    try {
      const data = await window.electronAPI.database.getSongsByFolder(selectedFolder)
      setSongs(data)
    } catch (error) {
      console.error('Error loading songs:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao carregar músicas',
        variant: 'destructive'
      })
    }
  }

  const handleCreateShortcut = () => {
    setEditingShortcut(null)
    const nextOrder = shortcuts.length > 0 ? Math.max(...shortcuts.map(s => s.display_order)) + 1 : 1
    setFormData({
      name: '',
      description: '',
      key_combination: '',
      display_order: nextOrder,
      is_active: true
    })
    setDialogOpen(true)
  }

  const handleEditShortcut = (shortcut: Shortcut) => {
    setEditingShortcut(shortcut)
    setFormData({
      name: shortcut.name,
      description: shortcut.description || '',
      key_combination: shortcut.key_combination,
      song_id: shortcut.song_id,
      folder: shortcut.folder,
      display_order: shortcut.display_order,
      is_active: shortcut.is_active
    })
    if (shortcut.folder) {
      setSelectedFolder(shortcut.folder)
    }
    setDialogOpen(true)
  }

  const handleDeleteShortcut = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este atalho?')) return

    try {
      await window.electronAPI.database.deleteShortcut(id)
      await loadShortcuts()
      onShortcutsChanged?.()
      toast({
        title: 'Sucesso',
        description: 'Atalho excluído com sucesso'
      })
    } catch (error) {
      console.error('Error deleting shortcut:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao excluir atalho',
        variant: 'destructive'
      })
    }
  }

  const handleToggleShortcut = async (id: string, isActive: boolean) => {
    try {
      await window.electronAPI.database.updateShortcut(id, { is_active: isActive })
      await loadShortcuts()
      onShortcutsChanged?.()
      toast({
        title: 'Sucesso',
        description: `Atalho ${isActive ? 'ativado' : 'desativado'} com sucesso`
      })
    } catch (error) {
      console.error('Error toggling shortcut:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao alterar status do atalho',
        variant: 'destructive'
      })
    }
  }

  const handleTestShortcut = async (shortcut: Shortcut) => {
    try {
      let songToTest: Song | null = null

      if (shortcut.song_id) {
        // Testa música específica
        const allSongs = await window.electronAPI.database.getSongsByFolder(shortcut.folder!)
        songToTest = allSongs.find((s: Song) => s.id === shortcut.song_id) || null
      } else if (shortcut.folder) {
        // Testa primeira música da pasta
        const folderSongs = await window.electronAPI.database.getSongsByFolder(shortcut.folder)
        songToTest = folderSongs[0] || null
      }

      if (songToTest) {
        setTestSong(songToTest)
        setTestDialogOpen(true)
      } else {
        toast({
          title: 'Aviso',
          description: 'Nenhuma música encontrada para testar este atalho',
          variant: 'destructive'
        })
      }
    } catch (error) {
      console.error('Error testing shortcut:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao testar atalho',
        variant: 'destructive'
      })
    }
  }

  const handleSaveShortcut = async () => {
    if (!formData.name.trim() || !formData.key_combination.trim()) {
      toast({
        title: 'Erro',
        description: 'Nome e combinação de teclas são obrigatórios',
        variant: 'destructive'
      })
      return
    }

    try {
      const shortcutData = {
        name: formData.name,
        description: formData.description,
        key_combination: formData.key_combination,
        song_id: formData.song_id,
        folder: formData.song_id ? selectedFolder : formData.folder,
        is_active: formData.is_active
      }

      if (editingShortcut) {
        await window.electronAPI.database.updateShortcut(editingShortcut.id, shortcutData)
        toast({
          title: 'Sucesso',
          description: 'Atalho atualizado com sucesso'
        })
      } else {
        await window.electronAPI.database.createShortcut(shortcutData)
        toast({
          title: 'Sucesso',
          description: 'Atalho criado com sucesso'
        })
      }

      setDialogOpen(false)
      await loadShortcuts()
      onShortcutsChanged?.()
    } catch (error) {
      console.error('Error saving shortcut:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao salvar atalho',
        variant: 'destructive'
      })
    }
  }

  const handleKeyCapture = (e: React.KeyboardEvent) => {
    if (!capturingKey) return

    e.preventDefault()
    e.stopPropagation()

    const keys = []
    if (e.ctrlKey) keys.push('Ctrl')
    if (e.altKey) keys.push('Alt')
    if (e.shiftKey) keys.push('Shift')

    if (e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Shift') {
      if (e.key.startsWith('F') && e.key.length <= 3) {
        // Function keys
        keys.push(e.key)
      } else if (e.key.length === 1) {
        // Single character keys
        keys.push(e.key.toUpperCase())
      } else {
        // Special keys
        keys.push(e.key)
      }
    }

    if (keys.length > 0 && keys[keys.length - 1] !== 'Control' && keys[keys.length - 1] !== 'Alt' && keys[keys.length - 1] !== 'Shift') {
      const combination = keys.join('+')
      setFormData(prev => ({ ...prev, key_combination: combination }))
      setCapturingKey(false)
    }
  }

  const handleTestDialogClose = () => {
    setTestDialogOpen(false)
    setTestSong(null)
    // Para a reprodução quando fechar o dialog
    if (window.electronAPI?.audio) {
      window.electronAPI.audio.stop()
    }
  }

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, shortcut: Shortcut, index: number) => {
    console.log('Config drag start:', shortcut.name, 'index:', index)
    setDraggedShortcut(shortcut)
    
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', shortcut.id)
    e.dataTransfer.setData('application/json', JSON.stringify({ shortcut, index }))
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.stopPropagation()
    
    e.dataTransfer.dropEffect = 'move'
    
    if (dragOverIndex !== index) {
      setDragOverIndex(index)
    }
  }

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    setDragOverIndex(index)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    // Only clear if leaving the row completely
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX
    const y = e.clientY
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setDragOverIndex(null)
    }
  }

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    e.stopPropagation()
    
    console.log('Config drop at index:', dropIndex)
    
    const draggedData = e.dataTransfer.getData('application/json')
    if (!draggedData) return
    
    try {
      const { shortcut: draggedShortcut, index: draggedIndex } = JSON.parse(draggedData)
      
      console.log('Config dragged from:', draggedIndex, 'to:', dropIndex)
      
      if (draggedIndex === dropIndex) {
        setDraggedShortcut(null)
        setDragOverIndex(null)
        return
      }

      // Create new order
      const reorderedShortcuts = [...shortcuts]
      const [draggedItem] = reorderedShortcuts.splice(draggedIndex, 1)
      reorderedShortcuts.splice(dropIndex, 0, draggedItem)

      // Update display_order values
      const updatedShortcuts = reorderedShortcuts.map((shortcut, index) => ({
        ...shortcut,
        display_order: index + 1
      }))

      console.log('Config new order:', updatedShortcuts.map(s => `${s.name}:${s.display_order}`))

      // Update database
      const shortcutOrders = updatedShortcuts.map(s => ({
        id: s.id,
        display_order: s.display_order
      }))
      
      await window.electronAPI.database.reorderShortcuts(shortcutOrders)
      
      // Update local state
      setShortcuts(updatedShortcuts)
      onShortcutsChanged?.()
      
      console.log('Config reorder successful')
      
    } catch (error) {
      console.error('Error reordering shortcuts in config:', error)
    } finally {
      setDraggedShortcut(null)
      setDragOverIndex(null)
    }
  }

  const handleDragEnd = () => {
    setDraggedShortcut(null)
    setDragOverIndex(null)
    console.log('Config drag end')
  }

  const getSongTitle = (shortcut: Shortcut) => {
    if (!shortcut.song_id || !shortcut.folder) return 'Pasta completa'
    
    // Busca o título da música (precisaria de um cache ou fetch)
    return 'Música específica'
  }

  const getFolderLabel = (folder?: MusicFolder) => {
    if (!folder) return 'N/A'
    return MUSIC_FOLDERS.find(f => f.value === folder)?.label || folder
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Configuração de Atalhos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              Configure atalhos de teclado para acesso rápido às funções do sistema
            </p>
            <Button onClick={handleCreateShortcut}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Atalho
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Shortcuts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Atalhos Configurados</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Carregando atalhos...</div>
          ) : shortcuts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum atalho configurado
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Tecla</TableHead>
                    <TableHead>Pasta/Música</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shortcuts.map((shortcut, index) => (
                    <TableRow 
                      key={shortcut.id}
                      className={`cursor-move transition-all duration-200 ${
                        dragOverIndex === index ? 'bg-primary/5 border-t-2 border-primary' : ''
                      } ${
                        draggedShortcut?.id === shortcut.id ? 'opacity-50' : ''
                      }`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, shortcut, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnter={(e) => handleDragEnter(e, index)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDrop(e, index)}
                      onDragEnd={handleDragEnd}
                    >
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <GripVertical className="h-4 w-4 text-muted-foreground opacity-60" />
                          <span className="text-sm font-mono">
                            {shortcut.display_order || index + 1}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{shortcut.name}</div>
                          {shortcut.description && (
                            <div className="text-sm text-muted-foreground">
                              {shortcut.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          {shortcut.key_combination}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{getFolderLabel(shortcut.folder)}</div>
                          <div className="text-muted-foreground">
                            {getSongTitle(shortcut)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={shortcut.is_active}
                            onCheckedChange={(checked) => 
                              handleToggleShortcut(shortcut.id, checked)
                            }
                          />
                          <span className="text-sm text-muted-foreground">
                            {shortcut.is_active ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTestShortcut(shortcut)}
                          >
                            <TestTube className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditShortcut(shortcut)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteShortcut(shortcut.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingShortcut ? 'Editar Atalho' : 'Novo Atalho'}
            </DialogTitle>
            <DialogDescription>
              Configure um atalho de teclado para acesso rápido
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4" onKeyDown={handleKeyCapture}>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  placeholder="Ex: Hino Nacional"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="key">Combinação de Teclas</Label>
                <div className="flex gap-2">
                  <Input
                    id="key"
                    placeholder="Ex: F1, Ctrl+1, Alt+H"
                    value={formData.key_combination}
                    onChange={(e) => setFormData(prev => ({ ...prev, key_combination: e.target.value }))}
                    className={capturingKey ? 'border-blue-500' : ''}
                  />
                  <Button
                    type="button"
                    variant={capturingKey ? 'default' : 'outline'}
                    onClick={() => setCapturingKey(!capturingKey)}
                  >
                    {capturingKey ? 'Capturando...' : 'Capturar'}
                  </Button>
                </div>
                {capturingKey && (
                  <p className="text-xs text-blue-600">
                    Pressione a combinação de teclas desejada
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Input
                id="description"
                placeholder="Descrição do atalho"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Pasta de Música</Label>
              <Select value={selectedFolder} onValueChange={setSelectedFolder}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MUSIC_FOLDERS.map((folder) => (
                    <SelectItem key={folder.value} value={folder.value}>
                      {folder.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Música Específica (opcional)</Label>
              <Select 
                value={formData.song_id || 'none'} 
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  song_id: value === 'none' ? undefined : value,
                  folder: value !== 'none' ? selectedFolder : prev.folder
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma música ou deixe vazio para pasta completa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Pasta completa (aleatório)</SelectItem>
                  {songs.map((song) => (
                    <SelectItem key={song.id} value={song.id}>
                      {song.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="active">Atalho ativo</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button onClick={handleSaveShortcut}>
              <Save className="h-4 w-4 mr-2" />
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Dialog */}
      {testSong && (
        <AudioDialog
          open={testDialogOpen}
          title="Teste de Atalho"
          icon={<TestTube className="h-5 w-5 text-blue-600" />}
          song={testSong}
          onClose={handleTestDialogClose}
          showMinimizeButton={false}
        />
      )}
    </div>
  )
}
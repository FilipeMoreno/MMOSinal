import React from 'react'
import { Edit, Save, X, Play, Square } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Switch } from './ui/switch'
import { useToast } from '../hooks/useToast'
import type { Shortcut, Song, MusicFolder } from '@/shared/types'

interface EditShortcutDialogProps {
  open: boolean
  shortcut: Shortcut | null
  onClose: () => void
  onShortcutUpdated?: () => void
}

const MUSIC_FOLDERS = [
  { value: 'sinal', label: 'Sinal Principal' },
  { value: 'oracao', label: 'Oração' },
  { value: 'hinos', label: 'Hinos' },
  { value: 'entrada', label: 'Entrada' },
  { value: 'especiais', label: 'Especiais' },
  { value: 'emergencia', label: 'Emergência' }
] as const

interface ShortcutFormData {
  name: string
  description: string
  key_combination: string
  song_id?: string
  folder?: MusicFolder
  is_active: boolean
}

export function EditShortcutDialog({ open, shortcut, onClose, onShortcutUpdated }: EditShortcutDialogProps) {
  const { toast } = useToast()
  const [songs, setSongs] = React.useState<Song[]>([])
  const [selectedFolder, setSelectedFolder] = React.useState<MusicFolder>('sinal')
  const [loading, setLoading] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [formData, setFormData] = React.useState<ShortcutFormData>({
    name: '',
    description: '',
    key_combination: '',
    is_active: true
  })
  const [capturingKey, setCapturingKey] = React.useState(false)
  const [previewPlaying, setPreviewPlaying] = React.useState(false)

  // Load shortcut data when dialog opens
  React.useEffect(() => {
    if (open && shortcut) {
      setFormData({
        name: shortcut.name,
        description: shortcut.description || '',
        key_combination: shortcut.key_combination,
        song_id: shortcut.song_id,
        folder: shortcut.folder,
        is_active: shortcut.is_active
      })
      
      if (shortcut.folder) {
        setSelectedFolder(shortcut.folder)
      }
    }
  }, [open, shortcut])

  // Load songs when folder changes
  React.useEffect(() => {
    if (selectedFolder) {
      loadSongs()
    }
  }, [selectedFolder])

  const loadSongs = async () => {
    if (!window.electronAPI?.database) return

    try {
      setLoading(true)
      const folderSongs = await window.electronAPI.database.getSongsByFolder(selectedFolder)
      setSongs(folderSongs)
    } catch (error) {
      console.error('Error loading songs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!shortcut || !window.electronAPI?.database) return

    // Validation
    if (!formData.name.trim()) {
      toast({
        title: 'Erro',
        description: 'Nome do atalho é obrigatório',
        variant: 'destructive'
      })
      return
    }

    if (!formData.key_combination.trim()) {
      toast({
        title: 'Erro', 
        description: 'Combinação de teclas é obrigatória',
        variant: 'destructive'
      })
      return
    }

    try {
      setSaving(true)

      const updatedShortcut = {
        ...shortcut,
        name: formData.name.trim(),
        description: formData.description.trim(),
        key_combination: formData.key_combination.trim().toUpperCase(),
        song_id: formData.song_id || null,
        folder: selectedFolder,
        is_active: formData.is_active
      }

      await window.electronAPI.database.updateShortcut(updatedShortcut)

      toast({
        title: 'Sucesso',
        description: 'Atalho atualizado com sucesso'
      })

      onShortcutUpdated?.()
      onClose()
    } catch (error) {
      console.error('Error updating shortcut:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao atualizar atalho',
        variant: 'destructive'
      })
    } finally {
      setSaving(false)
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
    
    const key = e.key.toUpperCase()
    if (key !== 'CONTROL' && key !== 'ALT' && key !== 'SHIFT') {
      keys.push(key === ' ' ? 'Space' : key)
    }
    
    if (keys.length > 0) {
      const combination = keys.join('+')
      setFormData(prev => ({ ...prev, key_combination: combination }))
      setCapturingKey(false)
    }
  }

  const handlePreviewSong = async () => {
    if (!formData.song_id || !window.electronAPI?.audio) return

    try {
      if (previewPlaying) {
        await window.electronAPI.audio.stop()
        setPreviewPlaying(false)
      } else {
        const song = songs.find(s => s.id === formData.song_id)
        if (song) {
          await window.electronAPI.audio.playSong(song)
          setPreviewPlaying(true)
          
          // Auto-stop preview after 10 seconds
          setTimeout(() => {
            handleStopPreview()
          }, 10000)
        }
      }
    } catch (error) {
      console.error('Error previewing song:', error)
      toast({
        title: 'Erro',
        description: 'Erro ao reproduzir preview',
        variant: 'destructive'
      })
    }
  }

  const handleStopPreview = async () => {
    if (!window.electronAPI?.audio) return
    
    try {
      await window.electronAPI.audio.stop()
      setPreviewPlaying(false)
    } catch (error) {
      console.error('Error stopping preview:', error)
    }
  }

  // Stop preview when dialog closes
  React.useEffect(() => {
    if (!open && previewPlaying) {
      handleStopPreview()
    }
  }, [open, previewPlaying])

  if (!shortcut) return null

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Editar Atalho
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Nome do atalho"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Descrição do atalho"
            />
          </div>

          {/* Key Combination */}
          <div className="space-y-2">
            <Label htmlFor="keys">Combinação de Teclas</Label>
            <div className="flex gap-2">
              <Input
                id="keys"
                value={formData.key_combination}
                onChange={(e) => setFormData(prev => ({ ...prev, key_combination: e.target.value }))}
                placeholder="Ex: Ctrl+F1"
                onKeyDown={handleKeyCapture}
                className={capturingKey ? 'border-primary' : ''}
              />
              <Button
                type="button"
                variant={capturingKey ? "default" : "outline"}
                onClick={() => setCapturingKey(!capturingKey)}
                className="whitespace-nowrap"
              >
                {capturingKey ? 'Pressione...' : 'Capturar'}
              </Button>
            </div>
          </div>

          {/* Folder */}
          <div className="space-y-2">
            <Label htmlFor="folder">Pasta</Label>
            <Select value={selectedFolder} onValueChange={(value) => setSelectedFolder(value as MusicFolder)}>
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

          {/* Song Selection */}
          <div className="space-y-2">
            <Label htmlFor="song">Música (Opcional)</Label>
            <div className="flex gap-2">
              <Select 
                value={formData.song_id || 'folder'} 
                onValueChange={(value) => setFormData(prev => ({ 
                  ...prev, 
                  song_id: value === 'folder' ? undefined : value 
                }))}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="folder">Pasta completa (aleatório)</SelectItem>
                  {songs.map((song) => (
                    <SelectItem key={song.id} value={song.id}>
                      {song.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {formData.song_id && (
                <Button
                  type="button"
                  variant={previewPlaying ? "default" : "outline"}
                  size="sm"
                  onClick={handlePreviewSong}
                  className="whitespace-nowrap"
                >
                  {previewPlaying ? (
                    <>
                      <Square className="h-3 w-3 mr-1" />
                      Parar
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 mr-1" />
                      Preview
                    </>
                  )}
                </Button>
              )}
            </div>
            {previewPlaying && (
              <p className="text-xs text-muted-foreground">
                ▶️ Reproduzindo preview (para automaticamente em 10s)
              </p>
            )}
          </div>

          {/* Active Switch */}
          <div className="flex items-center justify-between">
            <Label htmlFor="active">Ativo</Label>
            <Switch
              id="active"
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving} className="flex-1">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
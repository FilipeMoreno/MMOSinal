import React from 'react'
import { Check, Music, Play, X, Pause, Square, Volume2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Checkbox } from './ui/checkbox'
import { ScrollArea } from './ui/scroll-area'
import { Slider } from './ui/slider'
import type { Song, MusicFolder } from '@/shared/types'

interface ManualSignalDialogProps {
  open: boolean
  onClose: () => void
  onPlay: (songs: Song[]) => void
}

interface FolderSongs {
  [key: string]: Song[]
}

interface PreviewAudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

const folderLabels: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais'
}

export function ManualSignalDialog({ open, onClose, onPlay }: ManualSignalDialogProps) {
  const [folderSongs, setFolderSongs] = React.useState<FolderSongs>({})
  const [selectedSongs, setSelectedSongs] = React.useState<Song[]>([])
  const [activeFolder, setActiveFolder] = React.useState<MusicFolder>('sinal')
  const [customFolders, setCustomFolders] = React.useState<Record<string, string>>({})
  const [loading, setLoading] = React.useState(false)
  
  // Preview audio player state
  const [previewAudio, setPreviewAudio] = React.useState<PreviewAudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })
  const [previewSong, setPreviewSong] = React.useState<Song | null>(null)

  React.useEffect(() => {
    if (open) {
      loadAllSongs()
    } else {
      // Reset when dialog closes
      setSelectedSongs([])
      setActiveFolder('sinal')
      stopPreview()
    }
  }, [open])

  // Update preview audio state
  React.useEffect(() => {
    if (!open) return

    const updatePreviewState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        // Check if we have a preview playing
        if (previewSong) {
          const state = await window.electronAPI.audio.getState()
          const currentSong = await window.electronAPI.audio.getCurrentSong()
          
          // Only update if this is our preview song
          if (currentSong && currentSong.id === previewSong.id) {
            setPreviewAudio(state)
          }
        }
      } catch (error) {
        console.error('Error updating preview state:', error)
      }
    }

    const interval = setInterval(updatePreviewState, 250)
    return () => clearInterval(interval)
  }, [open, previewSong])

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

  const handleSelectAll = (folder: string) => {
    const songs = folderSongs[folder] || []
    const allSelected = songs.every(song => isSongSelected(song))
    
    if (allSelected) {
      // Deselect all songs from this folder
      const songsToRemove = songs.map(s => s.id)
      setSelectedSongs(prev => prev.filter(s => !songsToRemove.includes(s.id)))
    } else {
      // Select all songs from this folder
      const songsToAdd = songs.filter(song => !isSongSelected(song))
      setSelectedSongs(prev => [...prev, ...songsToAdd])
    }
  }

  // Preview audio controls
  const playPreview = async (song: Song) => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.playSong(song)
      setPreviewSong(song)
    } catch (error) {
      console.error('Error playing preview:', error)
    }
  }

  const pausePreview = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.pause()
    } catch (error) {
      console.error('Error pausing preview:', error)
    }
  }

  const resumePreview = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.resume()
    } catch (error) {
      console.error('Error resuming preview:', error)
    }
  }

  const stopPreview = async () => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.stop()
      setPreviewSong(null)
      setPreviewAudio({
        isPlaying: false,
        volume: 80,
        position: 0,
        duration: 0,
        isPaused: false
      })
    } catch (error) {
      console.error('Error stopping preview:', error)
    }
  }

  const setPreviewVolume = async (volume: number) => {
    if (!window.electronAPI?.audio) return

    try {
      await window.electronAPI.audio.setVolume(volume)
      setPreviewAudio(prev => ({ ...prev, volume }))
    } catch (error) {
      console.error('Error setting preview volume:', error)
    }
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handlePlay = () => {
    if (selectedSongs.length > 0) {
      stopPreview() // Stop any preview before playing
      onPlay(selectedSongs)
      onClose()
    }
  }

  const getFolderLabel = (folder: string): string => {
    return folderLabels[folder as MusicFolder] || customFolders[folder] || folder
  }

  const availableFolders = Object.keys(folderSongs).filter(folder => folderSongs[folder].length > 0)

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Carregando músicas...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Music className="h-5 w-5" />
            Sinal Manual - Selecionar Músicas
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0">
          {/* Selected Songs Counter */}
          <div className="mb-4 p-3 bg-muted rounded-lg">
            <p className="text-sm">
              <strong>{selectedSongs.length}</strong> música{selectedSongs.length !== 1 ? 's' : ''} selecionada{selectedSongs.length !== 1 ? 's' : ''}
            </p>
            {selectedSongs.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedSongs.map((song, index) => (
                  <span key={song.id} className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-xs rounded">
                    {song.title}
                    <button
                      onClick={() => toggleSongSelection(song)}
                      className="hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Folder Tabs */}
          <Tabs value={activeFolder} onValueChange={(value) => setActiveFolder(value as MusicFolder)} className="flex-1 flex flex-col min-h-0">
            <TabsList className="grid grid-cols-5 h-auto">
              {availableFolders.slice(0, 5).map((folder) => (
                <TabsTrigger key={folder} value={folder} className="text-xs px-2 py-1">
                  {getFolderLabel(folder)}
                </TabsTrigger>
              ))}
            </TabsList>

            {availableFolders.map((folder) => (
              <TabsContent key={folder} value={folder} className="flex-1 min-h-0">
                <div className="space-y-4 h-full flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{getFolderLabel(folder)}</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSelectAll(folder)}
                    >
                      {folderSongs[folder]?.every(song => isSongSelected(song)) ? 'Desmarcar Todas' : 'Selecionar Todas'}
                    </Button>
                  </div>

                  <ScrollArea className="flex-1">
                    <div className="space-y-2">
                      {(folderSongs[folder] || []).map((song) => (
                        <Card key={song.id} className={`transition-colors ${
                          isSongSelected(song) ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'
                        }`}>
                          <CardContent className="p-3 flex items-center space-x-3">
                            <Checkbox
                              checked={isSongSelected(song)}
                              onChange={() => toggleSongSelection(song)}
                            />
                            <div 
                              className="flex-1 min-w-0 cursor-pointer"
                              onClick={() => toggleSongSelection(song)}
                            >
                              <p className="font-medium truncate">{song.title}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {song.filename}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  playPreview(song)
                                }}
                                className="h-8 w-8 p-0"
                              >
                                <Play className="h-3 w-3" />
                              </Button>
                              <div className="text-xs text-muted-foreground">
                                {song.duration > 0 && (
                                  <span>
                                    {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Preview Audio Player */}
        {previewSong && (
          <div className="pt-4 border-t">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Volume2 className="h-4 w-4" />
                  Preview: {previewSong.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Progress bar */}
                <div className="space-y-1">
                  <Slider
                    value={[previewAudio.duration > 0 ? (previewAudio.position / previewAudio.duration) * 100 : 0]}
                    onValueChange={async (value) => {
                      if (previewAudio.duration > 0 && window.electronAPI?.audio?.seek) {
                        const newPosition = (value[0] / 100) * previewAudio.duration
                        try {
                          await window.electronAPI.audio.seek(newPosition)
                          setPreviewAudio(prev => ({ ...prev, position: newPosition }))
                        } catch (error) {
                          console.error('Error seeking preview:', error)
                        }
                      }
                    }}
                    max={100}
                    step={0.1}
                    className="w-full cursor-pointer"
                    disabled={previewAudio.duration === 0}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatTime(previewAudio.position)}</span>
                    <span>{formatTime(previewAudio.duration)}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={previewAudio.isPlaying ? pausePreview : resumePreview}
                    >
                      {previewAudio.isPlaying ? (
                        <Pause className="h-3 w-3" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={stopPreview}
                    >
                      <Square className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  {/* Volume control */}
                  <div className="flex items-center gap-2 flex-1 max-w-32 ml-4">
                    <Volume2 className="h-3 w-3" />
                    <Slider
                      value={[previewAudio.volume]}
                      onValueChange={(value) => setPreviewVolume(value[0])}
                      max={100}
                      step={1}
                      className="flex-1"
                    />
                    <span className="text-xs text-muted-foreground w-8">
                      {Math.round(previewAudio.volume)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handlePlay}
            disabled={selectedSongs.length === 0}
            className="flex items-center gap-2"
          >
            <Play className="h-4 w-4" />
            Reproduzir {selectedSongs.length > 0 && `(${selectedSongs.length})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
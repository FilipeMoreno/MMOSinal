import React from 'react'
import { Bell, Play, Pause, Square, Volume2, Music, Check, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Checkbox } from './ui/checkbox'
import { ScrollArea } from './ui/scroll-area'
import { Slider } from './ui/slider'
import type { Song, MusicFolder } from '@/shared/types'

interface FolderSongs {
  [key: string]: Song[]
}

interface AudioState {
  isPlaying: boolean
  currentSong?: Song
  volume: number
  position: number
  duration: number
  isPaused: boolean
}

interface SinalManualDialogProps {
  open: boolean
  onClose: () => void
  onMinimize: () => void
  onForceClose?: () => void
}

const folderLabels: Record<MusicFolder, string> = {
  sinal: 'Sinal Principal',
  oracao: 'Oração',
  hinos: 'Hinos',
  entrada: 'Entrada',
  especiais: 'Especiais'
}

export function SinalManualDialog({ open, onClose, onMinimize, onForceClose }: SinalManualDialogProps) {
  const [folderSongs, setFolderSongs] = React.useState<FolderSongs>({})
  const [selectedSongs, setSelectedSongs] = React.useState<Song[]>([])
  const [activeFolder, setActiveFolder] = React.useState<MusicFolder>('sinal')
  const [customFolders, setCustomFolders] = React.useState<Record<string, string>>({})
  const [loading, setLoading] = React.useState(false)
  
  // Audio player state
  const [audioState, setAudioState] = React.useState<AudioState>({
    isPlaying: false,
    volume: 80,
    position: 0,
    duration: 0,
    isPaused: false
  })
  const [currentPlayingIndex, setCurrentPlayingIndex] = React.useState(0)
  
  // Persistent state for when dialog is minimized/reopened
  const dialogStateRef = React.useRef<{
    selectedSongs: Song[]
    currentPlayingIndex: number
    activeFolder: MusicFolder
  } | null>(null)

  React.useEffect(() => {
    if (open) {
      loadAllSongs()
      
      // Restore previous state if available
      if (dialogStateRef.current) {
        setSelectedSongs(dialogStateRef.current.selectedSongs)
        setCurrentPlayingIndex(dialogStateRef.current.currentPlayingIndex)
        setActiveFolder(dialogStateRef.current.activeFolder)
      } else {
        setSelectedSongs([])
        setActiveFolder('sinal')
      }
    }
  }, [open])

  // Update audio state
  React.useEffect(() => {
    if (!open) return

    const updateAudioState = async () => {
      if (!window.electronAPI?.audio) return

      try {
        const state = await window.electronAPI.audio.getState()
        const currentSong = await window.electronAPI.audio.getCurrentSong()
        
        setAudioState({ ...state, currentSong })
      } catch (error) {
        console.error('Error updating audio state:', error)
      }
    }

    const interval = setInterval(updateAudioState, 250)
    updateAudioState()

    return () => clearInterval(interval)
  }, [open])

  const loadAllSongs = async () => {
    if (!window.electronAPI) return

    try {
      setLoading(true)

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
      const songsToRemove = songs.map(s => s.id)
      setSelectedSongs(prev => prev.filter(s => !songsToRemove.includes(s.id)))
    } else {
      const songsToAdd = songs.filter(song => !isSongSelected(song))
      setSelectedSongs(prev => [...prev, ...songsToAdd])
    }
  }

  // Audio control functions
  const handlePlay = async () => {
    if (selectedSongs.length === 0) return
    if (!window.electronAPI?.audio) return

    try {
      const songToPlay = selectedSongs[currentPlayingIndex]
      await window.electronAPI.audio.playSong(songToPlay)
      
      // Log execution
      await window.electronAPI.database.logExecution({
        song_played: selectedSongs.length === 1 
          ? songToPlay.title 
          : `Playlist (${selectedSongs.length} músicas)`,
        type: 'manual'
      })
    } catch (error) {
      console.error('Error playing song:', error)
    }
  }

  const handlePause = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.pause()
    } catch (error) {
      console.error('Error pausing:', error)
    }
  }

  const handleResume = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.resume()
    } catch (error) {
      console.error('Error resuming:', error)
    }
  }

  const handleStop = async () => {
    if (!window.electronAPI?.audio) return
    try {
      await window.electronAPI.audio.stop()
    } catch (error) {
      console.error('Error stopping:', error)
    }
  }

  const handleNext = async () => {
    if (selectedSongs.length <= 1) return
    
    const nextIndex = (currentPlayingIndex + 1) % selectedSongs.length
    setCurrentPlayingIndex(nextIndex)
    
    const nextSong = selectedSongs[nextIndex]
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.playSong(nextSong)
      } catch (error) {
        console.error('Error playing next song:', error)
      }
    }
  }

  const handlePrevious = async () => {
    if (selectedSongs.length <= 1) return
    
    const prevIndex = currentPlayingIndex === 0 ? selectedSongs.length - 1 : currentPlayingIndex - 1
    setCurrentPlayingIndex(prevIndex)
    
    const prevSong = selectedSongs[prevIndex]
    if (window.electronAPI?.audio) {
      try {
        await window.electronAPI.audio.playSong(prevSong)
      } catch (error) {
        console.error('Error playing previous song:', error)
      }
    }
  }

  const handleVolumeChange = async (value: number[]) => {
    if (!window.electronAPI?.audio) return
    try {
      const volume = value[0]
      await window.electronAPI.audio.setVolume(volume)
      setAudioState(prev => ({ ...prev, volume }))
    } catch (error) {
      console.error('Error setting volume:', error)
    }
  }

  const handleSeek = async (value: number[]) => {
    if (!window.electronAPI?.audio || audioState.duration === 0) return
    try {
      const newPosition = (value[0] / 100) * audioState.duration
      await window.electronAPI.audio.seek(newPosition)
      setAudioState(prev => ({ ...prev, position: newPosition }))
    } catch (error) {
      console.error('Error seeking:', error)
    }
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getFolderLabel = (folder: string): string => {
    return folderLabels[folder as MusicFolder] || customFolders[folder] || folder
  }

  const handleMinimize = () => {
    // Save current state
    dialogStateRef.current = {
      selectedSongs: [...selectedSongs],
      currentPlayingIndex,
      activeFolder
    }
    onMinimize()
  }

  const handleClose = () => {
    // If there are selected songs, show popup instead of clearing state
    if (selectedSongs.length > 0) {
      // Save current state for popup
      dialogStateRef.current = {
        selectedSongs: [...selectedSongs],
        currentPlayingIndex,
        activeFolder
      }
      // Trigger popup by calling minimize instead of close
      onMinimize()
    } else {
      // No selections, clear state and close
      dialogStateRef.current = null
      onClose()
    }
  }

  const availableFolders = Object.keys(folderSongs).filter(folder => folderSongs[folder].length > 0)
  const currentSong = selectedSongs[currentPlayingIndex]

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
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Sinal Manual
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="space-y-4 pr-6">
            {/* Selected Songs Counter */}
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>{selectedSongs.length}</strong> música{selectedSongs.length !== 1 ? 's' : ''} selecionada{selectedSongs.length !== 1 ? 's' : ''}
              </p>
              {selectedSongs.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {selectedSongs.map((song, index) => (
                    <span 
                      key={song.id} 
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded ${
                        index === currentPlayingIndex ? 'bg-primary text-primary-foreground' : 'bg-primary/10'
                      }`}
                    >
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

            {/* Audio Player */}
            {selectedSongs.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Music className="h-4 w-4" />
                    Player - {currentSong?.title || 'Nenhuma música'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Progress */}
                  <div className="space-y-2">
                    <Slider
                      value={[audioState.duration > 0 ? (audioState.position / audioState.duration) * 100 : 0]}
                      onValueChange={handleSeek}
                      max={100}
                      step={0.1}
                      className="w-full cursor-pointer"
                      disabled={audioState.duration === 0}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{formatTime(audioState.position)}</span>
                      <span>{formatTime(audioState.duration)}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-center gap-2">
                    {selectedSongs.length > 1 && (
                      <Button variant="outline" size="sm" onClick={handlePrevious}>
                        ⏮
                      </Button>
                    )}
                    
                    <Button 
                      size="sm" 
                      onClick={audioState.isPlaying ? handlePause : (audioState.isPaused ? handleResume : handlePlay)}
                    >
                      {audioState.isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleStop}
                      disabled={!audioState.isPlaying && !audioState.isPaused}
                    >
                      <Square className="h-4 w-4" />
                    </Button>

                    {selectedSongs.length > 1 && (
                      <Button variant="outline" size="sm" onClick={handleNext}>
                        ⏭
                      </Button>
                    )}
                  </div>

                  {/* Volume */}
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4" />
                    <Slider
                      value={[audioState.volume]}
                      onValueChange={handleVolumeChange}
                      max={100}
                      step={1}
                      className="flex-1"
                    />
                    <span className="text-sm w-12">{Math.round(audioState.volume)}%</span>
                  </div>
                </CardContent>
              </Card>
            )}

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
                    <div className="space-y-2 pr-4">
                      {(folderSongs[folder] || []).map((song) => (
                        <Card 
                          key={song.id} 
                          className={`transition-colors cursor-pointer ${
                            isSongSelected(song) ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'
                          }`}
                          onClick={() => toggleSongSelection(song)}
                        >
                          <CardContent className="p-3 flex items-center space-x-3">
                            <Checkbox
                              checked={isSongSelected(song)}
                              readOnly
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{song.title}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {song.filename}
                              </p>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {song.duration > 0 && (
                                <span>
                                  {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                                </span>
                              )}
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
        </ScrollArea>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleMinimize} className="flex-1">
            Minimizar
          </Button>
          <Button variant="outline" onClick={handleClose} className="flex-1">
            {selectedSongs.length > 0 ? 'Minimizar' : 'Fechar'}
          </Button>
          {selectedSongs.length > 0 && onForceClose && (
            <Button 
              variant="outline" 
              onClick={() => {
                dialogStateRef.current = null
                onForceClose()
              }} 
              className="flex-1"
            >
              Fechar Tudo
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
import React from 'react'
import { Bell, Play, Pause, Square, Volume2, Music, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Checkbox } from './ui/checkbox'
import { ScrollArea } from './ui/scroll-area'
import { Slider } from './ui/slider'
import { ManualAudioProvider, useManualAudio } from '../hooks/useManualAudio'
import { MusicSelectionProvider, useMusicSelection, usePersistentSelection } from '../hooks/useMusicSelection'
import type { Song, MusicFolder } from '@/shared/types'

interface SinalManualDialogProps {
  open: boolean
  onClose: () => void
  onMinimize: () => void
  onForceClose?: () => void
  specificFolder?: MusicFolder // Pasta específica para filtrar
}

// Internal component that uses the hooks
function SinalManualDialogContent({ open, onClose, onMinimize, onForceClose, specificFolder }: SinalManualDialogProps) {
  // Use custom hooks for state management
  const audio = useManualAudio()
  const music = useMusicSelection()
  const persistentState = usePersistentSelection()

  React.useEffect(() => {
    if (open) {
      music.loadAllSongs()
      
      // Restore previous state if available
      const savedState = persistentState.restoreState()
      if (savedState) {
        // Restore the selected songs to music selection
        savedState.selectedSongs.forEach(song => {
          if (!music.isSongSelected(song)) {
            music.toggleSongSelection(song)
          }
        })
        audio.setSelectedSongs(savedState.selectedSongs)
        audio.setCurrentIndex(savedState.currentPlayingIndex)
        music.setActiveFolder(savedState.activeFolder)
      } else {
        music.clearSelection()
        // Usa pasta específica se fornecida, senão usa 'sinal'
        music.setActiveFolder(specificFolder || 'sinal')
      }
    }
  }, [open])

  // Sync selected songs with audio player
  React.useEffect(() => {
    audio.setSelectedSongs(music.selectedSongs)
  }, [music.selectedSongs])

  const handleMinimize = () => {
    // Save current state
    persistentState.saveState(music.selectedSongs, audio.currentPlayingIndex, music.activeFolder)
    onMinimize()
  }

  const handleClose = () => {
    // If there are selected songs, show popup instead of clearing state
    if (music.selectedSongs.length > 0) {
      // Save current state for popup
      persistentState.saveState(music.selectedSongs, audio.currentPlayingIndex, music.activeFolder)
      // Trigger popup by calling minimize instead of close
      onMinimize()
    } else {
      // No selections, clear state and close
      persistentState.clearState()
      onClose()
    }
  }

  const handleSelectSong = (songIndex: number) => {
    audio.setCurrentIndex(songIndex)
    // If audio is playing, immediately switch to the selected song
    if (audio.audioState.isPlaying) {
      audio.play()
    }
  }

  const availableFolders = music.getAvailableFolders()
  const currentSong = audio.getCurrentSong()

  if (music.loading) {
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

  // Custom close handler for when clicking outside
  const handleDialogOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      // Use the same logic as handleClose when dialog is closed externally
      handleClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Sinal Manual
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex flex-col">
          <ScrollArea className="flex-none max-h-[40vh]">
            <div className="space-y-4 pr-6">
            {/* Selected Songs Counter */}
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>{music.selectedSongs.length}</strong> música{music.selectedSongs.length !== 1 ? 's' : ''} selecionada{music.selectedSongs.length !== 1 ? 's' : ''}
              </p>
              {music.selectedSongs.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {music.selectedSongs.map((song, index) => (
                    <span 
                      key={song.id} 
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded cursor-pointer transition-colors ${
                        index === audio.currentPlayingIndex 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-primary/10 hover:bg-primary/20'
                      }`}
                      onClick={() => handleSelectSong(index)}
                      title={`Clique para reproduzir: ${song.title}`}
                    >
                      {song.title}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          music.toggleSongSelection(song)
                        }}
                        className="hover:text-red-500 ml-1"
                        title="Remover da seleção"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Audio Player */}
            {music.selectedSongs.length > 0 && (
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
                      value={[audio.audioState.duration > 0 ? (audio.audioState.position / audio.audioState.duration) * 100 : 0]}
                      onValueChange={(value) => audio.seek((value[0] / 100) * audio.audioState.duration)}
                      max={100}
                      step={0.1}
                      className="w-full cursor-pointer"
                      disabled={audio.audioState.duration === 0}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{audio.formatTime(audio.audioState.position)}</span>
                      <span>{audio.formatTime(audio.audioState.duration)}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-center gap-2">
                    {music.selectedSongs.length > 1 && (
                      <Button variant="outline" size="sm" onClick={audio.previous}>
                        ⏮
                      </Button>
                    )}
                    
                    <Button 
                      size="sm" 
                      onClick={audio.audioState.isPlaying ? audio.pause : (audio.audioState.isPaused ? audio.resume : audio.play)}
                    >
                      {audio.audioState.isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={audio.stop}
                      disabled={!audio.audioState.isPlaying && !audio.audioState.isPaused}
                    >
                      <Square className="h-4 w-4" />
                    </Button>

                    {music.selectedSongs.length > 1 && (
                      <Button variant="outline" size="sm" onClick={audio.next}>
                        ⏭
                      </Button>
                    )}
                  </div>

                  {/* Volume */}
                  <div className="flex items-center gap-2">
                    <Volume2 className="h-4 w-4" />
                    <Slider
                      value={[audio.audioState.volume]}
                      onValueChange={(value) => audio.setVolume(value[0])}
                      max={100}
                      step={1}
                      className="flex-1"
                    />
                    <span className="text-sm w-12">{Math.round(audio.audioState.volume)}%</span>
                  </div>
                </CardContent>
              </Card>
            )}

            </div>
          </ScrollArea>

          {/* Folder Tabs - Now with separate scroll */}
          <div className="flex-1 min-h-0 mt-4">
            <Tabs value={music.activeFolder} onValueChange={(value) => music.setActiveFolder(value as MusicFolder)} className="h-full flex flex-col">
              {/* Só mostra tabs se não for pasta específica */}
              {!specificFolder && (
                <TabsList className="grid grid-cols-5 h-auto mb-4">
                  {availableFolders.slice(0, 5).map((folder) => (
                    <TabsTrigger key={folder} value={folder} className="text-xs px-2 py-1">
                      {music.getFolderLabel(folder)}
                    </TabsTrigger>
                  ))}
                </TabsList>
              )}
              
              {/* Mostra título da pasta quando é específica */}
              {specificFolder && (
                <div className="mb-4 text-center">
                  <h3 className="text-lg font-semibold">{music.getFolderLabel(specificFolder)}</h3>
                  <p className="text-sm text-muted-foreground">Atalho personalizado</p>
                </div>
              )}

              {availableFolders.map((folder) => (
                <TabsContent key={folder} value={folder} className="flex-1 min-h-0">
                  <div className="space-y-4 h-full flex flex-col">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium">{music.getFolderLabel(folder)}</h3>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => music.selectAllInFolder(folder)}
                      >
                        {music.isAllSelected(folder) ? 'Desmarcar Todas' : 'Selecionar Todas'}
                      </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2">
                      {(music.folderSongs[folder] || []).map((song) => (
                        <Card 
                          key={song.id} 
                          className={`transition-colors cursor-pointer ${
                            music.isSongSelected(song) ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'
                          }`}
                          onClick={() => music.toggleSongSelection(song)}
                        >
                          <CardContent className="p-3 flex items-center space-x-3">
                            <Checkbox
                              checked={music.isSongSelected(song)}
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
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleClose} className="flex-1">
            {music.selectedSongs.length > 0 ? 'Minimizar' : 'Fechar'}
          </Button>
          {music.selectedSongs.length > 0 && onForceClose && (
            <Button 
              variant="outline" 
              onClick={() => {
                persistentState.clearState()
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

// Main component that provides the context
export function SinalManualDialog({ open, onClose, onMinimize, onForceClose, specificFolder }: SinalManualDialogProps) {
  return (
    <MusicSelectionProvider>
      <ManualAudioProvider isActive={open}>
        <SinalManualDialogContent
          open={open}
          onClose={onClose}
          onMinimize={onMinimize}
          onForceClose={onForceClose}
          specificFolder={specificFolder}
        />
      </ManualAudioProvider>
    </MusicSelectionProvider>
  )
}
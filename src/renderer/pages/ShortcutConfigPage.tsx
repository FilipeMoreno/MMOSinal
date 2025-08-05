import React from 'react'
import { ArrowLeft, Music, Play, Settings } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Label } from '../components/ui/label'
import type { Song } from '@/shared/types'

interface ShortcutConfigPageProps {
  onNavigateBack: () => void
}

interface ShortcutConfig {
  nacional?: string
  colegio?: string
  oracao?: string
  entrada?: string
}

export default function ShortcutConfigPage({ onNavigateBack }: ShortcutConfigPageProps) {
  const [shortcuts, setShortcuts] = React.useState<ShortcutConfig>({})
  const [hinosSongs, setHinosSongs] = React.useState<Song[]>([])
  const [oracaoSongs, setOracaoSongs] = React.useState<Song[]>([])
  const [entradaSongs, setEntradaSongs] = React.useState<Song[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    if (!window.electronAPI) return

    try {
      setLoading(true)

      // Carrega configurações existentes
      const [nacional, colegio, oracao, entrada] = await Promise.all([
        window.electronAPI.database.getSetting('shortcut_nacional'),
        window.electronAPI.database.getSetting('shortcut_colegio'),
        window.electronAPI.database.getSetting('shortcut_oracao'),
        window.electronAPI.database.getSetting('shortcut_entrada')
      ])

      setShortcuts({
        nacional: nacional || '',
        colegio: colegio || '',
        oracao: oracao || '',
        entrada: entrada || ''
      })

      // Carrega listas de músicas
      const [hinosData, oracaoData, entradaData] = await Promise.all([
        window.electronAPI.database.getSongsByFolder('hinos'),
        window.electronAPI.database.getSongsByFolder('oracao'),
        window.electronAPI.database.getSongsByFolder('entrada')
      ])

      setHinosSongs(hinosData)
      setOracaoSongs(oracaoData)
      setEntradaSongs(entradaData)
    } catch (error) {
      console.error('Error loading shortcut config:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleShortcutChange = async (type: keyof ShortcutConfig, songId: string) => {
    try {
      await window.electronAPI.database.setSetting(`shortcut_${type}`, songId)
      setShortcuts(prev => ({ ...prev, [type]: songId }))
      console.log(`Updated shortcut ${type} to song ${songId}`)
    } catch (error) {
      console.error(`Error updating shortcut ${type}:`, error)
    }
  }

  const getSongTitle = (songs: Song[], songId: string): string => {
    const song = songs.find(s => s.id === songId)
    return song ? song.title : 'Selecionar música...'
  }

  const handleTestShortcut = async (type: keyof ShortcutConfig) => {
    const songId = shortcuts[type]
    if (!songId || !window.electronAPI?.audio) return

    try {
      // Encontra a música
      let songs: Song[] = []
      if (type === 'nacional' || type === 'colegio') {
        songs = hinosSongs
      } else if (type === 'oracao') {
        songs = oracaoSongs
      } else if (type === 'entrada') {
        songs = entradaSongs
      }

      const song = songs.find(s => s.id === songId)
      if (song) {
        await window.electronAPI.audio.playSong(song)
        console.log(`Testing shortcut ${type}: ${song.title}`)
      }
    } catch (error) {
      console.error(`Error testing shortcut ${type}:`, error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <header className="mb-8 flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={onNavigateBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-primary">Configurar Atalhos</h1>
            <p className="text-muted-foreground mt-1">Configure as músicas dos botões de atalho</p>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Hino Nacional */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Music className="h-5 w-5" />
                Hino Nacional
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nacional">Música Selecionada:</Label>
                <Select
                  value={shortcuts.nacional || 'none'}
                  onValueChange={(value) => handleShortcutChange('nacional', value === 'none' ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar música..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma música selecionada</SelectItem>
                    {hinosSongs.map((song) => (
                      <SelectItem key={song.id} value={song.id}>
                        {song.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                onClick={() => handleTestShortcut('nacional')}
                disabled={!shortcuts.nacional}
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                Testar
              </Button>
            </CardContent>
          </Card>

          {/* Hino do Colégio */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-lg">🏫</span>
                Hino do Colégio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="colegio">Música Selecionada:</Label>
                <Select
                  value={shortcuts.colegio || 'none'}
                  onValueChange={(value) => handleShortcutChange('colegio', value === 'none' ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar música..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma música selecionada</SelectItem>
                    {hinosSongs.map((song) => (
                      <SelectItem key={song.id} value={song.id}>
                        {song.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                onClick={() => handleTestShortcut('colegio')}
                disabled={!shortcuts.colegio}
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                Testar
              </Button>
            </CardContent>
          </Card>

          {/* Fundo para Oração */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-lg">🙏</span>
                Fundo para Oração
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="oracao">Música Selecionada:</Label>
                <Select
                  value={shortcuts.oracao || 'none'}
                  onValueChange={(value) => handleShortcutChange('oracao', value === 'none' ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar música..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Música aleatória da pasta</SelectItem>
                    {oracaoSongs.map((song) => (
                      <SelectItem key={song.id} value={song.id}>
                        {song.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                onClick={() => handleTestShortcut('oracao')}
                disabled={!shortcuts.oracao}
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                Testar
              </Button>
            </CardContent>
          </Card>

          {/* Música de Entrada */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="text-lg">🎶</span>
                Música de Entrada
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="entrada">Música Selecionada:</Label>
                <Select
                  value={shortcuts.entrada || 'none'}
                  onValueChange={(value) => handleShortcutChange('entrada', value === 'none' ? '' : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar música..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Música aleatória da pasta</SelectItem>
                    {entradaSongs.map((song) => (
                      <SelectItem key={song.id} value={song.id}>
                        {song.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                onClick={() => handleTestShortcut('entrada')}
                disabled={!shortcuts.entrada}
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                Testar
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Informações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground space-y-2">
                <p>
                  • <strong>Hino Nacional/Colégio:</strong> Selecione uma música específica da pasta "hinos"
                </p>
                <p>
                  • <strong>Fundo para Oração:</strong> Selecione uma música específica ou deixe vazio para música aleatória da pasta "oracao"
                </p>
                <p>
                  • <strong>Música de Entrada:</strong> Configuração para botão personalizado (se adicionado)
                </p>
                <p>
                  • Use o botão "Testar" para ouvir a música selecionada
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
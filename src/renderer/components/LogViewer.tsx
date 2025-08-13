import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { RefreshCw, Download, Trash2, Settings } from 'lucide-react'

declare global {
  interface Window {
    electronAPI: {
      logging: {
        getLogFiles(): Promise<string[]>
        readLogFile(filename?: string): Promise<string>
        getRecentLogs(lines?: number): Promise<string>
        clearAllLogs(): Promise<void>
        exportLogs(outputPath: string): Promise<void>
        getConfig(): Promise<any>
        updateConfig(config: any): Promise<{ success: boolean }>
      }
    }
  }
}

export interface LogEntry {
  timestamp: string
  level: string
  context?: string
  message: string
  details?: string
}

const LogViewer: React.FC = () => {
  const [logFiles, setLogFiles] = useState<string[]>([])
  const [selectedFile, setSelectedFile] = useState<string>('current')
  const [logContent, setLogContent] = useState<string>('')
  const [parsedLogs, setParsedLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState<any>({})
  const [showSettings, setShowSettings] = useState(false)

  const loadLogFiles = async () => {
    try {
      const files = await window.electronAPI.logging.getLogFiles()
      setLogFiles(files)
    } catch (error) {
      console.error('Error loading log files:', error)
    }
  }

  const loadLogContent = async (filename?: string) => {
    setLoading(true)
    try {
      let content: string
      if (filename === 'current' || !filename) {
        content = await window.electronAPI.logging.readLogFile()
      } else if (filename === 'recent') {
        content = await window.electronAPI.logging.getRecentLogs(500)
      } else {
        content = await window.electronAPI.logging.readLogFile(filename)
      }
      
      setLogContent(content)
      parseLogContent(content)
    } catch (error) {
      console.error('Error loading log content:', error)
      setLogContent('')
      setParsedLogs([])
    } finally {
      setLoading(false)
    }
  }

  const parseLogContent = (content: string) => {
    if (!content.trim()) {
      setParsedLogs([])
      return
    }

    const lines = content.split('\n').filter(line => line.trim())
    const entries: LogEntry[] = []

    lines.forEach(line => {
      // Parse format: [timestamp] [LEVEL] [context] message | Details: {...}
      const match = line.match(/\[([^\]]+)\] \[([^\]]+)\](?:\s\[([^\]]+)\])?\s(.+?)(?:\s\|\sDetails:\s(.+))?$/)
      
      if (match) {
        const [, timestamp, level, context, message, details] = match
        entries.push({
          timestamp,
          level: level.toLowerCase(),
          context,
          message: message.trim(),
          details
        })
      } else {
        // Fallback for lines that don't match the expected format
        entries.push({
          timestamp: new Date().toISOString(),
          level: 'info',
          message: line,
        })
      }
    })

    // Sort by timestamp, newest first
    entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    setParsedLogs(entries)
  }

  const loadConfig = async () => {
    try {
      const cfg = await window.electronAPI.logging.getConfig()
      setConfig(cfg)
    } catch (error) {
      console.error('Error loading config:', error)
    }
  }

  const handleClearLogs = async () => {
    if (confirm('Tem certeza que deseja limpar todos os logs? Esta ação não pode ser desfeita.')) {
      try {
        await window.electronAPI.logging.clearAllLogs()
        await loadLogContent(selectedFile)
        await loadLogFiles()
      } catch (error) {
        console.error('Error clearing logs:', error)
      }
    }
  }

  const handleExportLogs = async () => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const filename = `mmosinal-logs-${timestamp}.log`
      // In a real implementation, you'd use a file dialog
      await window.electronAPI.logging.exportLogs(`./exports/${filename}`)
      alert(`Logs exportados para: ./exports/${filename}`)
    } catch (error) {
      console.error('Error exporting logs:', error)
    }
  }

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'error': return 'bg-red-100 text-red-800'
      case 'warning': return 'bg-yellow-100 text-yellow-800'
      case 'info': return 'bg-blue-100 text-blue-800'
      case 'debug': return 'bg-gray-100 text-gray-800'
      case 'success': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    try {
      return new Date(timestamp).toLocaleString('pt-BR')
    } catch {
      return timestamp
    }
  }

  useEffect(() => {
    loadLogFiles()
    loadConfig()
    loadLogContent('current')
  }, [])

  useEffect(() => {
    loadLogContent(selectedFile)
  }, [selectedFile])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              📋 Visualizador de Logs
              <Badge variant="outline">{parsedLogs.length} entradas</Badge>
            </CardTitle>
            
            <div className="flex items-center gap-2">
              <Select value={selectedFile} onValueChange={setSelectedFile}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Selecionar arquivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="current">Log Atual</SelectItem>
                  <SelectItem value="recent">Últimas 500 Entradas</SelectItem>
                  {logFiles.map(file => (
                    <SelectItem key={file} value={file}>{file}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => loadLogContent(selectedFile)}
                disabled={loading}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExportLogs}
              >
                <Download className="w-4 h-4" />
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleClearLogs}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowSettings(!showSettings)}
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {showSettings && (
            <Card className="mb-4">
              <CardHeader>
                <CardTitle className="text-sm">Configurações de Log</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div><strong>Nível:</strong> {config.logLevel}</div>
                <div><strong>Max arquivos:</strong> {config.maxLogFiles}</div>
                <div><strong>Tamanho máximo:</strong> {Math.round(config.maxLogSizeBytes / 1024 / 1024)}MB</div>
                <div><strong>Console:</strong> {config.enableConsole ? '✅' : '❌'}</div>
                <div><strong>Arquivo:</strong> {config.enableFile ? '✅' : '❌'}</div>
                <div><strong>Database:</strong> {config.enableDatabase ? '✅' : '❌'}</div>
              </CardContent>
            </Card>
          )}
          
          <ScrollArea className="h-96 w-full">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : parsedLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Nenhum log encontrado
              </div>
            ) : (
              <div className="space-y-2">
                {parsedLogs.map((entry, index) => (
                  <div 
                    key={index} 
                    className="p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <Badge className={getLevelColor(entry.level)}>
                        {entry.level.toUpperCase()}
                      </Badge>
                      
                      {entry.context && (
                        <Badge variant="secondary" className="text-xs">
                          {entry.context}
                        </Badge>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground">
                          {entry.message}
                        </div>
                        
                        {entry.details && (
                          <div className="text-xs text-muted-foreground mt-1 font-mono">
                            {entry.details}
                          </div>
                        )}
                        
                        <div className="text-xs text-muted-foreground mt-1">
                          {formatTimestamp(entry.timestamp)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}

export default LogViewer
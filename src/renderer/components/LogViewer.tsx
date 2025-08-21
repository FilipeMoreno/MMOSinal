import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Input } from './ui/input'
import { RefreshCw, Download, Trash2, Settings, ChevronLeft, ChevronRight, Search } from 'lucide-react'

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

const ITEMS_PER_PAGE = 50
const VIRTUAL_HEIGHT = 400

const LogViewer: React.FC = () => {
  const [logFiles, setLogFiles] = useState<string[]>([])
  const [selectedFile, setSelectedFile] = useState<string>('current')
  const [logContent, setLogContent] = useState<string>('')
  const [parsedLogs, setParsedLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState<any>({})
  const [showSettings, setShowSettings] = useState(false)
  
  // Pagination and filtering state
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [levelFilter, setLevelFilter] = useState<string>('all')
  const [contextFilter, setContextFilter] = useState<string>('all')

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

  // Memoized filtered logs for performance
  const filteredLogs = useMemo(() => {
    let filtered = parsedLogs

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(log => 
        log.message.toLowerCase().includes(searchLower) ||
        log.details?.toLowerCase().includes(searchLower) ||
        log.context?.toLowerCase().includes(searchLower)
      )
    }

    // Apply level filter
    if (levelFilter !== 'all') {
      filtered = filtered.filter(log => log.level.toLowerCase() === levelFilter)
    }

    // Apply context filter
    if (contextFilter !== 'all') {
      filtered = filtered.filter(log => log.context === contextFilter)
    }

    return filtered
  }, [parsedLogs, searchTerm, levelFilter, contextFilter])

  // Memoized paginated logs
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    const endIndex = startIndex + ITEMS_PER_PAGE
    return filteredLogs.slice(startIndex, endIndex)
  }, [filteredLogs, currentPage])

  // Calculate pagination info
  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE)
  const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, filteredLogs.length)

  // Get unique levels and contexts for filtering
  const availableLevels = useMemo(() => {
    const levels = new Set(parsedLogs.map(log => log.level.toLowerCase()))
    return Array.from(levels).sort()
  }, [parsedLogs])

  const availableContexts = useMemo(() => {
    const contexts = new Set(parsedLogs.map(log => log.context).filter(Boolean))
    return Array.from(contexts).sort()
  }, [parsedLogs])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, levelFilter, contextFilter])

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page)
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value)
  }, [])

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
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                📋 Visualizador de Logs
                <Badge variant="outline">{parsedLogs.length} total</Badge>
                {filteredLogs.length !== parsedLogs.length && (
                  <Badge variant="secondary">{filteredLogs.length} filtradas</Badge>
                )}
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

            {/* Filter Controls */}
            <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar nos logs..."
                  value={searchTerm}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-64"
                />
              </div>
              
              <Select value={levelFilter} onValueChange={setLevelFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Nível" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {availableLevels.map(level => (
                    <SelectItem key={level} value={level}>
                      {level.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={contextFilter} onValueChange={setContextFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Contexto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {availableContexts.map(context => (
                    <SelectItem key={context} value={context}>
                      {context}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {(searchTerm || levelFilter !== 'all' || contextFilter !== 'all') && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => {
                    setSearchTerm('')
                    setLevelFilter('all')
                    setContextFilter('all')
                  }}
                >
                  Limpar Filtros
                </Button>
              )}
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
          
          {/* Pagination Info */}
          {filteredLogs.length > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
              <div>
                Mostrando {startItem} a {endItem} de {filteredLogs.length} entradas
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-xs">
                  Página {currentPage} de {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          <ScrollArea className="h-96 w-full">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {parsedLogs.length === 0 ? 'Nenhum log encontrado' : 'Nenhum log corresponde aos filtros'}
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedLogs.map((entry, index) => (
                  <div 
                    key={`${currentPage}-${index}`} 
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
                          <div className="text-xs text-muted-foreground mt-1 font-mono break-all">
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

          {/* Bottom Pagination */}
          {filteredLogs.length > ITEMS_PER_PAGE && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
              >
                Primeira
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              
              {/* Page numbers */}
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNumber = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                if (pageNumber <= totalPages) {
                  return (
                    <Button
                      key={pageNumber}
                      variant={pageNumber === currentPage ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(pageNumber)}
                    >
                      {pageNumber}
                    </Button>
                  )
                }
                return null
              })}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage === totalPages}
              >
                Última
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default LogViewer
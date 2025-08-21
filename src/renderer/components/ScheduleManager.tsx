import React from 'react'
import { Plus, Edit, Trash2, Clock, Calendar, Copy, CheckSquare } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { ScheduleForm } from './ScheduleForm'
import { useConfirmDialog } from '../hooks/useConfirmDialog'
import { useToast } from '../hooks/useToast'
import { MUSIC_FOLDERS, type Schedule, type MusicFolder } from '@/shared/types'

interface ScheduleWithActions extends Schedule {
  dayName: string
  folderName: string
}

export function ScheduleManager() {
  const [schedules, setSchedules] = React.useState<ScheduleWithActions[]>([])
  const [loading, setLoading] = React.useState(true)
  const [editingSchedule, setEditingSchedule] = React.useState<ScheduleWithActions | null>(null)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [activeDay, setActiveDay] = React.useState('0') // 0 = Domingo
  const [copyMode, setCopyMode] = React.useState(false)
  const [selectedSchedules, setSelectedSchedules] = React.useState<Set<string>>(new Set())
  const [sourceDay, setSourceDay] = React.useState<number | null>(null)
  const { confirm } = useConfirmDialog()
  const { toast } = useToast()

  const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
  const dayNamesShort = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

  const loadSchedules = async () => {
    if (!window.electronAPI?.database) return

    setLoading(true)
    try {
      const dbSchedules = await window.electronAPI.database.getAllSchedules()
      
      const processedSchedules = dbSchedules.map((schedule: Schedule) => ({
        ...schedule,
        dayName: dayNames[schedule.day_of_week],
        folderName: MUSIC_FOLDERS[schedule.folder as MusicFolder]
      }))

      // Ordena por dia da semana e depois por horário
      processedSchedules.sort((a, b) => {
        if (a.day_of_week !== b.day_of_week) {
          return a.day_of_week - b.day_of_week
        }
        return a.time.localeCompare(b.time)
      })

      setSchedules(processedSchedules)
    } catch (error) {
      console.error('Error loading schedules:', error)
      toast({
        title: "Erro",
        description: "Erro ao carregar agendamentos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleSchedule = async (scheduleId: string, isActive: boolean) => {
    if (!window.electronAPI?.database || !window.electronAPI?.scheduler) return

    try {
      await window.electronAPI.database.updateSchedule(scheduleId, { is_active: isActive })
      await window.electronAPI.scheduler.toggleSchedule(scheduleId, isActive)
      
      // Atualiza localmente
      setSchedules(prev => 
        prev.map(schedule => 
          schedule.id === scheduleId 
            ? { ...schedule, is_active: isActive }
            : schedule
        )
      )
      
      toast({
        title: "Agendamento atualizado",
        description: `Agendamento ${isActive ? 'ativado' : 'desativado'} com sucesso`,
        variant: "default",
      })
    } catch (error) {
      console.error('Error toggling schedule:', error)
      toast({
        title: "Erro",
        description: "Erro ao atualizar agendamento",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!window.electronAPI?.database) return
    
    const confirmed = await confirm({
      title: 'Confirmar Exclusão',
      description: 'Tem certeza que deseja excluir este agendamento? Esta ação não pode ser desfeita.',
      confirmText: 'Excluir',
      cancelText: 'Cancelar',
      variant: 'destructive'
    })

    if (!confirmed) return

    try {
      await window.electronAPI.database.deleteSchedule(scheduleId)
      setSchedules(prev => prev.filter(schedule => schedule.id !== scheduleId))
      
      toast({
        title: "Agendamento excluído",
        description: "Agendamento removido com sucesso",
        variant: "default",
      })
    } catch (error) {
      console.error('Error deleting schedule:', error)
      toast({
        title: "Erro",
        description: "Erro ao excluir agendamento",
        variant: "destructive",
      })
    }
  }

  const handleScheduleSaved = () => {
    setIsDialogOpen(false)
    setEditingSchedule(null)
    loadSchedules() // Recarrega a lista
  }

  const openEditDialog = (schedule: ScheduleWithActions) => {
    setEditingSchedule(schedule)
    setIsDialogOpen(true)
  }

  const openNewDialog = () => {
    setEditingSchedule(null)
    setIsDialogOpen(true)
  }

  // Funções de cópia de agendamentos
  const startCopyMode = (dayOfWeek: number) => {
    setCopyMode(true)
    setSourceDay(dayOfWeek)
    setSelectedSchedules(new Set())
    toast({
      title: "Modo de cópia ativado",
      description: `Selecione os agendamentos de ${dayNames[dayOfWeek]} para copiar`
    })
  }

  const cancelCopyMode = () => {
    setCopyMode(false)
    setSourceDay(null)
    setSelectedSchedules(new Set())
  }

  const toggleScheduleSelection = (scheduleId: string) => {
    setSelectedSchedules(prev => {
      const newSet = new Set(prev)
      if (newSet.has(scheduleId)) {
        newSet.delete(scheduleId)
      } else {
        newSet.add(scheduleId)
      }
      return newSet
    })
  }

  const copySelectedSchedules = async (targetDay: number) => {
    if (selectedSchedules.size === 0 || sourceDay === null) return

    const confirmed = await confirm({
      title: 'Confirmar Cópia',
      description: `Deseja copiar ${selectedSchedules.size} agendamento(s) de ${dayNames[sourceDay]} para ${dayNames[targetDay]}?`,
      confirmText: 'Copiar',
      cancelText: 'Cancelar'
    })

    if (!confirmed) return

    try {
      const schedulesToCopy = schedules.filter(schedule => 
        selectedSchedules.has(schedule.id) && schedule.day_of_week === sourceDay
      )

      for (const schedule of schedulesToCopy) {
        const newSchedule = {
          time: schedule.time,
          day_of_week: targetDay,
          folder: schedule.folder,
          is_active: schedule.is_active,
          description: schedule.description || `Copiado de ${dayNames[sourceDay]}`
        }

        await window.electronAPI.database.createSchedule(newSchedule)
      }

      await loadSchedules()
      cancelCopyMode()

      toast({
        title: "Agendamentos copiados",
        description: `${schedulesToCopy.length} agendamento(s) copiado(s) para ${dayNames[targetDay]}`
      })
    } catch (error) {
      console.error('Error copying schedules:', error)
      toast({
        title: "Erro",
        description: "Erro ao copiar agendamentos",
        variant: "destructive"
      })
    }
  }

  // Função para agrupar agendamentos por dia da semana
  const getSchedulesByDay = (dayOfWeek: number): ScheduleWithActions[] => {
    return schedules.filter(schedule => schedule.day_of_week === dayOfWeek)
      .sort((a, b) => a.time.localeCompare(b.time))
  }

  // Componente para renderizar agendamentos de um dia
  const DaySchedules = ({ dayOfWeek }: { dayOfWeek: number }) => {
    const daySchedules = getSchedulesByDay(dayOfWeek)
    const isSourceDay = copyMode && sourceDay === dayOfWeek
    const isTargetDay = copyMode && sourceDay !== dayOfWeek && selectedSchedules.size > 0
    
    if (daySchedules.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nenhum agendamento para {dayNames[dayOfWeek].toLowerCase()}</p>
          {!copyMode && <p className="text-sm">Clique em "Novo Agendamento" para adicionar</p>}
          
          {/* Botão para colar agendamentos */}
          {isTargetDay && (
            <Button 
              className="mt-4"
              onClick={() => copySelectedSchedules(dayOfWeek)}
            >
              <Copy className="h-4 w-4 mr-2" />
              Colar {selectedSchedules.size} agendamento(s) aqui
            </Button>
          )}
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {/* Botão para colar agendamentos no topo se há agendamentos */}
        {isTargetDay && (
          <div className="p-4 border-2 border-dashed border-primary rounded-lg bg-primary/5">
            <div className="text-center">
              <Button onClick={() => copySelectedSchedules(dayOfWeek)}>
                <Copy className="h-4 w-4 mr-2" />
                Colar {selectedSchedules.size} agendamento(s) em {dayNames[dayOfWeek]}
              </Button>
            </div>
          </div>
        )}
        
        {daySchedules.map((schedule) => (
          <div
            key={schedule.id}
            className={`flex items-center justify-between p-4 border rounded-lg bg-card transition-all ${
              isSourceDay ? 'cursor-pointer hover:bg-muted/50' : ''
            } ${
              selectedSchedules.has(schedule.id) ? 'border-primary bg-primary/10' : ''
            }`}
            onClick={isSourceDay ? () => toggleScheduleSelection(schedule.id) : undefined}
          >
            <div className="flex items-center gap-4">
              {/* Checkbox para seleção no modo cópia */}
              {isSourceDay && (
                <div className="flex items-center">
                  <CheckSquare 
                    className={`h-5 w-5 ${
                      selectedSchedules.has(schedule.id) 
                        ? 'text-primary fill-primary' 
                        : 'text-muted-foreground'
                    }`} 
                  />
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{schedule.time}</span>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {schedule.folderName} • {schedule.duration_seconds}s
                </p>
              </div>
            </div>
            
            {/* Botões de ação (ocultos no modo cópia) */}
            {!copyMode && (
              <div className="flex items-center gap-2">
                <Switch
                  checked={schedule.is_active}
                  onCheckedChange={(checked) => handleToggleSchedule(schedule.id, checked)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEditDialog(schedule)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteSchedule(schedule.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    )
  }

  React.useEffect(() => {
    loadSchedules()
  }, [])

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Agendamentos
          </CardTitle>
          <div className="flex gap-2 items-center">
            {copyMode ? (
              <>
                <Button variant="outline" onClick={cancelCopyMode}>
                  Cancelar Cópia
                </Button>
                <span className="text-sm text-muted-foreground">
                  {selectedSchedules.size} selecionado(s) de {dayNames[sourceDay!]}
                </span>
              </>
            ) : (
              <Button 
                variant="outline" 
                onClick={() => startCopyMode(parseInt(activeDay))}
                disabled={getSchedulesByDay(parseInt(activeDay)).length === 0}
              >
                <Copy className="h-4 w-4 mr-2" />
                Copiar Dia
              </Button>
            )}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={openNewDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Agendamento
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl w-[95vw] max-h-[95vh] overflow-y-auto">
                
                <DialogHeader>
                  <DialogTitle>
                    {editingSchedule ? 'Editar Agendamento' : 'Novo Agendamento'}
                  </DialogTitle>
                </DialogHeader>
                <ScheduleForm
                  schedule={editingSchedule}
                  onSave={handleScheduleSaved}
                  onCancel={() => setIsDialogOpen(false)}
                />
          
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Carregando agendamentos...
          </div>
        ) : (
          <Tabs value={activeDay} onValueChange={setActiveDay} className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              {dayNamesShort.map((dayName, index) => {
                const isSource = copyMode && sourceDay === index
                const isTarget = copyMode && sourceDay !== index && selectedSchedules.size > 0
                const hasSchedules = getSchedulesByDay(index).length > 0
                
                return (
                  <TabsTrigger 
                    key={index} 
                    value={index.toString()} 
                    className={`text-xs relative ${
                      isSource ? 'bg-blue-100 text-blue-700' : 
                      isTarget ? 'bg-green-100 text-green-700' : ''
                    }`}
                  >
                    {dayName}
                    {isSource && <span className="absolute -top-1 -right-1 text-xs">📋</span>}
                    {isTarget && <span className="absolute -top-1 -right-1 text-xs">📥</span>}
                    {hasSchedules && !copyMode && <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full"></span>}
                  </TabsTrigger>
                )
              })}
            </TabsList>
            
            {dayNames.map((_, index) => (
              <TabsContent key={index} value={index.toString()} className="mt-4">
                <DaySchedules dayOfWeek={index} />
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}
import React from 'react'
import { Plus, Edit, Trash2, Clock, Calendar } from 'lucide-react'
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

  // Função para agrupar agendamentos por dia da semana
  const getSchedulesByDay = (dayOfWeek: number): ScheduleWithActions[] => {
    return schedules.filter(schedule => schedule.day_of_week === dayOfWeek)
      .sort((a, b) => a.time.localeCompare(b.time))
  }

  // Componente para renderizar agendamentos de um dia
  const DaySchedules = ({ dayOfWeek }: { dayOfWeek: number }) => {
    const daySchedules = getSchedulesByDay(dayOfWeek)
    
    if (daySchedules.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nenhum agendamento para {dayNames[dayOfWeek].toLowerCase()}</p>
          <p className="text-sm">Clique em "Novo Agendamento" para adicionar</p>
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {daySchedules.map((schedule) => (
          <div
            key={schedule.id}
            className="flex items-center justify-between p-4 border rounded-lg bg-card"
          >
            <div className="flex items-center gap-4">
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
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Carregando agendamentos...
          </div>
        ) : (
          <Tabs value={activeDay} onValueChange={setActiveDay} className="w-full">
            <TabsList className="grid w-full grid-cols-7">
              {dayNamesShort.map((dayName, index) => (
                <TabsTrigger key={index} value={index.toString()} className="text-xs">
                  {dayName}
                </TabsTrigger>
              ))}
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
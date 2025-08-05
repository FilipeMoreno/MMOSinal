import React from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Switch } from './ui/switch'
import { useToast } from '../hooks/useToast'
import { MUSIC_FOLDERS, type Schedule, type MusicFolder } from '@/shared/types'

interface ScheduleFormProps {
  schedule?: Schedule | null
  onSave: () => void
  onCancel: () => void
}

export function ScheduleForm({ schedule, onSave, onCancel }: ScheduleFormProps) {
  const [formData, setFormData] = React.useState({
    selectedDays: schedule ? [schedule.day_of_week] : [1], // Array de dias selecionados
    time: schedule?.time ?? '08:00',
    folder: schedule?.folder ?? 'sinal' as MusicFolder,
    duration_seconds: schedule?.duration_seconds ?? 10,
    is_active: schedule?.is_active ?? true
  })
  const [saving, setSaving] = React.useState(false)
  const isEditing = !!schedule
  const { toast } = useToast()

  const dayOptions = [
    { value: 0, label: 'Domingo' },
    { value: 1, label: 'Segunda-feira' },
    { value: 2, label: 'Terça-feira' },
    { value: 3, label: 'Quarta-feira' },
    { value: 4, label: 'Quinta-feira' },
    { value: 5, label: 'Sexta-feira' },
    { value: 6, label: 'Sábado' }
  ]

  const quickSelections = [
    { 
      label: 'Todos os dias', 
      days: [0, 1, 2, 3, 4, 5, 6] 
    },
    { 
      label: 'Dias úteis (Seg-Sex)', 
      days: [1, 2, 3, 4, 5] 
    },
    { 
      label: 'Final de semana', 
      days: [0, 6] 
    }
  ]

  const toggleDay = (dayValue: number) => {
    setFormData(prev => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(dayValue)
        ? prev.selectedDays.filter(d => d !== dayValue)
        : [...prev.selectedDays, dayValue].sort()
    }))
  }

  const selectQuickDays = (days: number[]) => {
    setFormData(prev => ({
      ...prev,
      selectedDays: days
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!window.electronAPI?.database) return
    if (formData.selectedDays.length === 0) {
      alert('Selecione pelo menos um dia da semana.')
      return
    }

    setSaving(true)
    
    try {
      if (isEditing) {
        // Editando agendamento existente (apenas um dia)
        const scheduleData = {
          day_of_week: formData.selectedDays[0],
          time: formData.time,
          folder: formData.folder,
          duration_seconds: formData.duration_seconds,
          is_active: formData.is_active
        }
        await window.electronAPI.database.updateSchedule(schedule!.id, scheduleData)
      } else {
        // Criando novos agendamentos (um para cada dia selecionado)
        for (const dayOfWeek of formData.selectedDays) {
          const scheduleData = {
            day_of_week: dayOfWeek,
            time: formData.time,
            folder: formData.folder,
            duration_seconds: formData.duration_seconds,
            is_active: formData.is_active
          }
          await window.electronAPI.database.createSchedule(scheduleData)
        }
      }
      
      toast({
        title: isEditing ? "Agendamento atualizado" : "Agendamento criado",
        description: isEditing 
          ? "Agendamento atualizado com sucesso" 
          : `${formData.selectedDays.length} agendamento(s) criado(s) com sucesso`,
        variant: "default",
      })
      
      onSave()
    } catch (error) {
      console.error('Error saving schedule:', error)
      toast({
        title: "Erro",
        description: "Erro ao salvar agendamento. Tente novamente.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Dias da Semana</Label>
        
        {/* Seleção rápida - apenas no modo de criação */}
        {!isEditing && (
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Seleção rápida:</Label>
            <div className="flex flex-wrap gap-2">
              {quickSelections.map((quick, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => selectQuickDays(quick.days)}
                  className="text-xs"
                >
                  {quick.label}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Seleção individual de dias */}
        <div className="grid grid-cols-2 gap-2">
          {dayOptions.map((day) => (
            <label
              key={day.value}
              className={`flex items-center space-x-2 p-2 rounded cursor-pointer border ${
                formData.selectedDays.includes(day.value)
                  ? 'bg-primary/10 border-primary'
                  : 'border-border hover:bg-muted'
              } ${isEditing ? 'pointer-events-none opacity-50' : ''}`}
            >
              <input
                type="checkbox"
                checked={formData.selectedDays.includes(day.value)}
                onChange={() => !isEditing && toggleDay(day.value)}
                className="sr-only"
              />
              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                formData.selectedDays.includes(day.value)
                  ? 'bg-primary border-primary'
                  : 'border-muted-foreground'
              }`}>
                {formData.selectedDays.includes(day.value) && (
                  <div className="w-2 h-2 bg-white rounded-full" />
                )}
              </div>
              <span className="text-sm">{day.label}</span>
            </label>
          ))}
        </div>
        
        {isEditing && (
          <p className="text-xs text-muted-foreground">
            Para alterar o dia, delete e crie um novo agendamento
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="time">Horário</Label>
        <Input
          id="time"
          type="time"
          value={formData.time}
          onChange={(e) => setFormData(prev => ({ 
            ...prev, 
            time: e.target.value 
          }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="folder">Pasta de Música</Label>
        <Select
          value={formData.folder}
          onValueChange={(value) => setFormData(prev => ({ 
            ...prev, 
            folder: value as MusicFolder 
          }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione a pasta" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(MUSIC_FOLDERS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration">Duração da Reprodução (segundos)</Label>
        <Input
          id="duration"
          type="number"
          min="1"
          max="300"
          value={formData.duration_seconds}
          onChange={(e) => setFormData(prev => ({ 
            ...prev, 
            duration_seconds: parseInt(e.target.value) || 10
          }))}
          placeholder="10"
          required
        />
        <p className="text-xs text-muted-foreground">
          Tempo em segundos que o sinal será reproduzido (1-300 segundos)
        </p>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="active"
          checked={formData.is_active}
          onCheckedChange={(checked) => setFormData(prev => ({ 
            ...prev, 
            is_active: checked 
          }))}
        />
        <Label htmlFor="active">Agendamento ativo</Label>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving || formData.selectedDays.length === 0}>
          {saving ? 'Salvando...' : (isEditing ? 'Atualizar' : 
            formData.selectedDays.length > 1 ? `Criar ${formData.selectedDays.length} Agendamentos` : 'Criar Agendamento')}
        </Button>
      </div>
    </form>
  )
}
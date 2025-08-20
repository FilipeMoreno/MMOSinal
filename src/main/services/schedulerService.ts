import * as cron from 'node-cron'
import { database } from '../database/database'
import { audioService } from './audioService'
import { timeService } from './timeService'
import { loggingService } from './loggingService'
import type { Schedule } from '../../shared/types'

interface ScheduledTask {
  schedule: Schedule
  task: cron.ScheduledTask
}

export class SchedulerService {
  private scheduledTasks: Map<string, ScheduledTask> = new Map()
  private isInitialized = false
  private timeCheckInterval: NodeJS.Timeout | null = null
  private lastKnownTime: Date | null = null

  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      await loggingService.info('Initializing SchedulerService', 'SCHEDULER')
      
      // Verifica se deve iniciar agendamentos automaticamente
      const autoStart = database.getSetting('auto_start')
      const shouldAutoStart = autoStart === '1'
      
      console.log(`Scheduler initialize - Auto start: ${shouldAutoStart}`)
      await loggingService.info(`Scheduler auto-start: ${shouldAutoStart}`, 'SCHEDULER')
      
      if (shouldAutoStart) {
        // Carrega todos os agendamentos ativos do banco
        const schedules = database.getActiveSchedules()
        
        for (const schedule of schedules) {
          await this.addSchedule(schedule)
        }
        
        console.log(`Scheduler initialized with ${schedules.length} active schedules (auto-start enabled)`)
        await loggingService.logSchedulerOperation('initialize', undefined, true, { 
          activeSchedules: schedules.length, 
          autoStart: true 
        })
      } else {
        console.log('Scheduler initialized but auto-start is disabled')
        await loggingService.logSchedulerOperation('initialize', undefined, true, { 
          activeSchedules: 0, 
          autoStart: false 
        })
      }

      this.isInitialized = true
      this.startTimeMonitoring()
      this.registerTimeChangeCallback()
      
      await loggingService.info('SchedulerService initialized successfully', 'SCHEDULER')
    } catch (error: any) {
      console.error('Error initializing scheduler:', error)
      await loggingService.logSchedulerOperation('initialize', undefined, false, { error: error.message })
      throw error
    }
  }

  async addSchedule(schedule: Schedule): Promise<boolean> {
    try {
      // Remove agendamento existente se houver
      if (this.scheduledTasks.has(schedule.id)) {
        this.removeSchedule(schedule.id)
      }

      // Converte o formato do agendamento para cron
      const cronExpression = this.convertToCronExpression(schedule)
      
      if (!cron.validate(cronExpression)) {
        console.error(`Invalid cron expression: ${cronExpression}`)
        return false
      }

      const task = cron.schedule(cronExpression, async () => {
        await this.executeSchedule(schedule)
      })

      // Para a tarefa inicialmente e só inicia se for ativo
      task.stop()
      if (schedule.is_active) {
        task.start()
      }

      this.scheduledTasks.set(schedule.id, { schedule, task })
      
      console.log(`Schedule added: ${schedule.id} - ${this.getDayName(schedule.day_of_week)} ${schedule.time}`)
      await loggingService.logSchedulerOperation('add', schedule.id, true, { 
        day: this.getDayName(schedule.day_of_week), 
        time: schedule.time,
        folder: schedule.folder 
      })
      return true
    } catch (error) {
      console.error('Error adding schedule:', error)
      return false
    }
  }

  removeSchedule(scheduleId: string): boolean {
    try {
      const scheduledTask = this.scheduledTasks.get(scheduleId)
      
      if (scheduledTask) {
        scheduledTask.task.stop()
        scheduledTask.task.destroy()
        this.scheduledTasks.delete(scheduleId)
        
        console.log(`Schedule removed: ${scheduleId}`)
        return true
      }
      
      return false
    } catch (error) {
      console.error('Error removing schedule:', error)
      return false
    }
  }

  async updateSchedule(schedule: Schedule): Promise<boolean> {
    try {
      // Remove o agendamento antigo e adiciona o novo
      this.removeSchedule(schedule.id)
      return await this.addSchedule(schedule)
    } catch (error) {
      console.error('Error updating schedule:', error)
      return false
    }
  }

  toggleSchedule(scheduleId: string, isActive: boolean): boolean {
    try {
      const scheduledTask = this.scheduledTasks.get(scheduleId)
      
      if (scheduledTask) {
        if (isActive) {
          scheduledTask.task.start()
        } else {
          scheduledTask.task.stop()
        }
        
        // Atualiza o estado no objeto local
        scheduledTask.schedule.is_active = isActive
        
        console.log(`Schedule ${isActive ? 'activated' : 'deactivated'}: ${scheduleId}`)
        return true
      }
      
      return false
    } catch (error) {
      console.error('Error toggling schedule:', error)
      return false
    }
  }

  private async executeSchedule(schedule: Schedule): Promise<void> {
    const currentState = audioService.getState()
    const currentSong = audioService.getCurrentSong()
    
    // Melhor verificação: só pula se estiver tocando da mesma pasta E for agendamento
    if (
      currentState.isPlaying &&
      currentSong?.folder === schedule.folder &&
      currentState.executionType === 'scheduled'
    ) {
      console.warn(`Skipping schedule ${schedule.id} - already playing scheduled content from same folder (${schedule.folder})`)
      await loggingService.logSchedulerOperation('skip', schedule.id, true, { 
        reason: 'already_playing_from_same_folder',
        currentSong: currentSong.title,
        folder: schedule.folder 
      })
      return
    }
    
    // Se está tocando música manual de pasta diferente, permite que agendamento tome controle
    if (currentState.isPlaying && currentState.executionType === 'manual') {
      console.log(`Schedule ${schedule.id} taking control from manual playback`)
    }

    try {
      console.log(`Executing schedule: ${schedule.id} - ${this.getDayName(schedule.day_of_week)} ${schedule.time} for ${schedule.duration_seconds}s`)
      await loggingService.logSchedulerOperation('execute', schedule.id, true, { 
        day: this.getDayName(schedule.day_of_week), 
        time: schedule.time, 
        duration: schedule.duration_seconds,
        folder: schedule.folder 
      })
      
      // Notifica que é um sinal agendado (se houver janela principal)
      const mainWindow = audioService.getMainWindow()
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('schedule-started', {
          scheduleId: schedule.id,
          folder: schedule.folder,
          duration: schedule.duration_seconds,
          time: schedule.time,
          dayOfWeek: schedule.day_of_week
        })
      }
      
      // Salva o ID do agendamento para o log
      database.setSetting('last_schedule_id', schedule.id)

      // Toca a música da pasta especificada
      const success = await audioService.playFromFolder(schedule.folder, 'scheduled')
      
      if (success) {
        // Programa para parar a reprodução após o tempo configurado
        setTimeout(async () => {
          try {
            // Para mantendo a posição para continuidade entre agendamentos
            audioService.stopScheduled() // Para sem resetar posição
            
            // Notifica que o agendamento terminou
            if (mainWindow && mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
              mainWindow.webContents.send('schedule-ended', { scheduleId: schedule.id })
            }
            
            console.log(`Schedule stopped preserving position after ${schedule.duration_seconds}s: ${schedule.id}`)
            await loggingService.logSchedulerOperation('stop', schedule.id, true, { duration: schedule.duration_seconds })
          } catch (error) {
            console.error('Error stopping scheduled playback:', error)
          }
        }, schedule.duration_seconds * 1000)
        
        console.log(`Schedule executed successfully: ${schedule.id} - will stop after ${schedule.duration_seconds}s`)
      } else {
        console.error(`Failed to execute schedule: ${schedule.id}`)
      }
    } catch (error) {
      console.error('Error executing schedule:', error)
    }
  }

  private convertToCronExpression(schedule: Schedule): string {
    // Converte o formato do agendamento para cron
    const [hours, minutes] = schedule.time.split(':').map(Number)
    
    // Formato cron: segundo minuto hora dia-do-mês mês dia-da-semana
    // node-cron usa: minuto hora dia-do-mês mês dia-da-semana
    return `${minutes} ${hours} * * ${schedule.day_of_week}`
  }

  private getDayName(dayOfWeek: number): string {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    return days[dayOfWeek] || 'Desconhecido'
  }

  getNextSchedule(): { schedule: Schedule; timeUntil: string; countdown: number } | null {
    try {
      // Usa a hora sincronizada do timeService em vez da hora local do sistema
      const now = timeService.getCurrentTime()
      const currentDay = now.getDay()
      const currentTimeInSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()

      let nextSchedule: Schedule | null = null
      let minTimeDiff = Number.MAX_SAFE_INTEGER

      for (const scheduledTask of Array.from(this.scheduledTasks.values())) {
        const { schedule } = scheduledTask
        if (!schedule.is_active) continue

        const [hours, minutes] = schedule.time.split(':').map(Number)
        const scheduleTimeInSeconds = hours * 3600 + minutes * 60

        // Calcula diferença em segundos
        let timeDiff: number

        if (schedule.day_of_week === currentDay && scheduleTimeInSeconds > currentTimeInSeconds) {
          // Mesmo dia, horário futuro
          timeDiff = scheduleTimeInSeconds - currentTimeInSeconds
        } else {
          // Próxima ocorrência (pode ser hoje ou nos próximos dias)
          let daysUntil = schedule.day_of_week - currentDay
          if (daysUntil <= 0 || (daysUntil === 0 && scheduleTimeInSeconds <= currentTimeInSeconds)) {
            daysUntil += 7 // Próxima semana
          }
          
          timeDiff = daysUntil * 24 * 3600 + scheduleTimeInSeconds - currentTimeInSeconds
        }

        if (timeDiff < minTimeDiff) {
          minTimeDiff = timeDiff
          nextSchedule = schedule
        }
      }

      if (!nextSchedule) return null

      // Formata o tempo restante
      const totalMinutes = Math.floor(minTimeDiff / 60)
      const hours = Math.floor(totalMinutes / 60)
      const minutes = totalMinutes % 60
      
      let timeUntil: string
      if (hours > 24) {
        const days = Math.floor(hours / 24)
        const remainingHours = hours % 24
        timeUntil = `${days}d ${remainingHours}h ${minutes}min`
      } else if (hours > 0) {
        timeUntil = `${hours}h ${minutes}min`
      } else {
        timeUntil = `${minutes}min`
      }

      return {
        schedule: nextSchedule,
        timeUntil,
        countdown: minTimeDiff // já em segundos
      }
    } catch (error) {
      console.error('Error getting next schedule:', error)
      return null
    }
  }

  getAllSchedules(): ScheduledTask[] {
    return Array.from(this.scheduledTasks.values())
  }

  getScheduleCount(): { total: number; active: number } {
    const total = this.scheduledTasks.size
    let active = 0
    
    for (const task of Array.from(this.scheduledTasks.values())) {
      if (task.schedule.is_active) {
        active++
      }
    }
    
    return { total, active }
  }

  // Método para ativar/desativar agendamentos em tempo real
  setAutoStartEnabled(enabled: boolean): void {
    console.log(`Setting auto-start to: ${enabled}`)
    
    if (enabled) {
      // Recarrega todos os agendamentos ativos
      const schedules = database.getActiveSchedules()
      
      for (const schedule of schedules) {
        this.addSchedule(schedule)
      }
      
      console.log(`Auto-start enabled, loaded ${schedules.length} active schedules`)
    } else {
      // Para todos os agendamentos
      this.cleanup()
      console.log('Auto-start disabled, all schedules stopped')
    }
  }

  // Método público para forçar recarga dos agendamentos após sincronização de hora
  async forceReloadSchedules(): Promise<void> {
    console.log('Force reload schedules requested')
    await this.reloadAllSchedules()
  }

  private registerTimeChangeCallback(): void {
    // Registra callback para ser notificado de mudanças na sincronização
    timeService.onTimeChange(async (offsetMinutes: number, previousOffsetMinutes: number) => {
      console.log(`Scheduler: Time sync change detected - offset changed from ${previousOffsetMinutes}min to ${offsetMinutes}min`)
      await this.reloadAllSchedules()
    })
  }

  private startTimeMonitoring(): void {
    // Monitora mudanças na hora sincronizada a cada 30 segundos (fallback)
    this.lastKnownTime = timeService.getCurrentTime()
    this.timeCheckInterval = setInterval(() => {
      this.checkTimeChanges()
    }, 30000) // 30 segundos
  }

  private checkTimeChanges(): void {
    if (!this.lastKnownTime) return

    const currentTime = timeService.getCurrentTime()
    const systemTime = new Date()
    const timeDiff = timeService.getTimeDifference()

    // Se houve uma mudança significativa na sincronização (diferença > 1 minuto)
    if (timeDiff.hasDifference && Math.abs(timeDiff.differenceMinutes) > 1) {
      console.log(`Time sync change detected: ${timeDiff.differenceMinutes} minutes difference`)
      this.reloadAllSchedules()
    }

    this.lastKnownTime = currentTime
  }

  private async reloadAllSchedules(): Promise<void> {
    try {
      console.log('Reloading all schedules due to time synchronization...')
      
      // Salva os agendamentos ativos
      const activeSchedules: Schedule[] = []
      for (const scheduledTask of Array.from(this.scheduledTasks.values())) {
        if (scheduledTask.schedule.is_active) {
          activeSchedules.push(scheduledTask.schedule)
        }
      }

      // Remove todos os agendamentos atuais
      this.stopAllSchedules()

      // Recarrega os agendamentos com a nova hora sincronizada
      for (const schedule of activeSchedules) {
        await this.addSchedule(schedule)
      }

      console.log(`Reloaded ${activeSchedules.length} active schedules with synchronized time`)
    } catch (error) {
      console.error('Error reloading schedules after time sync:', error)
    }
  }

  private stopAllSchedules(): void {
    for (const scheduledTask of Array.from(this.scheduledTasks.values())) {
      scheduledTask.task.stop()
      scheduledTask.task.destroy()
    }
    this.scheduledTasks.clear()
  }

  cleanup(): void {
    if (this.timeCheckInterval) {
      clearInterval(this.timeCheckInterval)
      this.timeCheckInterval = null
    }

    this.stopAllSchedules()
    console.log('Scheduler cleanup completed')
  }
}

// Export singleton instance
export const schedulerService = new SchedulerService()
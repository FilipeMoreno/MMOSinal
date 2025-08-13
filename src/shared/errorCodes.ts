// Error code format: [MODULE]-[CATEGORY]-[CODE]
// MODULE: DB (Database), AUD (Audio), SCH (Scheduler), FS (File System), UI (User Interface), UPD (Update)
// CATEGORY: CRT (Create), UPD (Update), DEL (Delete), GET (Get/Read), CNX (Connection), VAL (Validation), SYS (System)
// CODE: Three digit number starting from 001

export const ERROR_CODES = {
  // Database Errors (DB)
  DATABASE: {
    CREATE: {
      SCHEDULE_INVALID_PARAMS: 'DB-CRT-001',
      SONG_INVALID_PARAMS: 'DB-CRT-002',
      HYMN_INVALID_PARAMS: 'DB-CRT-003',
      SETTING_INVALID_PARAMS: 'DB-CRT-004',
      SHORTCUT_CREATION_FAILED: 'DB-CRT-005',
    },
    UPDATE: {
      SCHEDULE_NOT_FOUND: 'DB-UPD-001',
      SONG_POSITION_INVALID: 'DB-UPD-002',
      SETTING_INVALID_VALUE: 'DB-UPD-003',
      SHORTCUT_UPDATE_FAILED: 'DB-UPD-004',
      SHORTCUT_REORDER_FAILED: 'DB-UPD-005',
    },
    DELETE: {
      SCHEDULE_NOT_FOUND: 'DB-DEL-001',
      SONG_NOT_FOUND: 'DB-DEL-002',
      SHORTCUT_DELETE_FAILED: 'DB-DEL-003',
    },
    GET: {
      SCHEDULE_QUERY_FAILED: 'DB-GET-001',
      SONG_QUERY_FAILED: 'DB-GET-002',
      SETTING_NOT_FOUND: 'DB-GET-003',
      SHORTCUT_QUERY_FAILED: 'DB-GET-004',
    },
    CONNECTION: {
      INIT_FAILED: 'DB-CNX-001',
      SCHEMA_LOAD_FAILED: 'DB-CNX-002',
      SQLITE_ERROR: 'DB-CNX-003',
    }
  },

  // Audio Errors (AUD)
  AUDIO: {
    PLAYBACK: {
      FILE_NOT_FOUND: 'AUD-PLY-001',
      CODEC_UNSUPPORTED: 'AUD-PLY-002',
      HOWLER_LOAD_FAILED: 'AUD-PLY-003',
      VOLUME_OUT_OF_RANGE: 'AUD-PLY-004',
      HOWLER_UNLOAD_FAILED: 'AUD-PLY-005',
    },
    STATE: {
      INVALID_STATE: 'AUD-STA-001',
      POSITION_INVALID: 'AUD-STA-002',
    }
  },

  // Scheduler Errors (SCH)
  SCHEDULER: {
    SYSTEM: {
      CRON_INIT_FAILED: 'SCH-SYS-001',
      SCHEDULE_EXECUTION_FAILED: 'SCH-SYS-002',
      INVALID_TIME_FORMAT: 'SCH-SYS-003',
      INVALID_DAY_OF_WEEK: 'SCH-SYS-004',
    }
  },

  // File System Errors (FS)
  FILE_SYSTEM: {
    UPLOAD: {
      FILE_TOO_LARGE: 'FS-UPL-001',
      INVALID_FORMAT: 'FS-UPL-002',
      UPLOAD_FAILED: 'FS-UPL-003',
      FOLDER_NOT_FOUND: 'FS-UPL-004',
    },
    DELETE: {
      FILE_NOT_FOUND: 'FS-DEL-001',
      PERMISSION_DENIED: 'FS-DEL-002',
    },
    BACKUP: {
      CREATE_FAILED: 'FS-BAK-001',
      RESTORE_FAILED: 'FS-BAK-002',
      INVALID_BACKUP_FILE: 'FS-BAK-003',
      COMPRESSION_FAILED: 'FS-BAK-004',
    }
  },

  // User Interface Errors (UI)
  UI: {
    VALIDATION: {
      REQUIRED_FIELD_EMPTY: 'UI-VAL-001',
      INVALID_TIME_FORMAT: 'UI-VAL-002',
      INVALID_FOLDER_SELECTION: 'UI-VAL-003',
    },
    COMPONENT: {
      RENDER_FAILED: 'UI-CMP-001',
      STATE_UPDATE_FAILED: 'UI-CMP-002',
    }
  },

  // Update System Errors (UPD)
  UPDATE: {
    CHECK: {
      NETWORK_ERROR: 'UPD-CHK-001',
      INVALID_RESPONSE: 'UPD-CHK-002',
      VERSION_PARSE_ERROR: 'UPD-CHK-003',
    },
    DOWNLOAD: {
      DOWNLOAD_FAILED: 'UPD-DWN-001',
      CHECKSUM_MISMATCH: 'UPD-DWN-002',
      INSUFFICIENT_SPACE: 'UPD-DWN-003',
    },
    INSTALL: {
      INSTALL_FAILED: 'UPD-INS-001',
      PERMISSIONS_ERROR: 'UPD-INS-002',
      BACKUP_FAILED: 'UPD-INS-003',
    }
  }
} as const

// Error message templates
export const ERROR_MESSAGES: Record<string, string> = {
  // Database Errors
  'DB-CRT-001': 'Erro ao criar agendamento: parâmetros inválidos fornecidos',
  'DB-CRT-002': 'Erro ao criar música: dados da música são inválidos',
  'DB-CRT-003': 'Erro ao criar hino: tipo ou arquivo inválido',
  'DB-CRT-004': 'Erro ao criar configuração: chave ou valor inválido',
  'DB-CRT-005': 'Erro ao criar atalho: dados inválidos',
  'DB-UPD-001': 'Erro ao atualizar agendamento: agendamento não encontrado',
  'DB-UPD-002': 'Erro ao atualizar posição da música: posição inválida',
  'DB-UPD-003': 'Erro ao atualizar configuração: valor inválido',
  'DB-UPD-004': 'Erro ao atualizar atalho: falha na operação',
  'DB-UPD-005': 'Erro ao reordenar atalhos: falha na operação',
  'DB-DEL-001': 'Erro ao deletar agendamento: agendamento não encontrado',
  'DB-DEL-002': 'Erro ao deletar música: música não encontrada',
  'DB-DEL-003': 'Erro ao deletar atalho: falha na operação',
  'DB-GET-001': 'Erro ao buscar agendamentos: falha na consulta',
  'DB-GET-002': 'Erro ao buscar músicas: falha na consulta',
  'DB-GET-003': 'Erro ao buscar configuração: configuração não encontrada',
  'DB-GET-004': 'Erro ao buscar atalhos: falha na consulta',
  'DB-CNX-001': 'Erro ao inicializar banco de dados: falha na conexão',
  'DB-CNX-002': 'Erro ao carregar schema do banco: arquivo não encontrado',
  'DB-CNX-003': 'Erro SQLite: operação no banco de dados falhou',

  // Audio Errors
  'AUD-PLY-001': 'Erro de reprodução: arquivo de áudio não encontrado',
  'AUD-PLY-002': 'Erro de reprodução: formato de áudio não suportado',
  'AUD-PLY-003': 'Erro de reprodução: falha ao carregar áudio no Howler',
  'AUD-PLY-004': 'Erro de volume: valor deve estar entre 0 e 100',
  'AUD-PLY-005': 'Erro ao descarregar áudio: falha no unload do Howler',
  'AUD-STA-001': 'Erro de estado do player: estado inválido',
  'AUD-STA-002': 'Erro de posição do player: posição inválida',

  // Scheduler Errors
  'SCH-SYS-001': 'Erro do agendador: falha ao inicializar cron',
  'SCH-SYS-002': 'Erro do agendador: falha na execução do agendamento',
  'SCH-SYS-003': 'Erro do agendador: formato de horário inválido (use HH:MM)',
  'SCH-SYS-004': 'Erro do agendador: dia da semana inválido (0-6)',

  // File System Errors
  'FS-UPL-001': 'Erro de upload: arquivo muito grande',
  'FS-UPL-002': 'Erro de upload: formato de arquivo não suportado',
  'FS-UPL-003': 'Erro de upload: falha ao salvar arquivo',
  'FS-UPL-004': 'Erro de upload: pasta de destino não encontrada',
  'FS-DEL-001': 'Erro ao deletar: arquivo não encontrado',
  'FS-DEL-002': 'Erro ao deletar: permissão negada',
  'FS-BAK-001': 'Erro de backup: falha ao criar arquivo de backup',
  'FS-BAK-002': 'Erro de restauração: falha ao restaurar backup',
  'FS-BAK-003': 'Erro de backup: arquivo de backup inválido ou corrompido',
  'FS-BAK-004': 'Erro de backup: falha na compressão dos dados',

  // UI Errors
  'UI-VAL-001': 'Erro de validação: campo obrigatório não preenchido',
  'UI-VAL-002': 'Erro de validação: formato de horário inválido',
  'UI-VAL-003': 'Erro de validação: seleção de pasta inválida',
  'UI-CMP-001': 'Erro de interface: falha ao renderizar componente',
  'UI-CMP-002': 'Erro de interface: falha ao atualizar estado do componente',

  // Update Errors
  'UPD-CHK-001': 'Erro de atualização: falha na conexão de rede',
  'UPD-CHK-002': 'Erro de atualização: resposta do servidor inválida',
  'UPD-CHK-003': 'Erro de atualização: falha ao processar versão',
  'UPD-DWN-001': 'Erro de download: falha ao baixar atualização',
  'UPD-DWN-002': 'Erro de download: checksum do arquivo não confere',
  'UPD-DWN-003': 'Erro de download: espaço insuficiente em disco',
  'UPD-INS-001': 'Erro de instalação: falha ao instalar atualização',
  'UPD-INS-002': 'Erro de instalação: permissões insuficientes',
  'UPD-INS-003': 'Erro de instalação: falha ao criar backup antes da atualização'
}

export interface LogEntry {
  timestamp: string
  code: string
  message: string
  details?: any
  context?: string
  stack?: string
  level: 'error' | 'success' | 'warning' | 'info'
}

// Logger class for structured error logging
export class ErrorLogger {
  private static logs: LogEntry[] = []
  
  static log(errorCode: string, details?: any, context?: string): LogEntry {
    const timestamp = new Date().toISOString()
    const message = ERROR_MESSAGES[errorCode] || 'Erro desconhecido'
    
    const entry: LogEntry = {
      timestamp,
      code: errorCode,
      message,
      details,
      context,
      stack: new Error().stack,
      level: 'error'
    }

    this.logs.push(entry)
    console.error(`❌ [${errorCode}] ${message}`, details ? { details, context } : { context })
    
    return entry
  }

  static success(operation: string, details?: any, context?: string): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      code: 'SUCCESS',
      message: operation,
      details,
      context,
      level: 'success'
    }
    
    this.logs.push(entry)
    console.log(`✅ ${operation}`, details ? { details, context } : { context })
    return entry
  }
  
  static warning(message: string, details?: any, context?: string): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      code: 'WARNING',
      message,
      details,
      context,
      level: 'warning'
    }
    
    this.logs.push(entry)
    console.warn(`⚠️ ${message}`, details ? { details, context } : { context })
    return entry
  }
  
  static info(message: string, details?: any, context?: string): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      code: 'INFO',
      message,
      details,
      context,
      level: 'info'
    }
    
    this.logs.push(entry)
    console.log(`ℹ️ ${message}`, details ? { details, context } : { context })
    return entry
  }
  
  static getLogs(): LogEntry[] {
    return [...this.logs]
  }
  
  static getErrorLogs(): LogEntry[] {
    return this.logs.filter(log => log.level === 'error')
  }
  
  static clearLogs(): void {
    this.logs = []
  }
}

// Helper function to create standardized errors
export function createError(errorCode: string, details?: any, context?: string): Error {
  const message = ERROR_MESSAGES[errorCode] || 'Erro desconhecido'
  const error = new Error(`[${errorCode}] ${message}`)
  
  // Log the error
  ErrorLogger.log(errorCode, details, context)
  
  return error
}
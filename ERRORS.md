# Códigos de Erro do MMOSinal

Este documento lista todos os códigos de erro únicos implementados no sistema MMOSinal para facilitar a identificação e resolução de problemas.

## Formato dos Códigos
**Formato**: `[MÓDULO]-[CATEGORIA]-[CÓDIGO]`
- **MÓDULO**: DB (Database), AUD (Audio), SCH (Scheduler), FS (File System), UI (User Interface), UPD (Update)
- **CATEGORIA**: CRT (Create), UPD (Update), DEL (Delete), GET (Get/Read), CNX (Connection), VAL (Validation), SYS (System), PLY (Playback), STA (State), UPL (Upload), BAK (Backup), CMP (Component), CHK (Check), DWN (Download), INS (Install)
- **CÓDIGO**: Número de três dígitos (001-999)

## Erros de Banco de Dados (DB)

### Criação (CREATE)
- **DB-CRT-001**: Erro ao criar agendamento: parâmetros inválidos fornecidos
- **DB-CRT-002**: Erro ao criar música: dados da música são inválidos
- **DB-CRT-003**: Erro ao criar hino: tipo ou arquivo inválido
- **DB-CRT-004**: Erro ao criar configuração: chave ou valor inválido

### Atualização (UPDATE)
- **DB-UPD-001**: Erro ao atualizar agendamento: agendamento não encontrado
- **DB-UPD-002**: Erro ao atualizar posição da música: posição inválida
- **DB-UPD-003**: Erro ao atualizar configuração: valor inválido

### Exclusão (DELETE)
- **DB-DEL-001**: Erro ao deletar agendamento: agendamento não encontrado
- **DB-DEL-002**: Erro ao deletar música: música não encontrada

### Consulta (GET)
- **DB-GET-001**: Erro ao buscar agendamentos: falha na consulta
- **DB-GET-002**: Erro ao buscar músicas: falha na consulta
- **DB-GET-003**: Erro ao buscar configuração: configuração não encontrada

### Conexão (CONNECTION)
- **DB-CNX-001**: Erro ao inicializar banco de dados: falha na conexão
- **DB-CNX-002**: Erro ao carregar schema do banco: arquivo não encontrado
- **DB-CNX-003**: Erro SQLite: operação no banco de dados falhou

## Erros de Áudio (AUD)

### Reprodução (PLAYBACK)
- **AUD-PLY-001**: Erro de reprodução: arquivo de áudio não encontrado
- **AUD-PLY-002**: Erro de reprodução: formato de áudio não suportado
- **AUD-PLY-003**: Erro de reprodução: falha ao carregar áudio no Howler
- **AUD-PLY-004**: Erro de volume: valor deve estar entre 0 e 100
- **AUD-PLY-005**: Erro ao descarregar áudio: falha no unload do Howler

### Estado (STATE)
- **AUD-STA-001**: Erro de estado do player: estado inválido
- **AUD-STA-002**: Erro de posição do player: posição inválida

## Erros do Agendador (SCH)

### Sistema (SYSTEM)
- **SCH-SYS-001**: Erro do agendador: falha ao inicializar cron
- **SCH-SYS-002**: Erro do agendador: falha na execução do agendamento
- **SCH-SYS-003**: Erro do agendador: formato de horário inválido (use HH:MM)
- **SCH-SYS-004**: Erro do agendador: dia da semana inválido (0-6)

## Erros do Sistema de Arquivos (FS)

### Upload (UPLOAD)
- **FS-UPL-001**: Erro de upload: arquivo muito grande
- **FS-UPL-002**: Erro de upload: formato de arquivo não suportado
- **FS-UPL-003**: Erro de upload: falha ao salvar arquivo
- **FS-UPL-004**: Erro de upload: pasta de destino não encontrada

### Exclusão (DELETE)
- **FS-DEL-001**: Erro ao deletar: arquivo não encontrado
- **FS-DEL-002**: Erro ao deletar: permissão negada

### Backup (BACKUP)
- **FS-BAK-001**: Erro de backup: falha ao criar arquivo de backup
- **FS-BAK-002**: Erro de restauração: falha ao restaurar backup
- **FS-BAK-003**: Erro de backup: arquivo de backup inválido ou corrompido
- **FS-BAK-004**: Erro de backup: falha na compressão dos dados

## Erros da Interface (UI)

### Validação (VALIDATION)
- **UI-VAL-001**: Erro de validação: campo obrigatório não preenchido
- **UI-VAL-002**: Erro de validação: formato de horário inválido
- **UI-VAL-003**: Erro de validação: seleção de pasta inválida

### Componente (COMPONENT)
- **UI-CMP-001**: Erro de interface: falha ao renderizar componente
- **UI-CMP-002**: Erro de interface: falha ao atualizar estado do componente

## Erros de Atualização (UPD)

### Verificação (CHECK)
- **UPD-CHK-001**: Erro de atualização: falha na conexão de rede
- **UPD-CHK-002**: Erro de atualização: resposta do servidor inválida
- **UPD-CHK-003**: Erro de atualização: falha ao processar versão

### Download (DOWNLOAD)
- **UPD-DWN-001**: Erro de download: falha ao baixar atualização
- **UPD-DWN-002**: Erro de download: checksum do arquivo não confere
- **UPD-DWN-003**: Erro de download: espaço insuficiente em disco

### Instalação (INSTALL)
- **UPD-INS-001**: Erro de instalação: falha ao instalar atualização
- **UPD-INS-002**: Erro de instalação: permissões insuficientes
- **UPD-INS-003**: Erro de instalação: falha ao criar backup antes da atualização

## Como Usar

### Logging de Erros
```typescript
import { ErrorLogger, createError, ERROR_CODES } from './shared/errorCodes'

// Logar um erro
ErrorLogger.log(ERROR_CODES.DATABASE.CREATE.SCHEDULE_INVALID_PARAMS, { 
  folder: folderName 
}, 'ScheduleManager.createSchedule')

// Logar sucesso
ErrorLogger.success('Schedule created successfully', { id, folder, time })

// Criar e lançar erro
throw createError(ERROR_CODES.AUDIO.PLAYBACK.FILE_NOT_FOUND, { 
  filePath: audioFile 
})
```

### Estrutura do Log
Cada log de erro contém:
- **timestamp**: Data e hora do erro
- **code**: Código único do erro
- **message**: Mensagem descritiva em português
- **details**: Informações adicionais sobre o erro
- **context**: Contexto onde o erro ocorreu
- **stack**: Stack trace para debugging

### Monitoramento
- Todos os erros são logados no console durante desenvolvimento
- Em produção, os erros podem ser enviados para serviços de monitoramento
- Logs estruturados facilitam análise automatizada
- Códigos únicos permitem criação de alertas específicos

## Resolução de Problemas

### Erros Comuns
1. **DB-CNX-002**: Verifique se o arquivo `schema.sql` existe na pasta correta
2. **AUD-PLY-001**: Confirme se os arquivos de áudio estão na pasta de música
3. **AUD-PLY-005**: Erro no descarregamento de áudio - geralmente resolvido automaticamente
4. **SCH-SYS-003**: Use formato HH:MM para horários (ex: 08:30, 14:15)
5. **FS-UPL-002**: Suporte apenas MP3, WAV, M4A, OGG, FLAC
6. **UPD-CHK-001**: Verifique conexão com internet para atualizações

### Debugging
- Use o código de erro para localizar rapidamente o problema
- Consulte os detalhes do log para informações específicas
- Verifique o contexto para entender onde o erro ocorreu
- Use o stack trace para identificar a linha exata do código

---

**Nota**: Este sistema de códigos de erro foi implementado para facilitar a manutenção e suporte do MMOSinal. Sempre consulte este documento ao encontrar um erro numerado.
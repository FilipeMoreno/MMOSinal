# MMOSinal - Sistema de Sinal Escolar

Sistema desktop moderno para gerenciar sinais escolares, substituindo sistemas de fita cassete por uma solução digital programável.

## 🎯 Funcionalidades

### ✅ Implementadas
- **Sistema de Áudio Completo**: Reprodução com Howler.js, controle de volume, pause/resume
- **Organização por Pastas**: Músicas organizadas em categorias (sinal, oração, hinos, entrada, especiais)
- **Agendamentos Inteligentes**: Programação semanal com seleção de pasta
- **Controles Manuais**: Botões para sinal manual, hinos e fundo de oração
- **Dashboard em Tempo Real**: Relógio, próximo sinal, status do sistema
- **Backup Completo**: Sistema de backup/restore com compressão
- **Interface Moderna**: Componentes shadcn/ui com design profissional

## 🚀 Como Usar

### Instalação
1. Baixe o instalador mais recente
2. Execute o arquivo `.exe` e siga as instruções
3. O aplicativo será instalado e criará atalhos no desktop e menu iniciar

### Primeiro Uso
1. **Adicionar Músicas**: Vá em "Músicas" e use "Adicionar Músicas" para cada pasta
2. **Configurar Agendamentos**: Em "Agendamentos", crie os horários semanais
3. **Testar Sistema**: Use os botões de controle manual no dashboard

### Organização de Músicas
- **Sinal**: Músicas para sinais principais (intervalos, entrada/saída)
- **Oração**: Fundo musical para momentos de oração
- **Hinos**: Hino Nacional e Hino do Colégio
- **Entrada**: Músicas para recepção dos alunos
- **Especiais**: Ocasiões especiais (formaturas, eventos)

### Agendamentos
- Configure horários por dia da semana
- Selecione qual pasta tocar para cada horário
- Ative/desative agendamentos individualmente
- O sistema calcula automaticamente o próximo sinal

### Backup e Migração
- **Criar Backup**: Salva tudo em arquivo `.mmosinal` comprimido
- **Restaurar Backup**: Importa dados de outro computador
- Inclui: banco de dados, músicas, agendamentos, configurações

## 🔧 Desenvolvimento

### Tecnologias
- **Frontend**: React + TypeScript + shadcn/ui + Tailwind CSS
- **Desktop**: Electron
- **Database**: SQLite (better-sqlite3)
- **Audio**: Howler.js
- **Scheduling**: node-cron
- **Backup**: JSZip

### Setup de Desenvolvimento
```bash
# Instalar dependências
npm install

# Modo desenvolvimento
npm run dev

# Build para produção
npm run build

# Criar instalador
npm run dist:win
```

### Estrutura do Projeto
```
src/
├── main/              # Processo principal Electron
│   ├── database/      # SQLite e schemas
│   ├── services/      # Áudio, agendamento, backup
│   └── main.ts        # Entry point
├── renderer/          # Interface React
│   ├── components/    # Componentes UI
│   └── App.tsx        # App principal
└── shared/            # Tipos compartilhados
```

## 📱 Interface

### Dashboard
- Relógio em tempo real
- Próximo sinal com countdown
- Status do sistema
- Controles manuais rápidos
- Player de áudio integrado

### Músicas
- Upload por arrastar e soltar
- Organização visual por pastas
- Visualização de arquivos
- Suporte: MP3, WAV, M4A, OGG, FLAC

### Agendamentos
- Interface visual para criar/editar
- Seleção de dia da semana e horário
- Escolha de pasta de música
- Ativação/desativação individual

### Configurações
- Controle de volume padrão
- Configurações do sistema
- Informações do aplicativo
- Backup e restauração

## 🎵 Fluxo de Funcionamento

1. **Músicas são organizadas** em pastas específicas
2. **Agendamentos são criados** com dia, hora e pasta
3. **Sistema roda automaticamente** nos horários programados
4. **Músicas continuam** de onde pararam entre execuções
5. **Logs são mantidos** para auditoria

## 📋 Requisitos do Sistema

- Windows 10/11 (64-bit)
- 4GB RAM mínimo
- 500MB espaço em disco
- Placa de som configurada

## 🔒 Dados e Privacidade

- Todos os dados ficam localmente no computador
- Nenhuma informação é enviada para servidores externos
- Backups são criados localmente pelo usuário
- Sistema funciona 100% offline

## 📞 Suporte

Para suporte técnico ou dúvidas:
- Consulte a documentação no aplicativo
- Verifique as configurações de áudio do sistema
- Use a função de backup antes de atualizações

---

**MMOSinal** - Modernizando a comunicação escolar com tecnologia e simplicidade.
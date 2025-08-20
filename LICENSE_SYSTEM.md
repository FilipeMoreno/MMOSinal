# Sistema de Licença MMOSinal - Documentação Técnica

## Visão Geral

O MMOSinal possui um sistema de licença híbrido (online/offline) que controla o acesso às funcionalidades do sistema. O sistema integra com um servidor Supabase para validação online e possui fallback offline para ambientes sem internet.

## Arquitetura

### Componentes Principais

1. **LicenseService** (`src/main/services/licenseService.ts`)
   - Gerencia validação, ativação e controle de licenças
   - Suporte a verificação online via Supabase
   - Fallback offline com licenças pré-definidas
   - Criptografia AES-256 para armazenamento seguro

2. **Servidor de Licença** (`license/supabase/functions/verify-license/index.ts`)
   - Endpoint Supabase para validação online
   - Controla ativações por dispositivo
   - Gerencia limites de uso e expiração

3. **Interface Web de Gestão** (`license/src/`)
   - Dashboard para criar e gerenciar licenças
   - Interface administrativa completa
   - Relatórios e analytics de uso

4. **Componentes React**
   - `LicenseManager.tsx`: Interface de ativação/desativação
   - `LicenseFeatureGuard.tsx`: Proteção de funcionalidades
   - `useLicenseFeatures.ts`: Hook para verificações de licença

## Tipos de Licença

### Trial (30 dias + 7 dias de graça)
- **Funcionalidades**: `basic_audio`, `basic_scheduling`, `limited_folders`, `backup_restore`
- **Limites**: 5 pastas, 10 agendamentos, 3 backups
- **Duração**: 30 dias + 7 dias de período de graça

### Standard (1 ano)
- **Funcionalidades**: Todas do Trial + `unlimited_folders`, `auto_updates`, `system_tray`, `shortcuts`
- **Limites**: 20 pastas, 50 agendamentos, 10 backups
- **Ativações**: 3 dispositivos

### Professional (2 anos)
- **Funcionalidades**: Todas do Standard + `priority_support`, `network_sync`, `advanced_logging`, `time_sync`
- **Limites**: Ilimitado
- **Ativações**: 10 dispositivos

### Enterprise (permanente)
- **Funcionalidades**: Todas + `multi_campus`, `api_access`, `white_label`, `custom_branding`
- **Limites**: Ilimitado
- **Ativações**: 100 dispositivos

## API de Licença

### Main Process (IPC)

```typescript
// Validação de licença
await window.electronAPI.license.validate(key: string)

// Ativação
await window.electronAPI.license.activate(key: string, customerInfo?: object)

// Desativação
await window.electronAPI.license.deactivate()

// Status
await window.electronAPI.license.getStatus()
await window.electronAPI.license.getInfo()
await window.electronAPI.license.getTrialInfo()

// Verificação de funcionalidades
await window.electronAPI.license.hasFeature(feature: string)
await window.electronAPI.licenseCheckFeatureAccess(feature: string)

// Restrições
await window.electronAPI.licenseGetRestrictions()
```

### Renderer Process (Hooks/Components)

```typescript
// Hook principal
const { isLicensed, restrictions, hasFeature } = useLicenseFeatures()

// Proteção de funcionalidades
<LicenseFeatureGuard feature="network_sync">
  <AdvancedComponent />
</LicenseFeatureGuard>

// Badge de funcionalidade premium
<FeatureBadge feature="priority_support">
  <Button>Suporte</Button>
</FeatureBadge>

// Indicador de limites
<LimitIndicator current={5} max={10} feature="folders" />
```

## Integração com Funcionalidades

### Exemplo: Proteção de Funcionalidade Avançada

```typescript
// Em um componente React
const { hasAccess } = useLicenseGuard('advanced_scheduling')

if (!hasAccess) {
  return <LicenseUpgradePrompt feature="advanced_scheduling" />
}

// Funcionalidade liberada
return <AdvancedSchedulingComponent />
```

### Exemplo: Verificação de Limites

```typescript
const { canCreateFolder } = useLicenseFeatures()
const currentFolders = await getFolderCount()

if (await canCreateFolder(currentFolders)) {
  // Permitir criação
} else {
  // Mostrar limite atingido
}
```

## Fluxo de Ativação

### Online (Preferencial)
1. Usuário insere chave de licença
2. Sistema gera fingerprint do dispositivo
3. Requisição para servidor Supabase
4. Validação e criação de ativação
5. Licença salva criptografada localmente

### Offline (Fallback)
1. Usuário insere chave de licença
2. Validação contra banco local de licenças válidas
3. Licença salva criptografada localmente

## Segurança

### Criptografia
- **Algoritmo**: AES-256-CBC
- **Chave**: Derivada de string específica do app
- **IV**: Gerado aleatoriamente para cada operação

### Hardware Fingerprinting
```typescript
const fingerprint = hash([
  os.hostname(),
  os.platform(),
  os.arch(),
  os.cpus()[0].model,
  os.totalmem()
])
```

### Validação de Integridade
- Verificação periódica (24h) para licenças online
- Detecção de alterações no hardware
- Controle de ativações simultâneas

## Configuração do Servidor

### Supabase Setup
1. Configurar projeto Supabase
2. Executar migrations em `license/supabase/migrations/`
3. Deploy da function `verify-license`
4. Configurar variáveis de ambiente

### Variáveis de Ambiente
```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Desenvolvimento e Testes

### Componente de Teste
O `LicenseTestComponent.tsx` fornece interface para testar todas as funcionalidades:
- Status de licença
- Verificação de funcionalidades
- Teste de guards e limites
- Validação de hooks

### Licenças de Teste

```typescript
// Trial
'TRIAL-MMO-2025-0001'
'TRIAL-MMO-2025-0002'

// Standard  
'STD-MMO-2025-A1B2C3'
'STD-MMO-2025-D4E5F6'

// Professional
'PRO-MMO-2025-G7H8I9'
'PRO-MMO-2025-J0K1L2'

// Enterprise
'ENT-MMO-2025-M3N4O5'
'ENT-MMO-2025-P6Q7R8'
```

## Monitoramento e Logs

### Eventos Logados
- Ativação/desativação de licença
- Verificações de funcionalidades
- Tentativas de acesso negadas
- Erros de validação
- Mudanças no status da licença

### Métricas
- Tempo de resposta das validações
- Taxa de sucesso das ativações
- Uso por funcionalidade
- Distribuição por tipo de licença

## Manutenção

### Backup de Licenças
- Licenças são incluídas nos backups do sistema
- Restauração automática com backup

### Renovação
- Notificações automáticas de expiração
- Processo de renovação integrado
- Período de graça configurável

### Troubleshooting
1. **Licença não ativando**: Verificar conectividade e logs
2. **Funcionalidades restritas**: Verificar tipo de licença e limites
3. **Erro de hardware**: Hardware fingerprint mudou, reativar necessário
4. **Trial expirado**: Verificar período de graça ou ativar licença

## Futuras Melhorias

- [ ] Cache distribuído para validações
- [ ] API REST para integrações externas
- [ ] Dashboard de analytics em tempo real
- [ ] Notificações push para administradores
- [ ] Integração com sistemas de pagamento
- [ ] Licenças temporárias para eventos
- [ ] Multi-tenant support
- [ ] Audit trail completo

## Conclusão

O sistema de licença do MMOSinal oferece controle granular sobre funcionalidades, com interface intuitiva e segurança robusta. A arquitetura híbrida garante disponibilidade mesmo offline, enquanto a validação online oferece controle centralizardo e analytics detalhados.
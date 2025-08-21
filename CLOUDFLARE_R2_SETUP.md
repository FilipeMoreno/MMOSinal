# Configuração do Cloudflare R2

Este documento explica como configurar o Cloudflare R2 para backup automático em nuvem no MMOSinal.

## Pré-requisitos

1. Conta no Cloudflare
2. Criar um bucket R2
3. Obter credenciais de acesso (Token API R2)

## Configuração no Cloudflare

### 1. Criar um Bucket R2

1. Acesse o painel do Cloudflare
2. Vá para "R2 Object Storage"
3. Clique em "Create bucket"
4. Digite um nome para o bucket (ex: `mmosinal-backups`)
5. Selecione a localização desejada
6. Clique em "Create bucket"

### 2. Obter Credenciais

1. Na página R2, clique em "Manage R2 API tokens"
2. Clique em "Create API token"
3. Configure as permissões:
   - **Permissions**: Object Read, Object Write, Bucket List
   - **Account**: Sua conta
   - **Zone**: Todas as zonas ou específica
   - **Bucket**: O bucket criado ou todos
4. Clique em "Continue to summary" e depois em "Create token"
5. **IMPORTANTE**: Copie e guarde o Access Key ID e Secret Access Key

### 3. Encontrar o Account ID

1. No painel do Cloudflare, vá para a sidebar direita
2. Localize "Account ID" e copie o valor

## Configuração no MMOSinal

### 1. Acessar Configurações

1. Abra o MMOSinal
2. Vá para "Configurações" (botão na barra superior ou F9)
3. Localize a seção "Cloudflare R2"

### 2. Inserir Credenciais

Preencha os seguintes campos:

- **Account ID**: Seu Account ID do Cloudflare
- **Nome do Bucket**: Nome do bucket criado (ex: `mmosinal-backups`)
- **Access Key ID**: Access Key ID gerado no passo anterior
- **Secret Access Key**: Secret Access Key gerado no passo anterior

### 3. Configurações Avançadas (Opcional)

- **Endpoint**: Deixe em branco para usar o padrão
- **Região**: Deixe como "auto" ou especifique uma região

### 4. Testar Configuração

1. Clique em "Salvar Configuração"
2. Clique em "Testar Conexão" para verificar se tudo está funcionando
3. Se der erro, verifique se as credenciais estão corretas

## Funcionalidades

### Backup Manual

1. Na seção "Gerenciar Backups", clique em "Criar e Enviar Backup"
2. O sistema criará um backup local e o enviará automaticamente para o R2

### Backup Automático

- Os backups automáticos (agendados) serão enviados automaticamente para o R2
- Isso acontece em background sem interação do usuário

### Gerenciar Backups na Nuvem

1. A lista de backups mostra todos os backups armazenados no R2
2. Você pode:
   - **Baixar**: Fazer download de um backup específico
   - **Excluir**: Remover um backup do R2

## Segurança

### Credenciais

- As credenciais são armazenadas localmente de forma criptografada
- Nunca compartilhe suas Access Keys
- Se necessário, você pode regenerar as keys no painel do Cloudflare

### Acesso aos Backups

- Os backups são organizados por máquina (usando um ID único)
- Cada máquina só tem acesso aos seus próprios backups
- Os nomes dos arquivos incluem timestamp para facilitar identificação

## Custos

### Cloudflare R2 Pricing

- **Armazenamento**: $0.015 por GB por mês
- **Class A Operations** (write): $4.50 por milhão de requests
- **Class B Operations** (read): $0.36 por milhão de requests
- **Egress**: Primeiro 10GB grátis por mês

### Estimativa para Escolas

Para uma escola típica:
- Backup médio: ~50MB
- 1 backup por dia: ~1.5GB por mês
- Custo estimado: ~$0.02 por mês

## Resolução de Problemas

### Erro de Conexão

1. Verifique se o Account ID está correto
2. Confirme se as Access Keys são válidas
3. Certifique-se de que o bucket existe
4. Verifique se as permissões do token estão corretas

### Erro de Upload

1. Verifique se há espaço suficiente na conta R2
2. Confirme se as permissões incluem "Object Write"
3. Teste a conexão primeiro

### Backup não Aparece na Lista

1. Aguarde alguns segundos e clique em "Atualizar Lista"
2. Verifique se você está usando o mesmo Account ID
3. Confirme se o backup foi enviado com sucesso

## Suporte

Para problemas relacionados ao Cloudflare R2, consulte:
- [Documentação oficial do R2](https://developers.cloudflare.com/r2/)
- [Comunidade do Cloudflare](https://community.cloudflare.com/)

Para problemas específicos do MMOSinal, entre em contato com o suporte técnico.
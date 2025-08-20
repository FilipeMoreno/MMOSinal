import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Settings, 
  Database, 
  Mail, 
  Shield, 
  Bell, 
  Key, 
  Server,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Configuration() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Mock configuration state
  const [config, setConfig] = useState({
    // General Settings
    systemName: "AppLicense Guardian",
    supportEmail: "suporte@applicense.com",
    maxLicensesPerApp: 1000,
    
    // Security Settings
    requireEmailVerification: true,
    sessionTimeout: 30,
    allowMultipleDevices: true,
    enableAuditLog: true,
    
    // Email Settings
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    smtpEncryption: "tls",
    
    // License Settings
    defaultLicenseDuration: 365,
    autoDeactivateExpired: true,
    gracePersonPeriod: 7,
    
    // API Settings
    apiRateLimit: 1000,
    enableCORS: true,
    requireApiKey: false,
    
    // Notifications
    emailNotifications: true,
    expirationWarning: 30,
    lowActivationsAlert: true
  });

  const handleSave = async () => {
    setLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Configurações salvas",
      description: "Todas as alterações foram aplicadas com sucesso."
    });
    
    setLoading(false);
  };

  const handleReset = () => {
    if (confirm("Tem certeza que deseja restaurar as configurações padrão? Esta ação não pode ser desfeita.")) {
      // Reset to default values
      toast({
        title: "Configurações restauradas",
        description: "Todas as configurações foram restauradas aos valores padrão."
      });
    }
  };

  const exportConfig = () => {
    const configJson = JSON.stringify(config, null, 2);
    const blob = new Blob([configJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'applicense-config.json';
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Configuração exportada",
      description: "Arquivo de configuração baixado com sucesso."
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Configurações</h1>
          <p className="text-muted-foreground">
            Configure o comportamento e segurança do sistema
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportConfig} className="gap-2">
            <Download className="w-4 h-4" />
            Exportar
          </Button>
          <Button variant="outline" onClick={handleReset} className="gap-2">
            <Upload className="w-4 h-4" />
            Restaurar Padrão
          </Button>
          <Button onClick={handleSave} disabled={loading} className="gap-2">
            {loading ? (
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Settings className="w-4 h-4" />
            )}
            Salvar Alterações
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" />
              Configurações Gerais
            </CardTitle>
            <CardDescription>
              Configurações básicas do sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="systemName">Nome do Sistema</Label>
                <Input
                  id="systemName"
                  value={config.systemName}
                  onChange={(e) => setConfig(prev => ({ ...prev, systemName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supportEmail">Email de Suporte</Label>
                <Input
                  id="supportEmail"
                  type="email"
                  value={config.supportEmail}
                  onChange={(e) => setConfig(prev => ({ ...prev, supportEmail: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxLicensesPerApp">Máximo de Licenças por Aplicativo</Label>
              <Input
                id="maxLicensesPerApp"
                type="number"
                value={config.maxLicensesPerApp}
                onChange={(e) => setConfig(prev => ({ ...prev, maxLicensesPerApp: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Configurações de Segurança
            </CardTitle>
            <CardDescription>
              Defina políticas de segurança e autenticação
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="requireEmailVerification">Verificação de Email Obrigatória</Label>
                <p className="text-sm text-muted-foreground">Exigir verificação de email para novos usuários</p>
              </div>
              <Switch
                id="requireEmailVerification"
                checked={config.requireEmailVerification}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, requireEmailVerification: checked }))}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="allowMultipleDevices">Permitir Múltiplos Dispositivos</Label>
                <p className="text-sm text-muted-foreground">Permite ativação da mesma licença em vários dispositivos</p>
              </div>
              <Switch
                id="allowMultipleDevices"
                checked={config.allowMultipleDevices}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, allowMultipleDevices: checked }))}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableAuditLog">Log de Auditoria</Label>
                <p className="text-sm text-muted-foreground">Registrar todas as ações realizadas no sistema</p>
              </div>
              <Switch
                id="enableAuditLog"
                checked={config.enableAuditLog}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, enableAuditLog: checked }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="sessionTimeout">Timeout de Sessão (minutos)</Label>
              <Input
                id="sessionTimeout"
                type="number"
                value={config.sessionTimeout}
                onChange={(e) => setConfig(prev => ({ ...prev, sessionTimeout: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* License Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              Configurações de Licenças
            </CardTitle>
            <CardDescription>
              Defina comportamentos padrão para licenças
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="defaultLicenseDuration">Duração Padrão (dias)</Label>
                <Input
                  id="defaultLicenseDuration"
                  type="number"
                  value={config.defaultLicenseDuration}
                  onChange={(e) => setConfig(prev => ({ ...prev, defaultLicenseDuration: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gracePersonPeriod">Período de Graça (dias)</Label>
                <Input
                  id="gracePersonPeriod"
                  type="number"
                  value={config.gracePersonPeriod}
                  onChange={(e) => setConfig(prev => ({ ...prev, gracePersonPeriod: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="autoDeactivateExpired">Desativar Licenças Expiradas Automaticamente</Label>
                <p className="text-sm text-muted-foreground">Desativar automaticamente licenças após a expiração</p>
              </div>
              <Switch
                id="autoDeactivateExpired"
                checked={config.autoDeactivateExpired}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, autoDeactivateExpired: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* API Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              Configurações da API
            </CardTitle>
            <CardDescription>
              Configure limites e segurança da API
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="apiRateLimit">Limite de Requisições (por hora)</Label>
              <Input
                id="apiRateLimit"
                type="number"
                value={config.apiRateLimit}
                onChange={(e) => setConfig(prev => ({ ...prev, apiRateLimit: parseInt(e.target.value) || 0 }))}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="enableCORS">Habilitar CORS</Label>
                <p className="text-sm text-muted-foreground">Permitir requisições cross-origin</p>
              </div>
              <Switch
                id="enableCORS"
                checked={config.enableCORS}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, enableCORS: checked }))}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="requireApiKey">Exigir Chave de API</Label>
                <p className="text-sm text-muted-foreground">Exigir autenticação via API key</p>
              </div>
              <Switch
                id="requireApiKey"
                checked={config.requireApiKey}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, requireApiKey: checked }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Configurações de Notificações
            </CardTitle>
            <CardDescription>
              Configure alertas e notificações do sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="emailNotifications">Notificações por Email</Label>
                <p className="text-sm text-muted-foreground">Enviar notificações importantes por email</p>
              </div>
              <Switch
                id="emailNotifications"
                checked={config.emailNotifications}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, emailNotifications: checked }))}
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="lowActivationsAlert">Alertas de Baixas Ativações</Label>
                <p className="text-sm text-muted-foreground">Notificar quando poucas licenças estão sendo usadas</p>
              </div>
              <Switch
                id="lowActivationsAlert"
                checked={config.lowActivationsAlert}
                onCheckedChange={(checked) => setConfig(prev => ({ ...prev, lowActivationsAlert: checked }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="expirationWarning">Aviso de Expiração (dias antes)</Label>
              <Input
                id="expirationWarning"
                type="number"
                value={config.expirationWarning}
                onChange={(e) => setConfig(prev => ({ ...prev, expirationWarning: parseInt(e.target.value) || 0 }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              Status do Sistema
            </CardTitle>
            <CardDescription>
              Informações sobre o estado atual do sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-success/10 border border-success/20">
                <CheckCircle className="w-5 h-5 text-success" />
                <div>
                  <p className="font-medium text-success">Database</p>
                  <p className="text-xs text-success/80">Conectado</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 rounded-lg bg-success/10 border border-success/20">
                <CheckCircle className="w-5 h-5 text-success" />
                <div>
                  <p className="font-medium text-success">API</p>
                  <p className="text-xs text-success/80">Funcionando</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
                <AlertTriangle className="w-5 h-5 text-warning" />
                <div>
                  <p className="font-medium text-warning">Email</p>
                  <p className="text-xs text-warning/80">Não configurado</p>
                </div>
              </div>
            </div>
            
            <Separator className="my-4" />
            
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="w-4 h-4" />
              <span>Versão do sistema: 1.0.0 | Última atualização: Hoje</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
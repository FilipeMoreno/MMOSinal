import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Key, Search, Copy, Edit, Trash2, AlertTriangle, CheckCircle, Clock, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useSearchParams } from "react-router-dom";

interface License {
  id: string;
  application_id: string;
  license_key: string;
  customer_name: string;
  customer_email: string;
  expires_at: string | null;
  is_active: boolean;
  max_activations: number;
  current_activations: number;
  created_at: string;
  applications: {
    name: string;
  };
}

interface Application {
  id: string;
  name: string;
}

export default function Licenses() {
  const [licenses, setLicenses] = useState<License[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterApp, setFilterApp] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingLicense, setEditingLicense] = useState<License | null>(null);
  const [formData, setFormData] = useState({
    application_id: "",
    customer_name: "",
    customer_email: "",
    expires_at: "",
    max_activations: 1
  });
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    fetchLicenses();
    fetchApplications();
    
    // Handle URL filters
    const appFilter = searchParams.get('app');
    const statusFilter = searchParams.get('filter');
    if (appFilter) setFilterApp(appFilter);
    if (statusFilter === 'expiring') setFilterStatus('expiring');
  }, [searchParams]);

  const fetchLicenses = async () => {
    try {
      const { data, error } = await supabase
        .from('licenses')
        .select(`
          *,
          applications(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLicenses(data || []);
    } catch (error) {
      console.error('Error fetching licenses:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar licenças",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('applications')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const handleEditLicense = (license: License) => {
    setEditingLicense(license);
    setFormData({
      application_id: license.application_id,
      customer_name: license.customer_name,
      customer_email: license.customer_email || "",
      expires_at: license.expires_at ? license.expires_at.split('T')[0] : "",
      max_activations: license.max_activations
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateLicense = async () => {
    if (!editingLicense || !formData.application_id || !formData.customer_name.trim()) {
      toast({
        title: "Erro",
        description: "Aplicativo e nome do cliente são obrigatórios",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('licenses')
        .update({
          application_id: formData.application_id,
          customer_name: formData.customer_name,
          customer_email: formData.customer_email || null,
          expires_at: formData.expires_at || null,
          max_activations: formData.max_activations
        })
        .eq('id', editingLicense.id);

      if (error) throw error;

      // Log activity
      await supabase.from('activity_logs').insert({
        action: 'UPDATE',
        entity_type: 'license',
        entity_id: editingLicense.id,
        entity_name: formData.customer_name,
        description: `Licença editada para ${formData.customer_name}`
      });

      toast({
        title: "Sucesso",
        description: "Licença atualizada com sucesso"
      });

      setIsEditDialogOpen(false);
      setEditingLicense(null);
      setFormData({
        application_id: "",
        customer_name: "",
        customer_email: "",
        expires_at: "",
        max_activations: 1
      });
      fetchLicenses();
    } catch (error) {
      console.error('Error updating license:', error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar licença",
        variant: "destructive"
      });
    }
  };

  const handleCreateLicense = async () => {
    if (!formData.application_id || !formData.customer_name.trim()) {
      toast({
        title: "Erro",
        description: "Aplicativo e nome do cliente são obrigatórios",
        variant: "destructive"
      });
      return;
    }

    try {
      // Generate license key
      const { data: keyData } = await supabase
        .rpc('generate_license_key');

      const licenseData = {
        application_id: formData.application_id,
        license_key: keyData,
        customer_name: formData.customer_name,
        customer_email: formData.customer_email || null,
        expires_at: formData.expires_at || null,
        max_activations: formData.max_activations
      };

      const { error } = await supabase
        .from('licenses')
        .insert([licenseData]);

      if (error) throw error;

      // Log activity
      await supabase.from('activity_logs').insert({
        action: 'CREATE',
        entity_type: 'license',
        entity_name: formData.customer_name,
        description: `Nova licença criada para ${formData.customer_name}`
      });

      toast({
        title: "Sucesso",
        description: "Licença criada com sucesso"
      });

      setIsCreateDialogOpen(false);
      setFormData({
        application_id: "",
        customer_name: "",
        customer_email: "",
        expires_at: "",
        max_activations: 1
      });
      fetchLicenses();
    } catch (error) {
      console.error('Error creating license:', error);
      toast({
        title: "Erro",
        description: "Falha ao criar licença",
        variant: "destructive"
      });
    }
  };

  const copyLicenseKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast({
      title: "Copiado!",
      description: "Chave da licença copiada para a área de transferência"
    });
  };

  const toggleLicenseStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('licenses')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: `Licença ${!currentStatus ? 'ativada' : 'desativada'} com sucesso`
      });

      fetchLicenses();
    } catch (error) {
      console.error('Error updating license:', error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar licença",
        variant: "destructive"
      });
    }
  };

  const getStatusInfo = (license: License) => {
    if (!license.is_active) {
      return {
        status: 'inactive',
        label: 'Inativa',
        color: 'text-muted-foreground',
        bgColor: 'bg-muted',
        icon: XCircle
      };
    }

    if (license.expires_at) {
      const expiresAt = new Date(license.expires_at);
      const now = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(now.getDate() + 30);

      if (expiresAt < now) {
        return {
          status: 'expired',
          label: 'Expirada',
          color: 'text-destructive',
          bgColor: 'bg-destructive/10',
          icon: AlertTriangle
        };
      }

      if (expiresAt < thirtyDaysFromNow) {
        return {
          status: 'expiring',
          label: 'Expirando',
          color: 'text-warning',
          bgColor: 'bg-warning/10',
          icon: Clock
        };
      }
    }

    return {
      status: 'active',
      label: 'Ativa',
      color: 'text-success',
      bgColor: 'bg-success/10',
      icon: CheckCircle
    };
  };

  const filteredLicenses = licenses.filter(license => {
    const matchesSearch = 
      license.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      license.customer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      license.license_key.toLowerCase().includes(searchTerm.toLowerCase()) ||
      license.applications.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesApp = filterApp === "all" || license.application_id === filterApp;

    const statusInfo = getStatusInfo(license);
    const matchesStatus = filterStatus === "all" || 
      (filterStatus === "active" && statusInfo.status === "active") ||
      (filterStatus === "inactive" && statusInfo.status === "inactive") ||
      (filterStatus === "expired" && statusInfo.status === "expired") ||
      (filterStatus === "expiring" && statusInfo.status === "expiring");

    return matchesSearch && matchesApp && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Licenças</h1>
          <p className="text-muted-foreground">
            Gerencie licenças de todos os seus aplicativos
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Nova Licença
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Nova Licença</DialogTitle>
              <DialogDescription>
                Gere uma nova licença para um cliente específico.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="application">Aplicativo</Label>
                <Select value={formData.application_id} onValueChange={(value) => setFormData(prev => ({ ...prev, application_id: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um aplicativo" />
                  </SelectTrigger>
                  <SelectContent>
                    {applications.map((app) => (
                      <SelectItem key={app.id} value={app.id}>
                        {app.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer_name">Nome do Cliente</Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, customer_name: e.target.value }))}
                  placeholder="Nome completo do cliente"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customer_email">Email do Cliente</Label>
                <Input
                  id="customer_email"
                  type="email"
                  value={formData.customer_email}
                  onChange={(e) => setFormData(prev => ({ ...prev, customer_email: e.target.value }))}
                  placeholder="email@exemplo.com"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expires_at">Data de Expiração</Label>
                  <Input
                    id="expires_at"
                    type="date"
                    value={formData.expires_at}
                    onChange={(e) => setFormData(prev => ({ ...prev, expires_at: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max_activations">Máx. Ativações</Label>
                  <Input
                    id="max_activations"
                    type="number"
                    min="1"
                    value={formData.max_activations}
                    onChange={(e) => setFormData(prev => ({ ...prev, max_activations: parseInt(e.target.value) || 1 }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateLicense}>
                Criar Licença
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Licença</DialogTitle>
            <DialogDescription>
              Atualize as informações da licença.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit_application">Aplicativo</Label>
              <Select value={formData.application_id} onValueChange={(value) => setFormData(prev => ({ ...prev, application_id: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um aplicativo" />
                </SelectTrigger>
                <SelectContent>
                  {applications.map((app) => (
                    <SelectItem key={app.id} value={app.id}>
                      {app.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_customer_name">Nome do Cliente</Label>
              <Input
                id="edit_customer_name"
                value={formData.customer_name}
                onChange={(e) => setFormData(prev => ({ ...prev, customer_name: e.target.value }))}
                placeholder="Nome completo do cliente"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_customer_email">Email do Cliente</Label>
              <Input
                id="edit_customer_email"
                type="email"
                value={formData.customer_email}
                onChange={(e) => setFormData(prev => ({ ...prev, customer_email: e.target.value }))}
                placeholder="email@exemplo.com"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_expires_at">Data de Expiração</Label>
                <Input
                  id="edit_expires_at"
                  type="date"
                  value={formData.expires_at}
                  onChange={(e) => setFormData(prev => ({ ...prev, expires_at: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_max_activations">Máx. Ativações</Label>
                <Input
                  id="edit_max_activations"
                  type="number"
                  min="1"
                  value={formData.max_activations}
                  onChange={(e) => setFormData(prev => ({ ...prev, max_activations: parseInt(e.target.value) || 1 }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleUpdateLicense}>
              Atualizar Licença
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Buscar licenças..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={filterApp} onValueChange={setFilterApp}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Todos os aplicativos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os aplicativos</SelectItem>
              {applications.map((app) => (
                <SelectItem key={app.id} value={app.id}>
                  {app.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">Ativas</SelectItem>
              <SelectItem value="expiring">Expirando</SelectItem>
              <SelectItem value="expired">Expiradas</SelectItem>
              <SelectItem value="inactive">Inativas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Licenses Grid */}
      {filteredLicenses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Key className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhuma licença encontrada</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || filterApp !== "all" || filterStatus !== "all" 
                ? "Tente ajustar os filtros de busca." 
                : "Comece criando sua primeira licença."}
            </p>
            {!searchTerm && filterApp === "all" && filterStatus === "all" && (
              <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Criar Primeira Licença
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredLicenses.map((license) => {
            const statusInfo = getStatusInfo(license);
            const StatusIcon = statusInfo.icon;
            
            return (
              <Card key={license.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-lg">{license.customer_name}</h3>
                            <Badge variant="outline" className={`${statusInfo.color} ${statusInfo.bgColor} border-current`}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusInfo.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{license.applications.name}</p>
                          {license.customer_email && (
                            <p className="text-sm text-muted-foreground">{license.customer_email}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Chave da Licença</p>
                          <div className="flex items-center gap-2">
                            <code className="bg-muted px-2 py-1 rounded text-xs font-mono">
                              {license.license_key}
                            </code>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyLicenseKey(license.license_key)}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        <div>
                          <p className="text-muted-foreground">Ativações</p>
                          <p className="font-medium">
                            {license.current_activations} / {license.max_activations}
                          </p>
                        </div>

                        <div>
                          <p className="text-muted-foreground">
                            {license.expires_at ? 'Expira em' : 'Validade'}
                          </p>
                          <p className="font-medium">
                            {license.expires_at 
                              ? new Date(license.expires_at).toLocaleDateString('pt-BR')
                              : 'Ilimitada'
                            }
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditLicense(license)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleLicenseStatus(license.id, license.is_active)}
                        className={license.is_active ? 'text-destructive hover:text-destructive' : 'text-success hover:text-success'}
                      >
                        {license.is_active ? 'Desativar' : 'Ativar'}
                      </Button>
                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
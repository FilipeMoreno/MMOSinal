import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, GitBranch, Search, Download, Edit, Trash2, Calendar, Tag, Package, Upload, File } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useSearchParams } from "react-router-dom";

interface Release {
  id: string;
  application_id: string;
  version: string;
  changelog: string;
  download_url: string;
  is_stable: boolean;
  created_at: string;
  applications: {
    name: string;
  };
}

interface Application {
  id: string;
  name: string;
}

export default function Releases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterApp, setFilterApp] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    application_id: "",
    version: "",
    changelog: "",
    download_url: "",
    is_stable: true
  });
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    fetchReleases();
    fetchApplications();
    
    // Handle URL filters
    const appFilter = searchParams.get('app');
    if (appFilter) setFilterApp(appFilter);
  }, [searchParams]);

  const fetchReleases = async () => {
    try {
      const { data, error } = await supabase
        .from('releases')
        .select(`
          *,
          applications(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReleases(data || []);
    } catch (error) {
      console.error('Error fetching releases:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar releases",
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadedFile(file);
    setUploading(true);

    try {
      const fileName = `${Date.now()}-${file.name}`;
      const { data, error } = await supabase.storage
        .from('releases')
        .upload(fileName, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('releases')
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, download_url: publicUrl }));

      toast({
        title: "Sucesso",
        description: "Arquivo enviado com sucesso"
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Erro",
        description: "Falha ao enviar arquivo",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleCreateRelease = async () => {
    if (!formData.application_id || !formData.version.trim()) {
      toast({
        title: "Erro",
        description: "Aplicativo e versão são obrigatórios",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('releases')
        .insert([formData]);

      if (error) throw error;

      // Log activity
      await supabase.from('activity_logs').insert({
        action: 'CREATE',
        entity_type: 'release',
        entity_name: `${applications.find(app => app.id === formData.application_id)?.name} v${formData.version}`,
        description: `Novo release criado: v${formData.version}`
      });

      toast({
        title: "Sucesso",
        description: "Release criado com sucesso"
      });

      setIsCreateDialogOpen(false);
      setFormData({
        application_id: "",
        version: "",
        changelog: "",
        download_url: "",
        is_stable: true
      });
      setUploadedFile(null);
      fetchReleases();
    } catch (error) {
      console.error('Error creating release:', error);
      toast({
        title: "Erro",
        description: "Falha ao criar release",
        variant: "destructive"
      });
    }
  };

  const handleDeleteRelease = async (id: string, version: string) => {
    if (!confirm(`Tem certeza que deseja excluir o release ${version}? Esta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('releases')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Release excluído com sucesso"
      });

      fetchReleases();
    } catch (error) {
      console.error('Error deleting release:', error);
      toast({
        title: "Erro",
        description: "Falha ao excluir release",
        variant: "destructive"
      });
    }
  };

  const filteredReleases = releases.filter(release => {
    const matchesSearch = 
      release.version.toLowerCase().includes(searchTerm.toLowerCase()) ||
      release.changelog?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      release.applications.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesApp = filterApp === "all" || release.application_id === filterApp;

    const matchesType = filterType === "all" || 
      (filterType === "stable" && release.is_stable) ||
      (filterType === "beta" && !release.is_stable);

    return matchesSearch && matchesApp && matchesType;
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
          <h1 className="text-3xl font-bold">Releases</h1>
          <p className="text-muted-foreground">
            Gerencie versões e atualizações dos seus aplicativos
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Novo Release
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Criar Novo Release</DialogTitle>
              <DialogDescription>
                Publique uma nova versão de um aplicativo.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
                  <Label htmlFor="version">Versão</Label>
                  <Input
                    id="version"
                    value={formData.version}
                    onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                    placeholder="Ex: 1.2.0"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Upload de Arquivo</Label>
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                  <div className="flex flex-col items-center gap-4">
                    {uploadedFile ? (
                      <div className="flex items-center gap-2">
                        <File className="w-5 h-5 text-primary" />
                        <span className="text-sm">{uploadedFile.name}</span>
                      </div>
                    ) : (
                      <Upload className="w-8 h-8 text-muted-foreground" />
                    )}
                    <div className="text-center">
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <span className="text-sm font-medium text-primary hover:text-primary/80">
                          {uploading ? "Enviando..." : "Clique para enviar"}
                        </span>
                        <p className="text-xs text-muted-foreground mt-1">
                          Arquivos até 50MB
                        </p>
                      </label>
                      <input
                        id="file-upload"
                        type="file"
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="download_url">URL de Download (ou faça upload acima)</Label>
                <Input
                  id="download_url"
                  type="url"
                  value={formData.download_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, download_url: e.target.value }))}
                  placeholder="https://exemplo.com/arquivo.zip"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="changelog">Changelog</Label>
                <Textarea
                  id="changelog"
                  value={formData.changelog}
                  onChange={(e) => setFormData(prev => ({ ...prev, changelog: e.target.value }))}
                  placeholder="- Nova funcionalidade X&#10;- Correção de bug Y&#10;- Melhorias de performance"
                  rows={6}
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_stable"
                  checked={formData.is_stable}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_stable: checked }))}
                />
                <Label htmlFor="is_stable">Release estável (recomendado para produção)</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateRelease}>
                Criar Release
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Buscar releases..."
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

          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="stable">Estável</SelectItem>
              <SelectItem value="beta">Beta</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Releases Grid */}
      {filteredReleases.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <GitBranch className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum release encontrado</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || filterApp !== "all" || filterType !== "all" 
                ? "Tente ajustar os filtros de busca." 
                : "Comece criando seu primeiro release."}
            </p>
            {!searchTerm && filterApp === "all" && filterType === "all" && (
              <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Criar Primeiro Release
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredReleases.map((release) => (
            <Card key={release.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 bg-gradient-to-br from-accent to-primary rounded-lg flex items-center justify-center">
                            <Package className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">{release.applications.name}</h3>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="gap-1">
                                <Tag className="w-3 h-3" />
                                v{release.version}
                              </Badge>
                              <Badge 
                                variant={release.is_stable ? "default" : "secondary"}
                                className={release.is_stable ? "bg-success text-success-foreground" : ""}
                              >
                                {release.is_stable ? "Estável" : "Beta"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(release.created_at).toLocaleDateString('pt-BR')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {release.changelog && (
                      <div>
                        <h4 className="font-medium mb-2">Changelog:</h4>
                        <div className="bg-muted/50 p-3 rounded-lg">
                          <pre className="text-sm whitespace-pre-wrap text-muted-foreground">
                            {release.changelog}
                          </pre>
                        </div>
                      </div>
                    )}

                    {release.download_url && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(release.download_url, '_blank')}
                          className="gap-2"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </Button>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {release.download_url}
                        </code>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleDeleteRelease(release.id, release.version)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
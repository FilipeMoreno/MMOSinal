import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Package, Key, GitBranch, Activity, TrendingUp, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface DashboardStats {
  totalApplications: number;
  totalLicenses: number;
  activeLicenses: number;
  expiringSoon: number;
  totalReleases: number;
  recentActivations: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalApplications: 0,
    totalLicenses: 0,
    activeLicenses: 0,
    expiringSoon: 0,
    totalReleases: 0,
    recentActivations: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // Get applications count
      const { count: appsCount } = await supabase
        .from('applications')
        .select('*', { count: 'exact', head: true });

      // Get licenses stats
      const { count: licensesCount } = await supabase
        .from('licenses')
        .select('*', { count: 'exact', head: true });

      const { count: activeLicensesCount } = await supabase
        .from('licenses')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Get licenses expiring in next 30 days
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      
      const { count: expiringSoonCount } = await supabase
        .from('licenses')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .not('expires_at', 'is', null)
        .lte('expires_at', thirtyDaysFromNow.toISOString());

      // Get releases count
      const { count: releasesCount } = await supabase
        .from('releases')
        .select('*', { count: 'exact', head: true });

      // Get recent activations (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const { count: recentActivationsCount } = await supabase
        .from('license_activations')
        .select('*', { count: 'exact', head: true })
        .gte('activated_at', sevenDaysAgo.toISOString());

      setStats({
        totalApplications: appsCount || 0,
        totalLicenses: licensesCount || 0,
        activeLicenses: activeLicensesCount || 0,
        expiringSoon: expiringSoonCount || 0,
        totalReleases: releasesCount || 0,
        recentActivations: recentActivationsCount || 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Aplicativos",
      value: stats.totalApplications,
      description: "Total de aplicativos registrados",
      icon: Package,
      color: "text-primary",
      bgColor: "bg-primary/10",
      action: () => navigate('/applications')
    },
    {
      title: "Licenças Ativas",
      value: stats.activeLicenses,
      description: `${stats.totalLicenses} licenças no total`,
      icon: Key,
      color: "text-success",
      bgColor: "bg-success/10",
      action: () => navigate('/licenses')
    },
    {
      title: "Expirando em Breve",
      value: stats.expiringSoon,
      description: "Próximos 30 dias",
      icon: AlertTriangle,
      color: "text-warning",
      bgColor: "bg-warning/10",
      action: () => navigate('/licenses?filter=expiring')
    },
    {
      title: "Releases",
      value: stats.totalReleases,
      description: "Versões publicadas",
      icon: GitBranch,
      color: "text-accent",
      bgColor: "bg-accent/10",
      action: () => navigate('/releases')
    },
    {
      title: "Ativações Recentes",
      value: stats.recentActivations,
      description: "Últimos 7 dias",
      icon: TrendingUp,
      color: "text-primary",
      bgColor: "bg-primary/10",
      action: () => navigate('/analytics')
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Visão geral do sistema de gerenciamento de licenças
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={() => navigate('/applications/new')} className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Aplicativo
          </Button>
          <Button variant="outline" onClick={() => navigate('/licenses/new')} className="gap-2">
            <Key className="w-4 h-4" />
            Nova Licença
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Card 
              key={index} 
              className="hover:shadow-md transition-all duration-200 cursor-pointer group hover:scale-105"
              onClick={card.action}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </CardTitle>
                <div className={`w-8 h-8 rounded-lg ${card.bgColor} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.value}</div>
                <p className="text-xs text-muted-foreground">
                  {card.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Ações Rápidas
            </CardTitle>
            <CardDescription>
              Acesso rápido às funcionalidades principais
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 h-12"
              onClick={() => navigate('/applications/new')}
            >
              <Package className="w-4 h-4" />
              <div className="text-left">
                <div className="font-medium">Criar Aplicativo</div>
                <div className="text-xs text-muted-foreground">Registrar novo aplicativo</div>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 h-12"
              onClick={() => navigate('/licenses/new')}
            >
              <Key className="w-4 h-4" />
              <div className="text-left">
                <div className="font-medium">Gerar Licença</div>
                <div className="text-xs text-muted-foreground">Criar nova licença</div>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full justify-start gap-2 h-12"
              onClick={() => navigate('/releases/new')}
            >
              <GitBranch className="w-4 h-4" />
              <div className="text-left">
                <div className="font-medium">Publicar Release</div>
                <div className="text-xs text-muted-foreground">Nova versão do aplicativo</div>
              </div>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API de Verificação</CardTitle>
            <CardDescription>
              Endpoint para verificação de licenças pelos aplicativos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="bg-muted/50 p-3 rounded-lg font-mono text-sm">
                <div className="text-muted-foreground mb-1">POST</div>
                <div className="break-all">
                  https://uenrhtrgwhkrrqfwgfav.supabase.co/functions/v1/verify-license
                </div>
              </div>
              
              <div className="text-sm text-muted-foreground">
                <p className="mb-2">Parâmetros necessários:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li><code>licenseKey</code> - Chave da licença</li>
                  <li><code>deviceFingerprint</code> - Identificador do dispositivo</li>
                  <li><code>appName</code> - Nome do aplicativo</li>
                </ul>
              </div>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => window.open('https://docs.supabase.com/docs/guides/functions', '_blank')}
              >
                Ver Documentação
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
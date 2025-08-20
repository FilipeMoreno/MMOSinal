import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Activity, TrendingUp, Users, Calendar, Download, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AnalyticsData {
  activationsPerDay: Array<{ date: string; activations: number }>;
  licensesByApp: Array<{ name: string; count: number; color: string }>;
  statusDistribution: Array<{ status: string; count: number; color: string }>;
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
    application?: string;
  }>;
}

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData>({
    activationsPerDay: [],
    licensesByApp: [],
    statusDistribution: [],
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("7d");

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
      startDate.setDate(endDate.getDate() - days);

      // Fetch activations per day
      const { data: activations } = await supabase
        .from('license_activations')
        .select('activated_at')
        .gte('activated_at', startDate.toISOString())
        .order('activated_at');

      // Process activations per day
      const activationsMap = new Map();
      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(date.getDate() + i);
        activationsMap.set(date.toISOString().split('T')[0], 0);
      }

      activations?.forEach(activation => {
        const date = activation.activated_at.split('T')[0];
        activationsMap.set(date, (activationsMap.get(date) || 0) + 1);
      });

      const activationsPerDay = Array.from(activationsMap.entries()).map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' }),
        activations: count
      }));

      // Fetch licenses by application
      const { data: licensesByApp } = await supabase
        .from('licenses')
        .select(`
          applications(name),
          id
        `);

      const appCounts = new Map();
      licensesByApp?.forEach(license => {
        const appName = license.applications?.name || 'Sem aplicativo';
        appCounts.set(appName, (appCounts.get(appName) || 0) + 1);
      });

      const licensesByAppData = Array.from(appCounts.entries()).map(([name, count], index) => ({
        name,
        count,
        color: COLORS[index % COLORS.length]
      }));

      // Fetch license status distribution
      const { data: allLicenses } = await supabase
        .from('licenses')
        .select('is_active, expires_at');

      const statusCounts = { active: 0, expired: 0, inactive: 0 };
      const now = new Date();

      allLicenses?.forEach(license => {
        if (!license.is_active) {
          statusCounts.inactive++;
        } else if (license.expires_at && new Date(license.expires_at) < now) {
          statusCounts.expired++;
        } else {
          statusCounts.active++;
        }
      });

      const statusDistribution = [
        { status: 'Ativas', count: statusCounts.active, color: '#10b981' },
        { status: 'Expiradas', count: statusCounts.expired, color: '#ef4444' },
        { status: 'Inativas', count: statusCounts.inactive, color: '#6b7280' }
      ];

      // Fetch recent activity from database
      const { data: recentActivity } = await supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      const formattedActivity = recentActivity?.map(activity => ({
        id: activity.id,
        type: activity.action.toLowerCase(),
        description: activity.description,
        timestamp: activity.created_at,
        application: activity.entity_name
      })) || [];

      setData({
        activationsPerDay,
        licensesByApp: licensesByAppData,
        statusDistribution,
        recentActivity: formattedActivity
      });

    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'activation':
        return <Activity className="w-4 h-4 text-success" />;
      case 'license_created':
        return <Users className="w-4 h-4 text-primary" />;
      case 'release':
        return <Download className="w-4 h-4 text-accent" />;
      default:
        return <Eye className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getRelativeTime = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 60) {
      return `${diffInMinutes}m atrás`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h atrás`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d atrás`;
    }
  };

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
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">
            Acompanhe o desempenho e uso dos seus aplicativos
          </p>
        </div>
        
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Últimos 7 dias</SelectItem>
            <SelectItem value="30d">Últimos 30 dias</SelectItem>
            <SelectItem value="90d">Últimos 90 dias</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activations Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Ativações por Dia
            </CardTitle>
            <CardDescription>
              Número de novas ativações de licenças ao longo do tempo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.activationsPerDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="activations" 
                    stroke="#8b5cf6" 
                    strokeWidth={2}
                    dot={{ fill: '#8b5cf6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* License Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Status das Licenças
            </CardTitle>
            <CardDescription>
              Distribuição atual do status das licenças
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {data.statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-4">
              {data.statusDistribution.map((entry, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-sm">{entry.status}: {entry.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Licenses by Application */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Licenças por Aplicativo
            </CardTitle>
            <CardDescription>
              Distribuição de licenças entre os aplicativos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.licensesByApp}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Atividade Recente
            </CardTitle>
            <CardDescription>
              Últimas ações realizadas no sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="mt-0.5">
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.description}</p>
                    {activity.application && (
                      <p className="text-xs text-muted-foreground">{activity.application}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {getRelativeTime(activity.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
              
              {data.recentActivity.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhuma atividade recente</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
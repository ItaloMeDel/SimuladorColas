import { Card } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { TrendingUp, Users, Clock, Activity, CheckCircle } from 'lucide-react';

interface Metrics {
  avgQueueLength: number;
  avgSystemLength: number;
  avgWaitingTime: number;
  avgSystemTime: number;
  utilization: number;
  queueLength: number;
  systemLength: number;
  serversActive: number;
  totalServed: number;
}

interface TheoreticalMetrics {
  valid: boolean;
  Lq?: number;
  Ls?: number;
  Wq?: number;
  Ws?: number;
  rho?: number;
  message?: string;
}

interface MetricsPanelProps {
  metrics: Metrics;
  theoretical?: TheoreticalMetrics;
  totalServers: number;
}

function MetricCard({ 
  icon: Icon, 
  title, 
  value, 
  theoretical, 
  unit = '',
  color = 'blue' 
}: { 
  icon: any; 
  title: string; 
  value: number; 
  theoretical?: number;
  unit?: string;
  color?: string;
}) {
  const colorClasses = {
    blue: 'text-blue-500',
    green: 'text-green-500',
    orange: 'text-orange-500',
    purple: 'text-purple-500'
  };

  const difference = theoretical !== undefined ? ((value - theoretical) / theoretical * 100) : null;

  return (
    <div className="p-4 border rounded-lg space-y-2">
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${colorClasses[color as keyof typeof colorClasses]}`} />
        <span className="text-sm text-muted-foreground">{title}</span>
      </div>
      <div className="space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl">{value.toFixed(3)}</span>
          {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
        </div>
        {theoretical !== undefined && (
          <div className="text-xs text-muted-foreground">
            Teórico: {theoretical.toFixed(3)}
            {difference !== null && Math.abs(difference) > 0.1 && (
              <Badge variant="outline" className="ml-2 text-xs">
                {difference > 0 ? '+' : ''}{difference.toFixed(1)}%
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function MetricsPanel({ metrics, theoretical, totalServers }: MetricsPanelProps) {
  const utilizationPercent = metrics.utilization * 100;

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h2 className="mb-4">Métricas en Tiempo Real</h2>
          
          {/* Estado actual */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">En cola</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl text-blue-600">{metrics.queueLength}</span>
                <Users className="w-4 h-4 text-blue-400" />
              </div>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">En sistema</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl text-green-600">{metrics.systemLength}</span>
                <Activity className="w-4 h-4 text-green-400" />
              </div>
            </div>
            <div className="p-3 bg-orange-50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">Servidores activos</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl text-orange-600">
                  {metrics.serversActive}/{totalServers === Infinity ? '∞' : totalServers}
                </span>
                <TrendingUp className="w-4 h-4 text-orange-400" />
              </div>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-1">Clientes atendidos</div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl text-purple-600">{metrics.totalServed}</span>
                <CheckCircle className="w-4 h-4 text-purple-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Utilización */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Utilización del Sistema</span>
            <span>{utilizationPercent.toFixed(1)}%</span>
          </div>
          <Progress value={Math.min(utilizationPercent, 100)} />
          {theoretical?.valid && theoretical.rho !== undefined && (
            <div className="text-xs text-muted-foreground">
              Utilización teórica: {(theoretical.rho * 100).toFixed(1)}%
            </div>
          )}
        </div>

        {/* Métricas promedio */}
        <div>
          <h3 className="text-sm mb-3">Promedios Empíricos</h3>
          <div className="grid gap-3">
            <MetricCard
              icon={Users}
              title="Clientes en Cola (Lq)"
              value={metrics.avgQueueLength}
              theoretical={theoretical?.valid ? theoretical.Lq : undefined}
              color="blue"
            />
            <MetricCard
              icon={Activity}
              title="Clientes en Sistema (Ls)"
              value={metrics.avgSystemLength}
              theoretical={theoretical?.valid ? theoretical.Ls : undefined}
              color="green"
            />
            <MetricCard
              icon={Clock}
              title="Tiempo en Cola (Wq)"
              value={metrics.avgWaitingTime}
              theoretical={theoretical?.valid ? theoretical.Wq : undefined}
              unit="ut"
              color="orange"
            />
            <MetricCard
              icon={Clock}
              title="Tiempo en Sistema (Ws)"
              value={metrics.avgSystemTime}
              theoretical={theoretical?.valid ? theoretical.Ws : undefined}
              unit="ut"
              color="purple"
            />
          </div>
        </div>

        {/* Mensaje de estabilidad */}
        {theoretical && !theoretical.valid && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{theoretical.message}</p>
          </div>
        )}
      </div>
    </Card>
  );
}

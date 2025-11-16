import { Card } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from './ui/button';
import { Download } from 'lucide-react';

interface MetricsHistory {
  time: number;
  queueLength: number;
  systemLength: number;
  serversActive: number;
  utilization: number;
}

interface ComparisonData {
  metric: string;
  empirical: number;
  theoretical: number;
}

interface ResultsChartProps {
  history: MetricsHistory[];
  comparison: ComparisonData[];
}

export function ResultsChart({ history, comparison }: ResultsChartProps) {
  const handleExportCSV = () => {
    // Exportar datos históricos
    const headers = ['Tiempo', 'Cola', 'Sistema', 'Servidores Activos', 'Utilización'];
    const rows = history.map(h => [
      h.time.toFixed(2),
      h.queueLength,
      h.systemLength,
      h.serversActive,
      h.utilization.toFixed(4)
    ]);
    
    const csv = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simulacion-colas-${new Date().getTime()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const data = {
      timestamp: new Date().toISOString(),
      history,
      comparison
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `simulacion-colas-${new Date().getTime()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Muestrear datos para mejor rendimiento en gráficos
  const sampledHistory = history.length > 100 
    ? history.filter((_, i) => i % Math.ceil(history.length / 100) === 0)
    : history;

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2>Resultados y Análisis</h2>
          <div className="flex gap-2">
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              CSV
            </Button>
            <Button onClick={handleExportJSON} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              JSON
            </Button>
          </div>
        </div>

        <Tabs defaultValue="evolution" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="evolution">Evolución Temporal</TabsTrigger>
            <TabsTrigger value="comparison">Empírico vs Teórico</TabsTrigger>
            <TabsTrigger value="utilization">Utilización</TabsTrigger>
          </TabsList>

          <TabsContent value="evolution" className="space-y-4">
            {sampledHistory.length === 0 ? (
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center text-muted-foreground space-y-2">
                  <p>No hay datos históricos disponibles</p>
                  <p className="text-sm">Inicia una simulación para ver la evolución temporal</p>
                </div>
              </div>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sampledHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="time" 
                      label={{ value: 'Tiempo', position: 'insideBottom', offset: -5 }}
                    />
                    <YAxis label={{ value: 'Clientes', angle: -90, position: 'insideLeft' }} />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="queueLength" 
                      stroke="#3b82f6" 
                      name="En Cola"
                      dot={false}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="systemLength" 
                      stroke="#22c55e" 
                      name="En Sistema"
                      dot={false}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="serversActive" 
                      stroke="#f97316" 
                      name="Servidores Activos"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              Evolución del número de clientes en cola, en sistema y servidores activos a lo largo del tiempo de simulación.
            </p>
          </TabsContent>

          <TabsContent value="comparison" className="space-y-4">
            {comparison.length === 0 ? (
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center text-muted-foreground space-y-2">
                  <p>No hay datos de comparación disponibles</p>
                  <p className="text-sm">Ejecuta una simulación completa para ver la comparación empírico vs teórico</p>
                </div>
              </div>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparison}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="metric" 
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      label={{ value: 'Valor', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      formatter={(value: number) => value.toFixed(4)}
                      contentStyle={{ fontSize: 12 }}
                    />
                    <Legend />
                    <Bar dataKey="empirical" fill="#3b82f6" name="Empírico" />
                    <Bar dataKey="theoretical" fill="#22c55e" name="Teórico" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Comparación entre los resultados empíricos de la simulación y los valores teóricos esperados.
                Las diferencias pequeñas son normales debido a la naturaleza estocástica de la simulación.
              </p>
              {comparison.length > 0 && (
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {comparison.map((item, idx) => (
                    <div key={idx} className="p-2 bg-gray-50 rounded">
                      <div className="text-muted-foreground">{item.metric}</div>
                      <div className="flex justify-between mt-1">
                        <span className="text-blue-600">E: {item.empirical.toFixed(3)}</span>
                        <span className="text-green-600">T: {item.theoretical.toFixed(3)}</span>
                      </div>
                      <div className="text-center text-gray-500 mt-0.5">
                        Δ: {Math.abs(item.empirical - item.theoretical).toFixed(3)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="utilization" className="space-y-4">
            {sampledHistory.length === 0 ? (
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center text-muted-foreground space-y-2">
                  <p>No hay datos de utilización disponibles</p>
                  <p className="text-sm">Inicia una simulación para ver la utilización del sistema</p>
                </div>
              </div>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sampledHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="time" 
                      label={{ value: 'Tiempo', position: 'insideBottom', offset: -5 }}
                    />
                    <YAxis 
                      domain={[0, 1]}
                      label={{ value: 'Utilización', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      formatter={(value: number) => `${(value * 100).toFixed(2)}%`}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="utilization" 
                      stroke="#8b5cf6" 
                      name="Utilización"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              Porcentaje de utilización del sistema a lo largo del tiempo. 
              Una utilización cercana a 1 (100%) indica que los servidores están ocupados la mayor parte del tiempo.
            </p>
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
}

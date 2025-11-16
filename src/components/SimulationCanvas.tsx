import { useEffect, useRef, useState } from 'react';
import { Card } from './ui/card';
import { Users, UserCircle, Clock, Play, Pause, CheckCircle, Phone } from 'lucide-react';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';

interface Server {
  id: number;
  busy: boolean;
  customerId: number | null;
}

interface QueueCustomer {
  id: number;
  arrivalTime: number;
}

interface SimulationCanvasProps {
  servers: Server[];
  queue: QueueCustomer[];
  currentTime: number;
  modelType: string;
  isRunning: boolean;
  isPaused: boolean;
  totalTime: number;
}

export function SimulationCanvas({ servers, queue, currentTime, modelType, isRunning, isPaused, totalTime }: SimulationCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (canvasRef.current) {
      const updateDimensions = () => {
        setDimensions({
          width: canvasRef.current?.clientWidth || 0,
          height: canvasRef.current?.clientHeight || 0
        });
      };
      updateDimensions();
      window.addEventListener('resize', updateDimensions);
      return () => window.removeEventListener('resize', updateDimensions);
    }
  }, []);

  const displayedServers = modelType === 'M/M/∞' 
    ? servers.filter(s => s.busy).slice(0, 8)
    : servers.slice(0, 10);

  const maxQueueDisplay = 20;
  const displayedQueue = queue.slice(0, maxQueueDisplay);
  const hiddenQueueCount = Math.max(0, queue.length - maxQueueDisplay);
  
  const progress = totalTime > 0 ? (currentTime / totalTime) * 100 : 0;
  const isComplete = currentTime >= totalTime && totalTime > 0;

  return (
    <Card className="p-6 h-full">
      <div className="space-y-4 h-full flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2>Visualización del Sistema</h2>
            {isRunning && (
              <Badge variant={isPaused ? "secondary" : "default"} className="flex items-center gap-1">
                {isPaused ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPaused ? 'Pausado' : 'En ejecución'}
              </Badge>
            )}
            {isComplete && !isRunning && (
              <Badge variant="outline" className="flex items-center gap-1 text-green-600 border-green-600">
                <CheckCircle className="w-3 h-3" />
                Completado
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Tiempo: {currentTime.toFixed(2)} / {totalTime > 0 ? totalTime : '∞'}</span>
          </div>
        </div>
        
        {isRunning && totalTime > 0 && (
          <div className="space-y-1">
            <Progress value={Math.min(progress, 100)} />
            <div className="text-xs text-muted-foreground text-right">
              {progress.toFixed(1)}% completado
            </div>
          </div>
        )}

        <div className="flex-1 overflow-hidden" ref={canvasRef}>
          {!isRunning && servers.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-4 p-8">
                <Phone className="w-16 h-16 mx-auto text-gray-400" />
                <div className="space-y-2">
                  <h3>Sistema Listo para Simular</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    Configura los parámetros del sistema en el panel de control y presiona 
                    "Iniciar Simulación" para comenzar.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col justify-center gap-8">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <UserCircle className="w-4 h-4" />
                  <span>
                    Servidores ({modelType === 'M/M/∞' ? `${servers.filter(s => s.busy).length} activos` : `${servers.filter(s => s.busy).length}/${servers.length}`})
                  </span>
                </div>
              
                <div className="flex flex-wrap gap-3">
                  {displayedServers.map((server) => (
                    <div
                      key={server.id}
                      className={`relative w-16 h-16 rounded-lg border-2 flex items-center justify-center transition-all duration-300 ${
                        server.busy
                          ? 'bg-green-500 border-green-600 animate-pulse'
                          : 'bg-gray-100 border-gray-300'
                      }`}
                      title={server.busy ? `Atendiendo cliente #${server.customerId}` : 'Libre'}
                    >
                      <UserCircle className={`w-8 h-8 ${server.busy ? 'text-white' : 'text-gray-400'}`} />
                      {server.busy && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-xs text-white">
                          {server.customerId}
                        </div>
                      )}
                      <div className="absolute -bottom-5 text-xs text-muted-foreground">
                        S{server.id + 1}
                      </div>
                    </div>
                  ))}
                  {modelType === 'M/M/∞' && servers.filter(s => s.busy).length > 8 && (
                    <div className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                      <span className="text-xs text-muted-foreground">
                        +{servers.filter(s => s.busy).length - 8}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {queue.length > 0 && (
                <div className="flex justify-center">
                  <div className="w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-8 border-t-gray-400" />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span>Cola de espera ({queue.length} clientes)</span>
                </div>

                {queue.length === 0 ? (
                  <div className="p-8 border-2 border-dashed border-gray-300 rounded-lg text-center text-muted-foreground">
                    No hay clientes en espera
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {displayedQueue.map((customer, index) => (
                        <div
                          key={customer.id}
                          className="relative w-12 h-12 rounded-full bg-blue-500 border-2 border-blue-600 flex items-center justify-center text-white text-xs transition-all duration-300"
                          style={{
                            animation: 'slideIn 0.3s ease-out',
                            animationDelay: `${index * 0.05}s`
                          }}
                          title={`Cliente #${customer.id} - Esperando desde t=${customer.arrivalTime.toFixed(2)}`}
                        >
                          {customer.id}
                          {index === 0 && (
                            <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full border border-white" title="Siguiente en ser atendido" />
                          )}
                        </div>
                      ))}
                      {hiddenQueueCount > 0 && (
                        <div className="w-12 h-12 rounded-full border-2 border-dashed border-blue-400 flex items-center justify-center text-xs text-blue-600">
                          +{hiddenQueueCount}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-xs text-muted-foreground">
                      Próximo: Cliente #{queue[0].id}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t">
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded border border-green-600" />
              <span className="text-muted-foreground">Servidor ocupado</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-100 rounded border border-gray-300" />
              <span className="text-muted-foreground">Servidor libre</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded-full border border-blue-600" />
              <span className="text-muted-foreground">Cliente en cola</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </Card>
  );
}

import { useState } from 'react';
import { Card } from './ui/card';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Play, Pause, RotateCcw, Info } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import { MODEL_DESCRIPTIONS } from '../lib/queueSimulation';

interface ControlPanelProps {
  onStart: (params: SimulationParams) => void;
  onPause: () => void;
  onReset: () => void;
  isRunning: boolean;
  isPaused: boolean;
}

export interface SimulationParams {
  modelType: string;
  lambda: number;
  mu: number;
  servers: number;
  simulationTime: number;
}

export function ControlPanel({ onStart, onPause, onReset, isRunning, isPaused }: ControlPanelProps) {
  const [modelType, setModelType] = useState('M/M/1');
  const [lambda, setLambda] = useState(0.8);
  const [mu, setMu] = useState(1.0);
  const [servers, setServers] = useState(1);
  const [simulationTime, setSimulationTime] = useState(100);

  const handleStart = () => {
    onStart({ modelType, lambda, mu, servers, simulationTime });
  };

  const getServerCount = () => {
    if (modelType === 'M/M/1' || modelType === 'M/G/1') return 1;
    if (modelType === 'M/M/∞') return Infinity;
    return servers;
  };

  const actualServers = getServerCount();
  const rho = modelType === 'M/M/∞' ? 0 : 
              modelType === 'M/M/c' ? lambda / (actualServers as number * mu) :
              lambda / mu;
  const isStable = modelType === 'M/M/∞' || rho < 1;

  const modelInfo = MODEL_DESCRIPTIONS[modelType as keyof typeof MODEL_DESCRIPTIONS];

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h2 className="mb-4">Configuración de la Simulación</h2>
          
          <div className="space-y-4">
            {/* Tipo de modelo */}
            <div className="space-y-2">
              <Label htmlFor="model">Modelo de Cola</Label>
              <Select value={modelType} onValueChange={setModelType} disabled={isRunning}>
                <SelectTrigger id="model">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="M/M/1">M/M/1 (Un servidor)</SelectItem>
                  <SelectItem value="M/M/c">M/M/c (Múltiples servidores)</SelectItem>
                  <SelectItem value="M/M/∞">M/M/∞ (Infinitos servidores)</SelectItem>
                  <SelectItem value="M/G/1">M/G/1 (Servicio general)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Lambda */}
            <div className="space-y-2">
              <Label htmlFor="lambda">Tasa de Llegada (λ)</Label>
              <Input
                id="lambda"
                type="number"
                step="0.1"
                min="0.1"
                value={lambda}
                onChange={(e) => setLambda(parseFloat(e.target.value))}
                disabled={isRunning}
              />
              <p className="text-sm text-muted-foreground">Clientes por unidad de tiempo</p>
            </div>

            {/* Mu */}
            <div className="space-y-2">
              <Label htmlFor="mu">Tasa de Servicio (μ)</Label>
              <Input
                id="mu"
                type="number"
                step="0.1"
                min="0.1"
                value={mu}
                onChange={(e) => setMu(parseFloat(e.target.value))}
                disabled={isRunning}
              />
              <p className="text-sm text-muted-foreground">Clientes servidos por unidad de tiempo</p>
            </div>

            {/* Servidores (solo para M/M/c) */}
            {modelType === 'M/M/c' && (
              <div className="space-y-2">
                <Label htmlFor="servers">Número de Servidores (c)</Label>
                <Input
                  id="servers"
                  type="number"
                  min="1"
                  max="10"
                  value={servers}
                  onChange={(e) => setServers(parseInt(e.target.value))}
                  disabled={isRunning}
                />
              </div>
            )}

            {/* Tiempo de simulación */}
            <div className="space-y-2">
              <Label htmlFor="time">Tiempo de Simulación</Label>
              <Input
                id="time"
                type="number"
                min="10"
                max="1000"
                value={simulationTime}
                onChange={(e) => setSimulationTime(parseInt(e.target.value))}
                disabled={isRunning}
              />
              <p className="text-sm text-muted-foreground">Unidades de tiempo virtual</p>
            </div>

            {/* Indicador de estabilidad */}
            {!isStable && (
              <Alert variant="destructive">
                <AlertDescription>
                  ⚠️ Sistema inestable: ρ = {rho.toFixed(3)} ≥ 1. La cola crecerá indefinidamente.
                </AlertDescription>
              </Alert>
            )}

            {isStable && rho > 0 && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm">
                  Utilización del sistema: <strong>ρ = {rho.toFixed(3)}</strong>
                  {rho > 0.8 && rho < 1 && ' (Alta utilización)'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Botones de control */}
        <div className="flex gap-2">
          {!isRunning ? (
            <Button onClick={handleStart} className="flex-1">
              <Play className="w-4 h-4 mr-2" />
              Iniciar Simulación
            </Button>
          ) : (
            <Button onClick={onPause} variant="secondary" className="flex-1">
              <Pause className="w-4 h-4 mr-2" />
              {isPaused ? 'Reanudar' : 'Pausar'}
            </Button>
          )}
          <Button onClick={onReset} variant="outline">
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>

        {/* Información del modelo */}
        {modelInfo && (
          <div className="border-t pt-4 space-y-2">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 mt-0.5 text-blue-500 flex-shrink-0" />
              <div className="space-y-2">
                <div>
                  <p className="text-sm">{modelInfo.description}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Fórmulas principales:</p>
                  <ul className="text-xs text-muted-foreground space-y-1 mt-1">
                    {modelInfo.formulas.map((formula, idx) => (
                      <li key={idx}>• {formula}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-xs text-muted-foreground">
                  <strong>Estabilidad:</strong> {modelInfo.stability}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

import { Card } from './ui/card';
import { Slider } from './ui/slider';
import { Label } from './ui/label';
import { Gauge } from 'lucide-react';

interface SpeedControlProps {
  speed: number;
  onSpeedChange: (speed: number) => void;
  disabled?: boolean;
}

export function SpeedControl({ speed, onSpeedChange, disabled = false }: SpeedControlProps) {
  const speedLabels = {
    slow: 'Muy Lento',
    mediumSlow: 'Lento',
    normal: 'Normal',
    fast: 'Rápido',
    max: 'Muy Rápido'
  };

  const getSpeedLabel = () => {
    if (speed <= 0.5) return speedLabels.slow;
    if (speed <= 1) return speedLabels.mediumSlow;
    if (speed <= 2) return speedLabels.normal;
    if (speed <= 3.5) return speedLabels.fast;
    return speedLabels.max;
  };
  
  const getSpeedColor = () => {
    if (speed <= 1) return 'bg-blue-100 text-blue-700';
    if (speed <= 2) return 'bg-green-100 text-green-700';
    if (speed <= 3.5) return 'bg-orange-100 text-orange-700';
    return 'bg-red-100 text-red-700';
  };

  return (
    <Card className="p-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-blue-500" />
            <Label>Velocidad de Simulación</Label>
          </div>
          <div className="text-sm">
            <span className={`px-2 py-1 rounded transition-colors ${getSpeedColor()}`}>
              {getSpeedLabel()}
            </span>
          </div>
        </div>
        
        <div className="space-y-2">
          <Slider
            value={[speed]}
            onValueChange={(values) => onSpeedChange(values[0])}
            min={0.2}
            max={5}
            step={0.1}
            disabled={disabled}
            className="w-full"
          />  
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Lento</span>
            <span>Rápido</span>
          </div>
        </div>
        
        <p className="text-xs text-muted-foreground">
          Ajusta la velocidad de la simulación en tiempo real. 
          Velocidades más bajas permiten observar mejor el comportamiento del sistema.
        </p>
      </div>
    </Card>
  );
}

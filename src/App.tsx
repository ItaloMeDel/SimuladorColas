import { useState, useEffect, useRef } from 'react';
import { ControlPanel, SimulationParams } from './components/ControlPanel';
import { SimulationCanvas } from './components/SimulationCanvas';
import { MetricsPanel } from './components/MetricsPanel';
import { ResultsChart } from './components/ResultsChart';
import { SpeedControl } from './components/SpeedControl';
import { QueueSimulator, TheoreticalMetrics } from './lib/queueSimulation';
import { Phone } from 'lucide-react';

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

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [simulator, setSimulator] = useState<QueueSimulator | null>(null);
  const [speed, setSpeed] = useState(25); // Velocidad de simulación (1-100)
  const [visualizationState, setVisualizationState] = useState({
    queue: [],
    servers: [],
    currentTime: 0,
    totalCustomers: 0
  });
  const [currentMetrics, setCurrentMetrics] = useState({
    avgQueueLength: 0,
    avgSystemLength: 0,
    avgWaitingTime: 0,
    avgSystemTime: 0,
    utilization: 0,
    queueLength: 0,
    systemLength: 0,
    serversActive: 0,
    totalServed: 0
  });
  const [theoreticalMetrics, setTheoreticalMetrics] = useState<any>(null);
  const [metricsHistory, setMetricsHistory] = useState<MetricsHistory[]>([]);
  const [comparisonData, setComparisonData] = useState<ComparisonData[]>([]);
  const [modelType, setModelType] = useState('M/M/1');
  const [totalServers, setTotalServers] = useState(1);

  const animationFrameRef = useRef<number>();
  const simulationParamsRef = useRef<SimulationParams | null>(null);
  const startRealTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);

  const handleStart = (params: SimulationParams) => {
    // Crear nuevo simulador
    const serverCount = params.modelType === 'M/M/1' || params.modelType === 'M/G/1' ? 1 :
                       params.modelType === 'M/M/∞' ? 100 : // Usamos 100 como "infinito" práctico
                       params.servers;

    const sim = new QueueSimulator(params.lambda, params.mu, serverCount, params.modelType);
    
    // Calcular métricas teóricas
    let theoretical;
    if (params.modelType === 'M/M/1') {
      theoretical = TheoreticalMetrics.calculateMM1(params.lambda, params.mu);
    } else if (params.modelType === 'M/M/c') {
      theoretical = TheoreticalMetrics.calculateMMc(params.lambda, params.mu, params.servers);
    } else if (params.modelType === 'M/M/∞') {
      theoretical = TheoreticalMetrics.calculateMMInf(params.lambda, params.mu);
    } else if (params.modelType === 'M/G/1') {
      theoretical = TheoreticalMetrics.calculateMG1(params.lambda, params.mu);
    }
    
    setTheoreticalMetrics(theoretical);
    setModelType(params.modelType);
    setTotalServers(params.modelType === 'M/M/∞' ? Infinity : serverCount);

    // Registrar callbacks
    sim.on('statsUpdate', (metrics: any) => {
      setCurrentMetrics(metrics);
    });

    // Inicializar simulador
    sim.initialize();
    setSimulator(sim);
    setIsRunning(true);
    setIsPaused(false);
    setMetricsHistory([]);
    setComparisonData([]); // Limpiar comparación anterior
    simulationParamsRef.current = params;
    startRealTimeRef.current = Date.now();
    pausedTimeRef.current = 0;

    // Iniciar animación
    runSimulation(sim, params.simulationTime);
  };

  const runSimulation = (sim: QueueSimulator, endTime: number) => {
    const historyInterval = endTime / 100; // Guardar 100 puntos de historia
    let lastHistoryTime = 0;

    const animate = () => {
      if (isPaused) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      const elapsed = (Date.now() - startRealTimeRef.current - pausedTimeRef.current) / 1000;
      const targetTime = elapsed * speed;

      // Procesar eventos hasta el tiempo objetivo
      while (sim.currentTime < targetTime && sim.currentTime < endTime && sim.eventList.length > 0) {
        sim.processNextEvent();

        // Guardar punto en historia
        if (sim.currentTime - lastHistoryTime >= historyInterval) {
          const state = sim.getVisualizationState();
          const metrics = sim.getCurrentMetrics();
          setMetricsHistory(prev => [...prev, {
            time: sim.currentTime,
            queueLength: state.queue.length,
            systemLength: metrics.systemLength,
            serversActive: metrics.serversActive,
            utilization: metrics.utilization
          }]);
          lastHistoryTime = sim.currentTime;
        }
      }

      // Actualizar visualización
      setVisualizationState(sim.getVisualizationState());

      // Continuar o finalizar
      if (sim.currentTime >= endTime || sim.eventList.length === 0) {
        finishSimulation(sim);
      } else {
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  const finishSimulation = (sim: QueueSimulator) => {
    const finalMetrics = sim.getCurrentMetrics();
    setCurrentMetrics(finalMetrics);

    // Preparar datos de comparación
    if (theoreticalMetrics && theoreticalMetrics.valid) {
      const comparison: ComparisonData[] = [
        {
          metric: 'Lq (Cola)',
          empirical: finalMetrics.avgQueueLength,
          theoretical: theoreticalMetrics.Lq || 0
        },
        {
          metric: 'Ls (Sistema)',
          empirical: finalMetrics.avgSystemLength,
          theoretical: theoreticalMetrics.Ls || 0
        },
        {
          metric: 'Wq (Espera)',
          empirical: finalMetrics.avgWaitingTime,
          theoretical: theoreticalMetrics.Wq || 0
        },
        {
          metric: 'Ws (Total)',
          empirical: finalMetrics.avgSystemTime,
          theoretical: theoreticalMetrics.Ws || 0
        }
      ];
      console.log('Datos de comparación generados:', comparison);
      setComparisonData(comparison);
    } else {
      console.log('No se generó comparación. Métricas teóricas:', theoreticalMetrics);
    }

    setIsRunning(false);
  };

  const handlePause = () => {
    if (!isPaused) {
      // Guardamos el tiempo que llevamos pausados
      pausedTimeRef.current = Date.now() - startRealTimeRef.current;
    } else {
      // Al reanudar, ajustamos el tiempo de inicio
      startRealTimeRef.current = Date.now() - pausedTimeRef.current;
    }
    setIsPaused(!isPaused);
  };

  const handleSpeedChange = (newSpeed: number) => {
    // Ajustar el tiempo de referencia para mantener la continuidad
    if (isRunning && !isPaused && simulator) {
      const elapsed = (Date.now() - startRealTimeRef.current - pausedTimeRef.current) / 1000;
      const currentSimTime = simulator.currentTime;
      startRealTimeRef.current = Date.now() - (currentSimTime / newSpeed) * 1000 - pausedTimeRef.current;
    }
    setSpeed(newSpeed);
  };

  const handleReset = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setSimulator(null);
    setIsRunning(false);
    setIsPaused(false);
    setVisualizationState({
      queue: [],
      servers: [],
      currentTime: 0,
      totalCustomers: 0
    });
    setCurrentMetrics({
      avgQueueLength: 0,
      avgSystemLength: 0,
      avgWaitingTime: 0,
      avgSystemTime: 0,
      utilization: 0,
      queueLength: 0,
      systemLength: 0,
      serversActive: 0,
      totalServed: 0
    });
    setMetricsHistory([]);
    setComparisonData([]);
    setTheoreticalMetrics(null);
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <Phone className="w-8 h-8 text-blue-600" />
            <h1>Simulador de Call Center - Teoría de Colas</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Simulación de sistemas de atención al cliente mediante eventos discretos.
            Visualiza el comportamiento de diferentes modelos de cola y compara resultados empíricos con valores teóricos.
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Panel de Control */}
          <div className="lg:col-span-1 space-y-4">
            <ControlPanel
              onStart={handleStart}
              onPause={handlePause}
              onReset={handleReset}
              isRunning={isRunning}
              isPaused={isPaused}
            />
            
            {/* Control de Velocidad */}
            {isRunning && (
              <SpeedControl
                speed={speed}
                onSpeedChange={handleSpeedChange}
                disabled={false}
              />
            )}
          </div>

          {/* Visualización */}
          <div className="lg:col-span-2">
            <div className="h-[500px]">
              <SimulationCanvas
                servers={visualizationState.servers}
                queue={visualizationState.queue}
                currentTime={visualizationState.currentTime}
                modelType={modelType}
                isRunning={isRunning}
                isPaused={isPaused}
                totalTime={simulationParamsRef.current?.simulationTime || 0}
              />
            </div>
          </div>
        </div>

        {/* Métricas y Resultados */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Panel de Métricas */}
          <div className="lg:col-span-1">
            <MetricsPanel
              metrics={currentMetrics}
              theoretical={theoreticalMetrics}
              totalServers={totalServers}
            />
          </div>

          {/* Gráficos de Resultados */}
          <div className="lg:col-span-2">
            <ResultsChart
              history={metricsHistory}
              comparison={comparisonData}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground pt-6 border-t">
          <p>
            Simulador educativo de teoría de colas. Los modelos implementados: M/M/1, M/M/c, M/M/∞ y M/G/1.
          </p>
          <p className="mt-1">
            Utiliza distribuciones exponenciales para llegadas y servicios (excepto M/G/1 que usa distribución uniforme).
          </p>
        </div>
      </div>
    </div>
  );
}

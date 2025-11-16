/**
 * Sistema de Simulación de Teoría de Colas
 * Implementa modelos: M/M/1, M/M/c, M/M/∞, M/G/1
 */

// Generador de números aleatorios exponenciales
export function exponentialRandom(rate) {
  return -Math.log(1 - Math.random()) / rate;
}

// Generador de números aleatorios uniformes (para M/G/1)
export function uniformRandom(min, max) {
  return min + Math.random() * (max - min);
}

// Clase para representar un evento en la simulación
export class Event {
  constructor(time, type, customerId) {
    this.time = time;
    this.type = type; // 'arrival' o 'departure'
    this.customerId = customerId;
  }
}

// Clase para representar un cliente
export class Customer {
  constructor(id, arrivalTime) {
    this.id = id;
    this.arrivalTime = arrivalTime;
    this.serviceStartTime = null;
    this.departureTime = null;
    this.serverId = null;
  }

  getWaitingTime() {
    return this.serviceStartTime - this.arrivalTime;
  }

  getServiceTime() {
    return this.departureTime - this.serviceStartTime;
  }

  getSystemTime() {
    return this.departureTime - this.arrivalTime;
  }
}

// Calculadora de métricas teóricas
export class TheoreticalMetrics {
  static calculateMM1(lambda, mu) {
    const rho = lambda / mu;
    
    if (rho >= 1) {
      return {
        valid: false,
        message: "Sistema inestable: λ ≥ μ (ρ ≥ 1)"
      };
    }

    return {
      valid: true,
      rho: rho,
      Lq: (rho * rho) / (1 - rho),
      Ls: rho / (1 - rho),
      Wq: rho / (mu * (1 - rho)),
      Ws: 1 / (mu * (1 - rho)),
      P0: 1 - rho
    };
  }

  static calculateMMc(lambda, mu, c) {
    const rho = lambda / (c * mu);
    const a = lambda / mu;

    if (rho >= 1) {
      return {
        valid: false,
        message: "Sistema inestable: λ ≥ c·μ (ρ ≥ 1)"
      };
    }

    // Calcular P0 (probabilidad de que el sistema esté vacío)
    let sum = 0;
    for (let n = 0; n < c; n++) {
      sum += Math.pow(a, n) / this.factorial(n);
    }
    const P0 = 1 / (sum + (Math.pow(a, c) / this.factorial(c)) * (1 / (1 - rho)));

    // Calcular Lq (número promedio en cola)
    const Lq = (P0 * Math.pow(a, c) * rho) / (this.factorial(c) * Math.pow(1 - rho, 2));

    // Otras métricas
    const Ls = Lq + a;
    const Wq = Lq / lambda;
    const Ws = Wq + 1 / mu;

    return {
      valid: true,
      rho: rho,
      Lq: Lq,
      Ls: Ls,
      Wq: Wq,
      Ws: Ws,
      P0: P0,
      c: c
    };
  }

  static calculateMMInf(lambda, mu) {
    const a = lambda / mu;

    return {
      valid: true,
      rho: 0, // Siempre hay servidor disponible
      Lq: 0, // No hay cola
      Ls: a,
      Wq: 0,
      Ws: 1 / mu,
      P0: Math.exp(-a)
    };
  }

  static calculateMG1(lambda, mu, variance = null) {
    const rho = lambda / mu;

    if (rho >= 1) {
      return {
        valid: false,
        message: "Sistema inestable: λ ≥ μ (ρ ≥ 1)"
      };
    }

    // Si no se proporciona varianza, asumimos servicio uniforme
    // Para distribución uniforme entre [a, b], varianza = (b-a)²/12
    // Asumimos servicio entre [0, 2/μ] para mantener media 1/μ
    const serviceVariance = variance !== null ? variance : (4 / (mu * mu)) / 12;

    // Fórmula de Pollaczek-Khinchin
    const Lq = (lambda * lambda * serviceVariance + rho * rho) / (2 * (1 - rho));
    const Ls = Lq + rho;
    const Wq = Lq / lambda;
    const Ws = Wq + 1 / mu;

    return {
      valid: true,
      rho: rho,
      Lq: Lq,
      Ls: Ls,
      Wq: Wq,
      Ws: Ws,
      P0: 1 - rho,
      variance: serviceVariance
    };
  }

  static factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
      result *= i;
    }
    return result;
  }
}

// Simulador de eventos discretos
export class QueueSimulator {
  constructor(lambda, mu, servers, modelType = 'M/M/1') {
    this.lambda = lambda; // Tasa de llegada
    this.mu = mu; // Tasa de servicio
    this.servers = servers; // Número de servidores
    this.modelType = modelType;

    // Estado de la simulación
    this.currentTime = 0;
    this.eventList = [];
    this.queue = [];
    this.serverStatus = new Array(servers).fill(null); // null = libre, Customer = ocupado
    this.customers = [];
    this.nextCustomerId = 1;

    // Estadísticas
    this.stats = {
      totalCustomers: 0,
      totalWaitingTime: 0,
      totalSystemTime: 0,
      totalServiceTime: 0,
      queueLengthSum: 0,
      systemLengthSum: 0,
      serverBusyTime: new Array(servers).fill(0),
      lastEventTime: 0,
      measurements: 0
    };

    // Para animación y visualización
    this.callbacks = {
      onArrival: null,
      onServiceStart: null,
      onDeparture: null,
      onStatsUpdate: null
    };
  }

  // Inicializar simulación
  initialize() {
    this.currentTime = 0;
    this.eventList = [];
    this.queue = [];
    this.serverStatus = new Array(this.servers).fill(null);
    this.customers = [];
    this.nextCustomerId = 1;
    
    this.stats = {
      totalCustomers: 0,
      totalWaitingTime: 0,
      totalSystemTime: 0,
      totalServiceTime: 0,
      queueLengthSum: 0,
      systemLengthSum: 0,
      serverBusyTime: new Array(this.servers).fill(0),
      lastEventTime: 0,
      measurements: 0
    };

    // Programar primera llegada
    this.scheduleArrival();
  }

  // Programar una llegada
  scheduleArrival() {
    const interArrivalTime = exponentialRandom(this.lambda);
    const arrivalTime = this.currentTime + interArrivalTime;
    const event = new Event(arrivalTime, 'arrival', this.nextCustomerId++);
    this.addEvent(event);
  }

  // Programar una salida
  scheduleDeparture(customer, serverId) {
    let serviceTime;
    
    if (this.modelType === 'M/G/1') {
      // Distribución uniforme para M/G/1
      serviceTime = uniformRandom(0, 2 / this.mu);
    } else {
      // Distribución exponencial para M/M/x
      serviceTime = exponentialRandom(this.mu);
    }

    const departureTime = this.currentTime + serviceTime;
    const event = new Event(departureTime, 'departure', customer.id);
    event.serverId = serverId;
    this.addEvent(event);
  }

  // Agregar evento a la lista ordenada
  addEvent(event) {
    this.eventList.push(event);
    this.eventList.sort((a, b) => a.time - b.time);
  }

  // Encontrar un servidor libre
  findFreeServer() {
    if (this.modelType === 'M/M/∞') {
      // En M/M/∞, siempre hay servidor disponible
      // Expandir dinámicamente si es necesario
      for (let i = 0; i < this.serverStatus.length; i++) {
        if (this.serverStatus[i] === null) return i;
      }
      // Agregar nuevo servidor
      this.serverStatus.push(null);
      this.stats.serverBusyTime.push(0);
      return this.serverStatus.length - 1;
    }

    for (let i = 0; i < this.serverStatus.length; i++) {
      if (this.serverStatus[i] === null) return i;
    }
    return -1;
  }

  // Procesar evento de llegada
  processArrival(event) {
    const customer = new Customer(event.customerId, this.currentTime);
    this.customers.push(customer);
    this.stats.totalCustomers++;

    // Callback de llegada
    if (this.callbacks.onArrival) {
      this.callbacks.onArrival(customer);
    }

    // Buscar servidor libre
    const serverId = this.findFreeServer();

    if (serverId !== -1) {
      // Servidor disponible, iniciar servicio inmediatamente
      customer.serviceStartTime = this.currentTime;
      customer.serverId = serverId;
      this.serverStatus[serverId] = customer;
      this.scheduleDeparture(customer, serverId);

      if (this.callbacks.onServiceStart) {
        this.callbacks.onServiceStart(customer, serverId);
      }
    } else {
      // Todos los servidores ocupados, agregar a la cola
      this.queue.push(customer);
    }

    // Programar siguiente llegada
    this.scheduleArrival();
  }

  // Procesar evento de salida
  processDeparture(event) {
    const customer = this.customers.find(c => c.id === event.customerId);
    if (!customer) return;

    customer.departureTime = this.currentTime;
    const serverId = event.serverId;

    // Actualizar estadísticas
    this.stats.totalWaitingTime += customer.getWaitingTime();
    this.stats.totalSystemTime += customer.getSystemTime();
    this.stats.totalServiceTime += customer.getServiceTime();

    // Callback de salida
    if (this.callbacks.onDeparture) {
      this.callbacks.onDeparture(customer, serverId);
    }

    // Liberar servidor
    this.serverStatus[serverId] = null;

    // Si hay clientes en cola, atender al siguiente
    if (this.queue.length > 0) {
      const nextCustomer = this.queue.shift();
      nextCustomer.serviceStartTime = this.currentTime;
      nextCustomer.serverId = serverId;
      this.serverStatus[serverId] = nextCustomer;
      this.scheduleDeparture(nextCustomer, serverId);

      if (this.callbacks.onServiceStart) {
        this.callbacks.onServiceStart(nextCustomer, serverId);
      }
    }
  }

  // Actualizar estadísticas acumuladas
  updateStats() {
    const timeDelta = this.currentTime - this.stats.lastEventTime;
    
    // Acumular longitud de cola y sistema
    this.stats.queueLengthSum += this.queue.length * timeDelta;
    
    const systemLength = this.queue.length + this.serverStatus.filter(s => s !== null).length;
    this.stats.systemLengthSum += systemLength * timeDelta;

    // Acumular tiempo ocupado de servidores
    for (let i = 0; i < this.serverStatus.length; i++) {
      if (this.serverStatus[i] !== null) {
        this.stats.serverBusyTime[i] += timeDelta;
      }
    }

    this.stats.lastEventTime = this.currentTime;
    this.stats.measurements++;
  }

  // Procesar siguiente evento
  processNextEvent() {
    if (this.eventList.length === 0) return false;

    const event = this.eventList.shift();
    
    // Actualizar estadísticas antes de procesar el evento
    this.updateStats();
    
    this.currentTime = event.time;

    if (event.type === 'arrival') {
      this.processArrival(event);
    } else if (event.type === 'departure') {
      this.processDeparture(event);
    }

    // Callback de actualización de estadísticas
    if (this.callbacks.onStatsUpdate) {
      this.callbacks.onStatsUpdate(this.getCurrentMetrics());
    }

    return true;
  }

  // Obtener métricas actuales
  getCurrentMetrics() {
    const completedCustomers = this.customers.filter(c => c.departureTime !== null);
    const count = completedCustomers.length;

    if (count === 0) {
      return {
        avgQueueLength: 0,
        avgSystemLength: 0,
        avgWaitingTime: 0,
        avgSystemTime: 0,
        utilization: 0,
        queueLength: this.queue.length,
        systemLength: this.queue.length + this.serverStatus.filter(s => s !== null).length,
        serversActive: this.serverStatus.filter(s => s !== null).length,
        totalServed: 0
      };
    }

    const avgQueueLength = this.currentTime > 0 ? this.stats.queueLengthSum / this.currentTime : 0;
    const avgSystemLength = this.currentTime > 0 ? this.stats.systemLengthSum / this.currentTime : 0;
    const avgWaitingTime = this.stats.totalWaitingTime / count;
    const avgSystemTime = this.stats.totalSystemTime / count;
    
    const totalBusyTime = this.stats.serverBusyTime.reduce((a, b) => a + b, 0);
    const utilization = this.currentTime > 0 ? totalBusyTime / (this.currentTime * this.servers) : 0;

    return {
      avgQueueLength,
      avgSystemLength,
      avgWaitingTime,
      avgSystemTime,
      utilization,
      queueLength: this.queue.length,
      systemLength: this.queue.length + this.serverStatus.filter(s => s !== null).length,
      serversActive: this.serverStatus.filter(s => s !== null).length,
      totalServed: count
    };
  }

  // Ejecutar simulación por un tiempo determinado
  runUntil(endTime, stepCallback = null) {
    while (this.eventList.length > 0 && this.currentTime < endTime) {
      this.processNextEvent();
      if (stepCallback) {
        stepCallback(this.currentTime, endTime);
      }
    }
    return this.getCurrentMetrics();
  }

  // Registrar callbacks
  on(eventName, callback) {
    if (eventName === 'arrival') this.callbacks.onArrival = callback;
    if (eventName === 'serviceStart') this.callbacks.onServiceStart = callback;
    if (eventName === 'departure') this.callbacks.onDeparture = callback;
    if (eventName === 'statsUpdate') this.callbacks.onStatsUpdate = callback;
  }

  // Obtener estado actual para visualización
  getVisualizationState() {
    return {
      queue: this.queue.map(c => ({ id: c.id, arrivalTime: c.arrivalTime })),
      servers: this.serverStatus.map((customer, index) => ({
        id: index,
        busy: customer !== null,
        customerId: customer ? customer.id : null
      })),
      currentTime: this.currentTime,
      totalCustomers: this.stats.totalCustomers
    };
  }
}

// Descripción de modelos
export const MODEL_DESCRIPTIONS = {
  'M/M/1': {
    title: 'Modelo M/M/1',
    description: 'Un solo servidor con llegadas y servicios exponenciales. El modelo más básico de teoría de colas.',
    formulas: [
      'ρ = λ/μ (utilización)',
      'Lq = ρ²/(1-ρ) (clientes en cola)',
      'Ls = ρ/(1-ρ) (clientes en sistema)',
      'Wq = ρ/(μ(1-ρ)) (tiempo en cola)',
      'Ws = 1/(μ(1-ρ)) (tiempo en sistema)'
    ],
    stability: 'Requiere ρ < 1 (λ < μ)'
  },
  'M/M/c': {
    title: 'Modelo M/M/c',
    description: 'Múltiples servidores (c) con llegadas y servicios exponenciales. Representa un call center con varios agentes.',
    formulas: [
      'ρ = λ/(c·μ) (utilización)',
      'Lq = (P₀·(λ/μ)ᶜ·ρ)/(c!·(1-ρ)²)',
      'Ls = Lq + λ/μ',
      'Wq = Lq/λ',
      'Ws = Wq + 1/μ'
    ],
    stability: 'Requiere ρ < 1 (λ < c·μ)'
  },
  'M/M/∞': {
    title: 'Modelo M/M/∞',
    description: 'Infinitos servidores. Nunca hay cola, cada cliente es atendido inmediatamente.',
    formulas: [
      'Lq = 0 (sin cola)',
      'Ls = λ/μ',
      'Wq = 0',
      'Ws = 1/μ'
    ],
    stability: 'Siempre estable'
  },
  'M/G/1': {
    title: 'Modelo M/G/1',
    description: 'Un servidor con llegadas exponenciales y servicio con distribución general (uniforme en esta implementación).',
    formulas: [
      'ρ = λ/μ',
      'Lq = (λ²σ² + ρ²)/(2(1-ρ)) (Pollaczek-Khinchin)',
      'Ls = Lq + ρ',
      'Wq = Lq/λ',
      'Ws = Wq + 1/μ'
    ],
    stability: 'Requiere ρ < 1 (λ < μ)'
  }
};

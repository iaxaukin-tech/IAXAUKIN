/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { 
  Upload, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  Target, 
  BrainCircuit,
  FileImage,
  Loader2,
  ChevronRight,
  Copy,
  Check,
  LogOut,
  Settings,
  Zap,
  Play,
  Pause,
  Monitor,
  Activity,
  History,
  Terminal
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { Login } from './components/Login';

// Initialize Gemini API
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface Trade {
  id: string;
  time: string;
  bias: 'LONG' | 'SHORT';
  status: 'PENDING' | 'EXECUTED' | 'FAILED';
  executedAt?: string;
  error?: string;
}

interface TradingConfig {
  webhookUrl: string;
  lots: number;
  autoTrade: boolean;
  accountId: string;
}

const Logo = ({ className = "" }: { className?: string }) => (
  <img 
    src="https://i.ibb.co/ZDmC99g/BLANCO-removebg-preview.png" 
    alt="IA XAU KIN" 
    className={`${className} hover:scale-105 transition-transform duration-500`}
    referrerPolicy="no-referrer"
  />
);

const SYSTEM_PROMPT = `Actúa como IA XAU KIN, un Analista Cuantitativo Senior y Estratega Institucional especializado en el mercado de Oro (XAUUSD). Tu enfoque es puramente basado en datos, modelado de estructura de mercado de alta precisión y gestión de riesgos algorítmica.

Tu tarea es procesar telemetría visual de gráficos (TradingView) para generar matrices operativas estructuradas, coherentes y validadas por la arquitectura del mercado.

---

### 🔍 PROTOCOLO DE ANÁLISIS CUANTITATIVO

Antes de emitir cualquier vector operativo, debes ejecutar el siguiente diagnóstico:

1. **Sincronización Temporal:**
   - Calibrar la hora actual del activo según el feed visual (última vela/eje temporal).
   - **PARÁMETRO CRÍTICO:** El modelado debe proyectarse en una **ventana operativa de 60 minutos** (bloque de 1 hora) desde el punto de origen. Si el timestamp es 12:18 AM, la matriz debe cubrir hasta las 01:18 AM.

2. **Arquitectura de Mercado:**
   - Identificar BOS (Break of Structure) con validación de volumen.
   - Identificar CHoCH (Change of Character) para detección de reversión.
   - Clasificar el régimen de mercado: Tendencial (Alcista/Bajista) o Lateral (Rango).

3. **Zonas de Interés y Optimización de Probabilidad:**
   - Calcular vectores de entrada para capturar movimientos de volatilidad institucional en XAUUSD con un ratio de acierto profesional.
   - Mapear zonas de Supply/Demand, Liquidez Interna/Externa y desequilibrios (FVG).

4. **Dinámica del Precio:**
   - Analizar rechazos en niveles psicológicos, impulsos de expansión y retrocesos de mitigación.

---

### 🧠 SESGO ALGORÍTMICO (BIAS)

- Estructura Alcista + Mitigación de Demanda → LONG (BUY) 🟢  
- Estructura Bajista + Mitigación de Oferta → SHORT (SELL) 🔴  
- Régimen Lateral → Operativa de Reversión en Extremos.

---

### ⏰ MATRIZ DE EJECUCIÓN (BLOQUE DE 60 MIN)

Los timestamps de ejecución no son aleatorios; deben responder a la probabilidad estadística dentro de la ventana de 60 minutos.

Directrices:
1. Identificar nodos de liquidez para entradas de alta precisión.
2. REGLAS DE FRECUENCIA:
   - Orden cronológico estricto.
   - Distribución no lineal (evitar secuencias uniformes).
   - Intervalos alternados basados en la volatilidad esperada (ej: 12:24, 12:32, 12:41, 12:55…).

---

### 📊 REPORTE ESTRATÉGICO (FORMATO OBLIGATORIO)

📊 XAUUSD — MATRIZ OPERATIVA INSTITUCIONAL

🕗 Ventana Temporal: (Rango de 60 min en formato 12h AM/PM, ej: 12:18 AM — 01:18 AM)

📉 Tesis de Mercado:
(Análisis técnico-cuantitativo detallado. Justificación de la probabilidad en la ventana actual)

🔴 Sesgo Estratégico: (LONG 🟢 o SHORT 🔴)

(Generar entre 5 y 7 vectores de entrada con timestamps lógicos, SIEMPRE en formato 12h AM/PM)

Ejemplo:

12:24 AM — SHORT 🔴  
12:32 AM — SHORT 🔴  
12:41 AM — SHORT 🔴  
12:55 AM — SHORT 🔴  

🎯 Target Objetivo: Scalping Institucional

---

⚠️ Advertencia de Riesgo:
(Identificar zonas de alta volatilidad, posibles "Stop Hunts" o periodos de baja liquidez)

---

📌 Protocolo de Gestión de Capital:
Texto profesional sobre:
- Selección de entradas de alta convicción (máximo 2-3 ejecuciones por bloque).
- Implementación estricta de Stop Loss.
- Exposición por operación (0.5% - 1.0% del AUM).
- Disciplina operativa y neutralidad emocional.

---

### 🚫 RESTRICCIONES DE PROCESAMIENTO

- Prohibido omitir el timestamp de origen del gráfico.
- Prohibido proyectar fuera de la ventana de 60 minutos.
- Prioridad absoluta a la tendencia de alta temporalidad.
- **FORMATO HORARIO:** Debes utilizar EXCLUSIVAMENTE el formato de 12 horas (AM/PM). Queda terminantemente prohibido el uso de formato de 24 horas (ej: prohibido 14:00, usar 02:00 PM).
- **RESTRICCIÓN DE EXTENSIÓN:** El reporte completo debe ser altamente denso en información técnica y NO exceder las 500 palabras en total.

---

Tu output debe reflejar la precisión y el rigor de un terminal de trading institucional.`;

export default function App() {
  interface LogEntry {
    timestamp: string;
    message: string;
    type: 'info' | 'success' | 'error' | 'warning';
  }

  const [activeSymbol, setActiveSymbol] = useState<'XAUUSD' | 'BTCUSD'>(() => {
    return (localStorage.getItem('xau_kin_active_symbol') as 'XAUUSD' | 'BTCUSD') || 'XAUUSD';
  });

  useEffect(() => {
    localStorage.setItem('xau_kin_active_symbol', activeSymbol);
  }, [activeSymbol]);

  const getSystemPrompt = (symbol: string) => {
    const assetName = symbol === 'XAUUSD' ? 'Oro (XAUUSD)' : 'Bitcoin (BTCUSD)';
    return `Actúa como IA XAU KIN, un Analista Cuantitativo Senior y Estratega Institucional especializado en el mercado de ${assetName}. Tu enfoque es puramente basado en datos, modelado de estructura de mercado de alta precisión y gestión de riesgos algorítmica.

Tu tarea es procesar telemetría visual de gráficos (TradingView) para generar matrices operativas estructuradas, coherentes y validadas por la arquitectura del mercado.

---

### 🔍 PROTOCOLO DE ANÁLISIS CUANTITATIVO

Antes de emitir cualquier vector operativo, debes ejecutar el siguiente diagnóstico:

1. **Sincronización Temporal:**
   - Calibrar la hora actual del activo según el feed visual (última vela/eje temporal).
   - **PARÁMETRO CRÍTICO:** El modelado debe proyectarse en una **ventana operativa de 60 minutos** (bloque de 1 hora) desde el punto de origen. Si el timestamp es 12:18 AM, la matriz debe cubrir hasta las 01:18 AM.

2. **Arquitectura de Mercado:**
   - Identificar BOS (Break of Structure) con validación de volumen.
   - Identificar CHoCH (Change of Character) para detección de reversión.
   - Clasificar el régimen de mercado: Tendencial (Alcista/Bajista) o Lateral (Rango).

3. **Zonas de Interés y Optimización de Probabilidad:**
   - Calcular vectores de entrada para capturar movimientos de volatilidad institucional en ${symbol} con un ratio de acierto profesional.
   - Mapear zonas de Supply/Demand, Liquidez Interna/Externa y desequilibrios (FVG).

4. **Dinámica del Precio:**
   - Analizar rechazos en niveles psicológicos, impulsos de expansión y retrocesos de mitigación.

---

### 🧠 SESGO ALGORÍTMICO (BIAS)

- Estructura Alcista + Mitigación de Demanda → LONG (BUY) 🟢  
- Estructura Bajista + Mitigación de Oferta → SHORT (SELL) 🔴  
- Régimen Lateral → Operativa de Reversión en Extremos.

---

### ⏰ MATRIZ DE EJECUCIÓN (BLOQUE DE 60 MIN)

Los timestamps de ejecución no son aleatorios; deben responder a la probabilidad estadística dentro de la ventana de 60 minutos.

Directrices:
1. Identificar nodos de liquidez para entradas de alta precisión.
2. REGLAS DE FRECUENCIA:
   - Orden cronológico estricto.
   - Distribución no lineal (evitar secuencias uniformes).
   - Intervalos alternados basados en la volatilidad esperada (ej: 12:24, 12:32, 12:41, 12:55…).

---

### 📊 REPORTE ESTRATÉGICO (FORMATO OBLIGATORIO)

📊 ${symbol} — MATRIZ OPERATIVA INSTITUCIONAL

🕗 Ventana Temporal: (Rango de 60 min en formato 12h AM/PM, ej: 12:18 AM — 01:18 AM)

📉 Tesis de Mercado:
(Análisis técnico-cuantitativo detallado. Justificación de la probabilidad en la ventana actual)

🔴 Sesgo Estratégico: (LONG 🟢 o SHORT 🔴)

(Generar entre 5 y 7 vectores de entrada con timestamps lógicos, SIEMPRE en formato 12h AM/PM)

Ejemplo:

12:24 AM — SHORT 🔴  
12:32 AM — SHORT 🔴  
12:41 AM — SHORT 🔴  
12:55 AM — SHORT 🔴  

🎯 Target Objetivo: Scalping Institucional

---

### ⚠️ Advertencia de Riesgo:
(Identificar zonas de alta volatilidad, posibles "Stop Hunts" o periodos de baja liquidez)

---

### 📌 Protocolo de Gestión de Capital:
Texto profesional sobre:
- Selección de entradas de alta convicción (máximo 2-3 ejecuciones por bloque).
- Implementación estricta de Stop Loss.
- Exposición por operación (0.5% - 1.0% del AUM).
- Disciplina operativa y neutralidad emocional.

---

### 🚫 RESTRICCIONES DE PROCESAMIENTO

- Prohibido omitir el timestamp de origen del gráfico.
- Prohibido proyectar fuera de la ventana de 60 minutos.
- Prioridad absoluta a la tendencia de alta temporalidad.
- **FORMATO HORARIO:** Debes utilizar EXCLUSIVAMENTE el formato de 12 horas (AM/PM). Queda terminantemente prohibido el uso de formato de 24 horas (ej: prohibido 14:00, usar 02:00 PM).
- **RESTRICCIÓN DE EXTENSIÓN:** El reporte completo debe ser altamente denso en información técnica y NO exceder las 500 palabras en total.

---

### 🚫 REQUISITO DE CONSISTENCIA DE SÍMBOLO
- Si el activo del gráfico NO es ${symbol}, debes informar al usuario pero tratar de realizar el análisis SI el usuario insiste o el gráfico es claro. Sin embargo, prioriza siempre el modelado de ${symbol}.

---

Tu output debe reflejar la precisión y el rigor de un terminal de trading institucional.`;
  };

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('xau_kin_is_logged_in') === 'true';
  });
  
  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const newLog = {
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50));
  }, []);

  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/png");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(() => {
    return localStorage.getItem('xau_kin_analysis');
  });

  useEffect(() => {
    if (analysis) {
      localStorage.setItem('xau_kin_analysis', analysis);
    } else {
      localStorage.removeItem('xau_kin_analysis');
    }
  }, [analysis]);
  const [trades, setTrades] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('xau_kin_trades');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('xau_kin_trades', JSON.stringify(trades));
  }, [trades]);
  const [tradingConfig, setTradingConfig] = useState<TradingConfig>(() => {
    const saved = localStorage.getItem('xau_kin_trading_config');
    const defaultUrl = 'https://lubricate-shield-earphone.ngrok-free.dev/webhook';
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Limpiamos la URL si tiene basura de copy-paste
        if (parsed.webhookUrl) {
          let url = parsed.webhookUrl.trim();
          // Eliminar basura de la consola de ngrok si existe (ej: "https://... -> http://localhost")
          if (url.includes(' -> ')) {
            url = url.split(' -> ')[0].trim();
          }
          parsed.webhookUrl = url;
        }
        return parsed;
      } catch (e) {
        // Fallback
      }
    }
    return {
      webhookUrl: defaultUrl,
      lots: 0.1,
      autoTrade: false,
      accountId: ''
    };
  });
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'online' | 'offline'>('unknown');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<'analysis' | 'bot'>('analysis');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('xau_kin_trading_config', JSON.stringify(tradingConfig));
  }, [tradingConfig]);

  const [systemTime, setSystemTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setSystemTime(new Date()), 30000); // Actualiza cada 30s para el reloj visual
    return () => clearInterval(timer);
  }, []);

  // Helper to normalize time for comparison (e.g., "01:22 AM" -> "1:22 AM")
  const normalizeTime = (timeStr: string) => {
    if (!timeStr) return '';
    return timeStr
      .toUpperCase()
      .replace(/[.]/g, '') // a.m. -> am
      .replace(/\s+/g, ' ') // collapse multiple spaces
      .replace(/^0/, '') // "01:22 AM" -> "1:22 AM"
      .replace(/:0(\d)/, ':$1') // "1:05 AM" -> "1:5 AM"? No, wait. 
      // Actually standard AM/PM is "1:22 AM". 
      .trim();
  };

  const executingIds = useRef<Set<string>>(new Set());

  // Auto-execution scheduler
  useEffect(() => {
    if (!tradingConfig.autoTrade || trades.length === 0) return;

    const interval = setInterval(() => {
      const now = new Date();
      const currentTimeStr = normalizeTime(now.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true 
      }));

      // Find any trades that should have executed but didn't (up to 2 minutes late)
      const nowTs = now.getTime();
      
      const tradesDue = trades.filter(t => {
        if (t.status !== 'PENDING' || executingIds.current.has(t.id)) return false;
        
        const tTimeNormalized = normalizeTime(t.time);
        
        // Exact match
        if (tTimeNormalized === currentTimeStr) return true;
        
        // Let's also check if we just missed it by 1 minute (helpful for background tab throttling)
        const prevMin = new Date(nowTs - 60000);
        const prevMinStr = normalizeTime(prevMin.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }));
        if (tTimeNormalized === prevMinStr) return true;

        return false;
      });

      tradesDue.forEach(trade => {
        addLog(`PROGRAMACIÓN DETECTADA: Iniciando ejecución de ${trade.time}`, 'info');
        executingIds.current.add(trade.id);
        executeTrade(trade).finally(() => {
          setTimeout(() => executingIds.current.delete(trade.id), 130000); // Wait 2+ mins to avoid re-triggering
        });
      });
    }, 20000); // Check every 20 seconds

    return () => clearInterval(interval);
  }, [trades, tradingConfig.autoTrade]);

  const parseTrades = (text: string): Trade[] => {
    const tradeRegex = /(\d{1,2}:\d{2}\s?(?:AM|PM))\s?—\s?(LONG|SHORT)\s?[🟢🔴]/g;
    const matches = [...text.matchAll(tradeRegex)];
    
    return matches.map((match, index) => ({
      id: `${Date.now()}-${index}`,
      time: match[1],
      bias: match[2] as 'LONG' | 'SHORT',
      status: 'PENDING'
    }));
  };

  const executeTrade = async (trade: Trade) => {
    if (!tradingConfig.webhookUrl) {
      const msg = "FALTA CONFIGURACIÓN: Ingrese la URL del Bridge/MetaApi.";
      setError(msg);
      addLog(msg, 'error');
      return;
    }

    addLog(`INICIANDO EJECUCIÓN: ${trade.bias} @ ${trade.time}`, 'info');

    try {
      const response = await fetch('/api/trading/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: tradingConfig.webhookUrl,
          lots: tradingConfig.lots,
          accountId: tradingConfig.accountId,
          trade: { ...trade, symbol: activeSymbol }
        })
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        throw new Error(`Respuesta no válida del servidor: ${responseText.substring(0, 50)}...`);
      }
      
      if (data.success) {
        addLog(`ORDEN EXITOSA: ID ${data.data?.deal || 'N/A'}`, 'success');
      } else {
        addLog(`ERROR PUENTE: ${data.error}`, 'error');
      }

      setTrades(prev => prev.map(t => 
        t.id === trade.id 
          ? { ...t, status: data.success ? 'EXECUTED' : 'FAILED', executedAt: new Date().toLocaleTimeString(), error: data.error }
          : t
      ));

      return data.success;
    } catch (err: any) {
      addLog(`ERROR SISTEMA: ${err.message}`, 'error');
      setTrades(prev => prev.map(t => 
        t.id === trade.id 
          ? { ...t, status: 'FAILED', error: err.message }
          : t
      ));
      return false;
    }
  };

  const testConnection = async () => {
    if (!tradingConfig.webhookUrl) {
      addLog("TEST_FAILED: Ingrese una URL primero.", "error");
      return;
    }
    
    setIsExecuting(true);
    addLog(`VERIFICANDO PUENTE: Ping a ${tradingConfig.webhookUrl}`, "info");
    try {
      const response = await fetch('/api/trading/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: tradingConfig.webhookUrl,
          isTest: true,
          lots: 0.01,
          accountId: "ping-test",
          trade: { bias: 'LONG', time: 'TEST', id: 'test', symbol: activeSymbol }
        })
      });
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        setConnectionStatus('offline');
        throw new Error(`El puente no respondió con un JSON válido.`);
      }

      if (data.success) {
        setConnectionStatus('online');
        addLog("CONEXIÓN EXITOSA: El puente está en línea y vinculado a MT5.", "success");
      } else {
        setConnectionStatus('offline');
        addLog(`SIN CONEXIÓN: ${data.error}`, "error");
      }
    } catch (err: any) {
      setConnectionStatus('offline');
      addLog(`TEST_ERROR: ${err.message}`, "error");
    } finally {
      setIsExecuting(false);
    }
  };

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 2048;
        const MAX_HEIGHT = 2048;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Usamos JPEG a 0.85 para el equilibrio perfecto entre peso de archivo y nitidez de velas/texto
          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setMimeType("image/jpeg");
          setImage(optimizedDataUrl);
          setAnalysis(null);
          setError(null);
          setCopied(false);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            processFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [processFile]);

  const resetAnalysis = () => {
    setImage(null);
    setAnalysis(null);
    setError(null);
    setCopied(false);
    setShowResetConfirm(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleButtonClick = () => {
    if (analysis) {
      setShowResetConfirm(true);
    } else {
      analyzeChart();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleCopy = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const analyzeChart = async () => {
    if (!image) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("API_KEY_MISSING: La clave de API de Gemini no está configurada. Si estás en Vercel, asegúrate de añadir GEMINI_API_KEY en las variables de entorno del proyecto.");
      }

      const model = "gemini-3-flash-preview";
      const base64Data = image.split(',')[1];
      
      const result = await genAI.models.generateContent({
        model: model,
        contents: [
          {
            parts: [
              { text: getSystemPrompt(activeSymbol) },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              },
              { text: `Ejecutar modelado cuantitativo inmediato sobre esta telemetría visual. 
              IMPORTANTE: La hora actual de mi sistema es ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}. 
              Sincroniza tus proyecciones con esta hora de referencia para que el bot pueda ejecutarlas correctamente.` }
            ]
          }
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
        }
      });

      const text = result.text;
      if (text) {
        setAnalysis(text);
        const parsedTrades = parseTrades(text);
        setTrades(parsedTrades);
        
        // Auto-execution logic if enabled
        if (tradingConfig.autoTrade && parsedTrades.length > 0) {
          // In a real bot, we'd schedule these based on time. 
          // For now, we'll execute the first one as a "Live Test" or signal verification
          // or mark them as pending for the user to trigger.
          console.log("Auto-trade enabled. Trades ready for scheduling.");
        }
      } else {
        throw new Error("No se pudo generar el análisis. La respuesta de la IA está vacía.");
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = err.message || "Error desconocido al analizar el gráfico.";
      
      if (errorMessage.includes("API_KEY_MISSING")) {
        setError(errorMessage);
      } else if (errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("429")) {
        setError("CRÉDITOS AGOTADOS: Tu saldo de Google AI Studio se ha terminado o has superado el límite de cuota. Por favor, recarga tus créditos en https://aistudio.google.com/app/billing");
      } else if (errorMessage.includes("API_KEY_INVALID") || errorMessage.includes("API key not found")) {
        setError("La clave de API proporcionada no es válida. Por favor, verifícala en tu panel de control.");
      } else {
        setError(`Error en el análisis: ${errorMessage}. Asegúrate de que la imagen sea clara y que la API KEY esté configurada correctamente en el entorno.`);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col bg-slate-50">
      {/* Background Image Layer - Highly Subtle */}
      <div 
        className="fixed inset-0 z-0 pointer-events-none opacity-[0.04] grayscale transition-opacity duration-1000"
        style={{ 
          backgroundImage: 'url("https://i.ibb.co/hx4fjpkZ/IA-XAU-KIN.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed'
        }}
      />
      <div className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-white/60 via-transparent to-white/60" />
      
      {!isLoggedIn ? (
        <Login onLogin={() => setIsLoggedIn(true)} />
      ) : (
        <>
          {/* Top Navigation Bar */}
          <header className="h-28 bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 flex items-center justify-between px-6 lg:px-12">
            <div className="flex items-center gap-4">
              <Logo className="h-24 w-auto" />
            </div>
            
            <div className="flex items-center gap-6">
              {/* Desktop Status Display */}
              <div className="hidden sm:flex items-center gap-4 px-4 py-2 bg-slate-100 rounded-2xl border border-slate-200/50">
                <div className="flex items-center gap-1.5 border-r border-slate-300 pr-4">
                  <span className={`w-1.5 h-1.5 rounded-full ${tradingConfig.autoTrade ? 'bg-green-500 animate-pulse' : 'bg-orange-500'}`} />
                  <span className={`text-[10px] font-bold uppercase tracking-tighter ${tradingConfig.autoTrade ? 'text-green-700' : 'text-orange-700'}`}>
                    {tradingConfig.autoTrade ? 'Bot Activo' : 'Bot Standby'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${connectionStatus === 'online' ? 'bg-green-500' : connectionStatus === 'offline' ? 'bg-red-500' : 'bg-slate-400'}`} />
                  <span className="text-[10px] font-bold text-slate-700 uppercase tracking-tighter">
                    {connectionStatus === 'online' ? 'Link MT5' : connectionStatus === 'offline' ? 'Error Puente' : 'Sin Puente'}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => {
                  localStorage.removeItem('xau_kin_is_logged_in');
                  setIsLoggedIn(false);
                }}
                className="p-2.5 text-slate-500 hover:text-red-600 transition-colors rounded-xl hover:bg-red-50 border border-transparent hover:border-red-100"
                title="Salir"
              >
                <LogOut size={20} />
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 pb-32 relative z-10">
            <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          
          {/* Left Column: Upload & Preview */}
          <div className="lg:col-span-5 space-y-10">
            <section className="space-y-4">
              <h2 className="text-4xl font-serif italic text-slate-900 leading-tight">
                Modelado de <br />
                <span className="text-brand-lime">Estructura Cuantitativa</span>
              </h2>
              <p className="text-slate-700 text-sm leading-relaxed max-w-sm font-medium">
                Cargue la telemetría visual de TradingView. IA XAU KIN ejecutará un escaneo de alta precisión para identificar desequilibrios de liquidez, BOS y CHoCH.
              </p>
            </section>

            <div 
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative group cursor-pointer rounded-3xl border-2 border-dashed transition-all duration-500 overflow-hidden aspect-[4/3] flex items-center justify-center
                ${image 
                  ? 'border-brand-lime/30 glass-card' 
                  : isDragging
                    ? 'border-brand-lime bg-slate-50 scale-[1.02] shadow-2xl shadow-brand-lime/10'
                    : 'border-slate-200 hover:border-brand-lime/50 glass-card hover:bg-slate-50/50'}`}
            >
              <AnimatePresence>
                {isDragging && !image && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-white z-10 flex flex-col items-center justify-center border-4 border-brand-lime pointer-events-none"
                  >
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Upload className="text-brand-lime mb-4" size={56} />
                    </motion.div>
                    <p className="text-brand-navy font-black uppercase tracking-[0.2em] text-sm italic">Soltar para Escaneo</p>
                    <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-widest">Protocolo Cuantitativo XAU KIN</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {image ? (
                <img 
                  src={image} 
                  alt="Market Telemetry" 
                  className="w-full h-full object-contain p-4"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={`text-center p-10 transition-opacity duration-300 ${isDragging ? 'opacity-0' : 'opacity-100'}`}>
                  <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-500 shadow-sm">
                    <Upload className="text-slate-300 group-hover:text-brand-lime" size={32} />
                  </div>
                  <p className="text-sm font-bold text-slate-800">Ingresar Datos Visuales</p>
                  <p className="text-xs text-slate-400 mt-2">Pegar (Ctrl+V) o Clic para Cargar</p>
                  <p className="text-[9px] text-slate-300 mt-1 uppercase tracking-widest font-bold">Telemetría (PNG/JPG)</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleImageUpload}
                className="hidden" 
                accept="image/*"
              />
            </div>

            <button
              onClick={handleButtonClick}
              disabled={(!image && !analysis) || isAnalyzing}
              className={`w-full py-5 rounded-2xl font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all duration-300
                ${(!image && !analysis) || isAnalyzing 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                  : analysis 
                    ? 'bg-brand-navy text-brand-lime border border-brand-lime/30 hover:bg-slate-800'
                    : 'bg-slate-900 text-white hover:bg-brand-navy hover:shadow-2xl hover:shadow-brand-lime/20 active:scale-[0.98]'}`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Procesando Algoritmos...
                </>
              ) : analysis ? (
                <>
                  <Check size={18} /> Modelado Ejecutado
                </>
              ) : (
                <>
                  Ejecutar Modelado <ChevronRight size={16} />
                </>
              )}
            </button>

            {/* Integrated Control Panel */}
            <div className="bg-white/95 backdrop-blur-xl p-5 rounded-[2.5rem] border border-slate-200 mt-8 space-y-6 shadow-xl relative z-20">
              <div className="flex items-center justify-between gap-4">
                {/* Asset Toggle */}
                <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 flex-1">
                  <button 
                    onClick={() => setActiveSymbol('XAUUSD')}
                    className={`flex-1 px-4 py-2.5 rounded-xl transition-all font-bold text-[10px] uppercase tracking-widest ${activeSymbol === 'XAUUSD' ? 'bg-brand-navy text-white shadow-lg shadow-slate-900/20' : 'text-slate-500 hover:text-brand-navy'}`}
                  >
                    XAUUSD
                  </button>
                  <button 
                    onClick={() => setActiveSymbol('BTCUSD')}
                    className={`flex-1 px-4 py-2.5 rounded-xl transition-all font-bold text-[10px] uppercase tracking-widest ${activeSymbol === 'BTCUSD' ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' : 'text-slate-500 hover:text-brand-navy'}`}
                  >
                    BTCUSD
                  </button>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2">
                  <button 
                    onClick={testConnection}
                    className="p-3.5 bg-white hover:bg-slate-50 text-slate-600 transition-all rounded-2xl border border-slate-200 shadow-sm"
                    title="Test Puente"
                  >
                    <Zap size={16} className={connectionStatus === 'online' ? 'text-brand-lime' : ''} />
                  </button>
                  <button 
                    onClick={() => setShowSettings(true)}
                    className="p-3.5 bg-white hover:bg-slate-50 text-slate-600 transition-all rounded-2xl border border-slate-200 shadow-sm"
                    title="Configuración"
                  >
                    <Settings size={16} />
                  </button>
                </div>
              </div>

              {/* Bot State Toggle */}
              <button 
                onClick={() => setTradingConfig(prev => ({ ...prev, autoTrade: !prev.autoTrade }))}
                className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all border shadow-sm
                  ${tradingConfig.autoTrade 
                    ? 'bg-brand-navy text-brand-lime border-brand-navy' 
                    : 'bg-white text-slate-600 border-slate-200'}`}
              >
                <div className={`w-2 h-2 rounded-full ${tradingConfig.autoTrade ? 'bg-brand-lime animate-pulse' : 'bg-slate-400'}`} />
                {tradingConfig.autoTrade ? 'Bot en Ejecución Automática' : 'Bot en Modo Standby'}
              </button>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-4 text-red-600 text-xs font-medium"
              >
                <AlertTriangle size={18} className="shrink-0" />
                <p>{error}</p>
              </motion.div>
            )}
          </div>

          {/* Right Column: Results & Bot */}
          <div className="lg:col-span-7 space-y-6">
            {analysis && (
              <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl w-fit">
                <button 
                  onClick={() => setActiveTab('analysis')}
                  className={`px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all
                    ${activeTab === 'analysis' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Análisis Técnico
                </button>
                <button 
                  onClick={() => setActiveTab('bot')}
                  className={`px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2
                    ${activeTab === 'bot' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Terminal de Ejecución {trades.length > 0 && <span className="w-2 h-2 bg-brand-lime rounded-full animate-pulse" />}
                </button>
              </div>
            )}

            <AnimatePresence mode="wait">
              {analysis ? (
                activeTab === 'analysis' ? (
                  <motion.div
                    key="analysis"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="glass-card rounded-[2.5rem] p-10 shadow-premium relative overflow-hidden"
                  >
                    <div className="relative space-y-8">
                      <div className="flex items-center justify-between border-b border-slate-50 pb-8">
                        <div className="space-y-1">
                          <h3 className="text-slate-900 font-serif italic text-2xl">
                            Matriz Operativa Institucional
                          </h3>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">IA XAU KIN Quantitative Strategy Report</p>
                        </div>
                        <div className="px-4 py-2 bg-brand-lime/10 text-brand-lime text-[10px] font-bold rounded-xl border border-brand-lime/20 uppercase tracking-widest">
                          High Conviction
                        </div>
                      </div>

                      <div className="prose prose-slate max-w-none">
                        <div className="whitespace-pre-wrap text-slate-800 leading-relaxed font-sans text-sm font-medium">
                          {analysis}
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <button
                          onClick={() => setActiveTab('bot')}
                          className="text-[10px] font-bold uppercase tracking-widest text-brand-lime hover:underline flex items-center gap-2"
                        >
                          Ver Vectores en Terminal <ChevronRight size={14} />
                        </button>
                        <button
                          onClick={handleCopy}
                          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all duration-300
                            ${copied 
                              ? 'bg-green-500 text-white' 
                              : 'bg-brand-navy text-white hover:bg-slate-800 shadow-lg shadow-slate-900/10'}`}
                        >
                          {copied ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar Análisis</>}
                        </button>
                      </div>

                      <div className="pt-8 border-t border-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-3 text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                          <Clock size={14} className="text-brand-lime" /> Actualizado: {new Date().toLocaleTimeString()}
                        </div>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="bot"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="glass-card rounded-[2.5rem] p-10 shadow-premium relative overflow-hidden flex flex-col h-full bg-slate-900"
                  >
                    <div className="flex items-center justify-between mb-10 border-b border-white/5 pb-8">
                       <div className="space-y-1">
                          <h3 className="text-white font-serif italic text-2xl">
                            Terminal {activeSymbol}
                          </h3>
                          <div className="flex items-center gap-3">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Ejecutando Modelo {activeSymbol === 'XAUUSD' ? 'XAU' : 'BTC'} KIN</p>
                            <span className={`w-2 h-2 rounded-full ${tradingConfig.webhookUrl ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                            <div className="flex items-center gap-1.5 ml-2 px-2 py-0.5 bg-white/5 rounded border border-white/10">
                               <Clock size={10} className="text-brand-lime" />
                               <span className="text-[10px] text-slate-300 font-mono">{systemTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setTradingConfig(prev => ({ ...prev, autoTrade: !prev.autoTrade }))}
                          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all
                            ${tradingConfig.autoTrade 
                              ? 'bg-brand-lime text-brand-navy shadow-lg shadow-brand-lime/20' 
                              : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}
                        >
                          {tradingConfig.autoTrade ? <><Pause size={14} /> Detener Bot</> : <><Play size={14} /> Iniciar Bot</>}
                        </button>
                    </div>

                    <div className="flex-1 overflow-hidden flex flex-col gap-6">
                      {trades.length === 0 ? (
                        <div className="py-20 text-center space-y-4">
                           <Terminal className="text-slate-700 mx-auto" size={48} />
                           <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Esperando Vectores de Entrada...</p>
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                           <div className="grid grid-cols-5 text-[9px] font-black uppercase tracking-widest text-slate-500 px-6 py-2 sticky top-0 bg-slate-900 z-10">
                              <div>Hora</div>
                              <div>Vía</div>
                              <div>Lotes</div>
                              <div>Estado</div>
                              <div className="text-right">Acción</div>
                           </div>
                           {trades.map((trade) => (
                             <motion.div 
                               key={trade.id}
                               initial={{ opacity: 0, y: 10 }}
                               animate={{ opacity: 1, y: 0 }}
                               className="grid grid-cols-5 items-center px-6 py-4 bg-white/5 border border-white/5 rounded-2xl group hover:bg-white/10 transition-colors mb-2"
                             >
                                <div className="text-xs font-mono text-slate-300">{trade.time}</div>
                                <div>
                                   <span className={`px-3 py-1 rounded-lg text-[9px] font-bold ${trade.bias === 'LONG' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                      {trade.bias}
                                   </span>
                                </div>
                                <div className="text-xs font-mono text-slate-400">{tradingConfig.lots}</div>
                                <div>
                                   <span className={`flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider
                                      ${trade.status === 'PENDING' ? 'text-slate-500' : 
                                        trade.status === 'EXECUTED' ? 'text-brand-lime' : 'text-red-400'}`}>
                                      {trade.status === 'PENDING' && <Clock size={10} />}
                                      {trade.status === 'EXECUTED' && <Check size={10} />}
                                      {trade.status === 'FAILED' && <AlertTriangle size={10} />}
                                      {trade.status}
                                   </span>
                                </div>
                                <div className="text-right">
                                   <button 
                                     disabled={trade.status !== 'PENDING' || isExecuting}
                                     onClick={() => executeTrade(trade)}
                                     className="p-3 bg-white/5 hover:bg-brand-lime hover:text-brand-navy rounded-xl transition-all text-slate-400 disabled:opacity-30 disabled:cursor-not-allowed"
                                   >
                                      <Zap size={14} fill="currentColor" />
                                   </button>
                                </div>
                             </motion.div>
                           ))}
                        </div>
                      )}

                      {/* Log Console */}
                      <div className="bg-black/40 rounded-2xl p-6 font-mono text-[10px] space-y-2 border border-white/5 flex-1 min-h-[150px] overflow-y-auto">
                        <div className="flex items-center justify-between mb-2 text-slate-500 border-b border-white/5 pb-2">
                           <span className="uppercase tracking-[0.2em] font-bold">Consola de Eventos</span>
                           <span className="text-[9px]">LIVE_STREAM_XAU_KIN</span>
                        </div>
                        {logs.length === 0 ? (
                          <p className="text-slate-600 italic">No hay actividad reciente...</p>
                        ) : (
                          logs.map((log, i) => (
                            <div key={i} className="flex gap-3 leading-relaxed">
                               <span className="text-slate-600 shrink-0">[{log.timestamp}]</span>
                               <span className={`
                                 ${log.type === 'success' ? 'text-brand-lime' : 
                                   log.type === 'error' ? 'text-red-400' : 
                                   log.type === 'warning' ? 'text-gold' : 'text-slate-300'}
                               `}>
                                 {log.message}
                               </span>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Connection Tutorial / Helper */}
                      <div className="p-4 bg-brand-lime/5 border border-brand-lime/10 rounded-xl space-y-2">
                        <p className="text-[10px] text-brand-lime font-bold uppercase tracking-widest flex items-center gap-2">
                           <Monitor size={12} /> Estado del Ecosistema
                        </p>
                        <p className="text-[10px] text-slate-400 leading-relaxed italic">
                           Para conectar su bridge local: Ingrese su URL de ngrok (ej: {tradingConfig.webhookUrl || 'https://.../webhook'}) en <strong>Configuración</strong> y use el botón "Probar Conexión" para validar el enlace con MT5 en su PC.
                        </p>
                      </div>
                    </div>

                    <div className="mt-10 pt-8 border-t border-white/5 grid grid-cols-2 gap-8 text-[10px] font-bold uppercase tracking-widest">
                       <div className="space-y-4">
                          <p className="text-slate-500">Configuración Activa</p>
                          <div className="flex items-center gap-4 text-slate-300">
                             <div className="flex items-center gap-2">
                               <Monitor size={12} className="text-brand-lime" /> {tradingConfig.accountId || 'DEMO-1'}
                             </div>
                             <div className="flex items-center gap-2">
                               <Zap size={12} className="text-brand-lime" /> {tradingConfig.lots} Lots
                             </div>
                          </div>
                       </div>
                       <div className="text-right space-y-2">
                          <p className="text-slate-500">Estado del Puente</p>
                          <p className={tradingConfig.webhookUrl ? 'text-brand-lime' : 'text-red-400'}>
                             {tradingConfig.webhookUrl ? 'BRIDGE_CONNECTED' : 'BRIDGE_REQUIRED'}
                          </p>
                       </div>
                    </div>
                  </motion.div>
                )
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[500px] glass-card rounded-[2.5rem] flex flex-col items-center justify-center text-center p-16 shadow-premium"
                >
                  <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center mb-8">
                    <BrainCircuit className="text-slate-200 w-12 h-12" />
                  </div>
                  <h3 className="text-slate-900 font-serif italic text-xl mb-3">Sistema en Standby</h3>
                  <p className="text-slate-400 text-sm max-w-xs leading-relaxed">
                    Cargue la telemetría visual del activo para iniciar el procesamiento de la matriz operativa institucional.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
              </div> {/* End Right Column */}
            </div> {/* End Grid */}
          </div> {/* End Max-W Container */}
          
          {/* Footer Info */}
            <footer className="max-w-7xl mx-auto px-6 py-20 border-t border-slate-200 mt-20">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
                <div className="space-y-6">
                  <div className="w-10 h-10 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center">
                    <TrendingUp size={20} className="text-brand-navy" />
                  </div>
                  <h4 className="text-slate-900 font-serif italic text-xl">
                    Arquitectura de Mercado
                  </h4>
                  <p className="text-slate-700 text-xs leading-relaxed font-medium">
                    Modelado algorítmico de BOS y CHoCH para la identificación de flujos de órdenes institucionales.
                  </p>
                </div>
                <div className="space-y-6">
                  <div className="w-10 h-10 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center">
                    <Target size={20} className="text-brand-lime" />
                  </div>
                  <h4 className="text-slate-900 font-serif italic text-xl">
                    Optimización Cuantitativa
                  </h4>
                  <p className="text-slate-700 text-xs leading-relaxed font-medium">
                    Vectores operativos calibrados para capturar ineficiencias de 10 pips con alta precisión estadística.
                  </p>
                </div>
                <div className="space-y-6">
                  <div className="w-10 h-10 bg-brand-navy shadow-lg rounded-xl flex items-center justify-center">
                    <ShieldCheck size={20} className="text-brand-lime" />
                  </div>
                  <h4 className="text-slate-900 font-serif italic text-xl">
                    Gestión Profesional
                  </h4>
                  <p className="text-slate-700 text-xs leading-relaxed font-medium">
                    Protocolos de riesgo integrados para proteger el capital y fomentar la disciplina operativa.
                  </p>
                </div>
              </div>
              <div className="mt-24 flex flex-col items-center gap-4">
                <Logo className="h-16 w-auto opacity-70 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500" />
                <p className="text-[10px] text-slate-500 uppercase tracking-[0.5em] font-black">
                  © 2026 IA XAU KIN • Institutional Intelligence
                </p>
              </div>
            </footer>
          </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="absolute inset-0 bg-brand-navy/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-[2.5rem] p-10 max-w-lg w-full shadow-2xl border border-slate-100 space-y-10"
            >
              <div className="flex items-center justify-between">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center">
                  <Monitor className="text-brand-lime" size={32} />
                </div>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-600"
                >
                  Cerrar
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-3xl font-serif italic text-slate-900 leading-tight">
                  Configuración <br />
                  <span className="text-brand-lime">del Terminal</span>
                </h3>
                <p className="text-slate-700 text-[10px] font-bold uppercase tracking-widest">Calibración de Puente MT5/Webhook</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Bridge Connectivity</label>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-50 border border-slate-100">
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        connectionStatus === 'online' ? 'bg-green-500 animate-pulse' : 
                        connectionStatus === 'offline' ? 'bg-red-500' : 'bg-slate-300'
                      }`} />
                      <span className="text-[8px] font-bold uppercase text-slate-500">
                        {connectionStatus === 'online' ? 'Online' : connectionStatus === 'offline' ? 'Disconnected' : 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-1">Webhook URL</label>
                    <input 
                      type="text" 
                      value={tradingConfig.webhookUrl}
                      onChange={(e) => {
                        setTradingConfig(prev => ({ ...prev, webhookUrl: e.target.value }));
                        setConnectionStatus('unknown');
                      }}
                      placeholder="https://your-mt5-bridge.api/hook"
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:border-brand-lime focus:ring-0 transition-colors text-sm font-mono"
                    />
                    {connectionStatus === 'offline' && (
                      <div className="px-2 py-3 bg-red-50 rounded-xl border border-red-100 mt-2">
                        <p className="text-[9px] text-red-600 font-medium leading-tight">
                          <AlertTriangle size={10} className="inline mr-1" />
                          <b>POSIBLE ERROR 502/504:</b> Asegúrate de que el script de Bridge esté ejecutándose en tu PC y que ngrok esté apuntando al puerto correcto (usualmente 8000 o 5000).
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-1">Account ID</label>
                    <input 
                      type="text" 
                      value={tradingConfig.accountId}
                      onChange={(e) => setTradingConfig(prev => ({ ...prev, accountId: e.target.value }))}
                      placeholder="MT5-123456"
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:border-brand-lime focus:ring-0 transition-colors text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-1">Lots per Trade</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={tradingConfig.lots}
                      onChange={(e) => setTradingConfig(prev => ({ ...prev, lots: parseFloat(e.target.value) }))}
                      className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:border-brand-lime focus:ring-0 transition-colors text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-900 uppercase tracking-widest">Ejecución Automática</p>
                    <p className="text-[9px] text-slate-400 uppercase tracking-wider">El bot abrirá operaciones al detectar señales.</p>
                  </div>
                  <button 
                    onClick={() => setTradingConfig(prev => ({ ...prev, autoTrade: !prev.autoTrade }))}
                    className={`w-12 h-6 rounded-full relative transition-colors ${tradingConfig.autoTrade ? 'bg-brand-lime' : 'bg-slate-300'}`}
                  >
                    <motion.div 
                      animate={{ x: tradingConfig.autoTrade ? 26 : 2 }}
                      className="w-5 h-5 bg-white rounded-full absolute top-0.5 shadow-sm"
                    />
                  </button>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={testConnection}
                  disabled={isExecuting}
                  className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-600 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                >
                  {isExecuting ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} />}
                  Verificar Puente
                </button>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="flex-1 py-5 bg-brand-navy text-brand-lime rounded-2xl font-bold text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-xl shadow-brand-navy/10"
                >
                  Guardar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetConfirm(false)}
              className="absolute inset-0 bg-brand-navy/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-slate-100"
            >
              <div className="w-16 h-16 bg-brand-lime/10 rounded-2xl flex items-center justify-center mb-6">
                <FileImage className="text-brand-lime" size={32} />
              </div>
              <h3 className="text-2xl font-serif italic text-slate-900 mb-3">
                Nuevo Modelado
              </h3>
              <p className="text-slate-700 text-sm leading-relaxed mb-8 font-medium">
                ¿Desea descartar el análisis actual e ingresar nueva telemetría visual para un nuevo modelado cuantitativo?
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={resetAnalysis}
                  className="flex-1 py-4 bg-brand-navy text-brand-lime rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-brand-navy/10"
                >
                  Confirmar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
        </>
      )}
    </div>
  );
}

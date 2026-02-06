import { Clock, Cpu, Hash, Layers, RefreshCw, Zap } from 'lucide-react';
import type { PredictLatencyResponse } from '../types';

interface LatencyResultProps {
  result: PredictLatencyResponse;
  onReset: () => void;
}

export function LatencyResult({ result, onReset }: LatencyResultProps) {
  const getGPUColor = (gpu: string) => {
    return gpu === 'L40S' ? 'cyan' : 'purple';
  };

  const gpuColor = getGPUColor(result.gpu_model);

  return (
    <div className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl bg-${gpuColor}-500/20`}>
            <Zap className={`w-6 h-6 text-${gpuColor}-400`} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-surface-100">Latency Tahmini</h3>
            <p className="text-sm text-surface-400">ML modeli ile hesaplandı</p>
          </div>
        </div>
        <span className={`provider-badge ${result.gpu_model === 'L40S' ? 'provider-google' : 'provider-openai'}`}>
          {result.gpu_model}
        </span>
      </div>

      {/* Main Result - Latency */}
      <div className={`p-6 rounded-xl bg-gradient-to-br from-${gpuColor}-500/10 to-purple-500/10 border border-${gpuColor}-500/30`}>
        <div className="flex items-center gap-3 mb-4">
          <Clock className={`w-6 h-6 text-${gpuColor}-400`} />
          <span className="text-surface-300 font-medium">Tahmini Yanıt Süresi</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className={`text-5xl font-bold text-${gpuColor}-400`}>
            {result.predicted_latency_ms.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
          </span>
          <span className="text-2xl text-surface-400">ms</span>
        </div>
        <div className="mt-2 text-surface-500">
          ≈ {result.predicted_latency_seconds.toFixed(2)} saniye
        </div>
      </div>

      {/* Parameters Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-surface-800/50 border border-surface-700">
          <div className="flex items-center gap-2 text-surface-400 text-sm mb-2">
            <Cpu className="w-4 h-4" />
            GPU
          </div>
          <div className="font-semibold text-surface-200">{result.gpu_model}</div>
        </div>

        <div className="p-4 rounded-xl bg-surface-800/50 border border-surface-700">
          <div className="flex items-center gap-2 text-surface-400 text-sm mb-2">
            <Hash className="w-4 h-4" />
            Girdi Token
          </div>
          <div className="font-semibold text-surface-200">
            {result.prompt_tokens.toLocaleString('tr-TR')}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-800/50 border border-surface-700">
          <div className="flex items-center gap-2 text-surface-400 text-sm mb-2">
            <Layers className="w-4 h-4" />
            Çıktı Token
          </div>
          <div className="font-semibold text-surface-200">
            {result.output_tokens.toLocaleString('tr-TR')}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-800/50 border border-surface-700">
          <div className="flex items-center gap-2 text-surface-400 text-sm mb-2">
            <Zap className="w-4 h-4" />
            Eşzamanlılık
          </div>
          <div className="font-semibold text-surface-200">{result.concurrency}</div>
        </div>
      </div>

      {/* Performance Insight */}
      <div className="p-4 rounded-xl bg-surface-800/30 border border-surface-700">
        <h4 className="font-semibold text-surface-200 mb-2">Performans Analizi</h4>
        <p className="text-sm text-surface-400">
          {result.gpu_model === 'L40S' ? (
            <>
              <span className="text-cyan-400">NVIDIA L40S</span>, veri merkezi düzeyinde performans sunar. 
              48GB VRAM kapasitesi ile büyük modelleri sorunsuz çalıştırabilir.
            </>
          ) : (
            <>
              <span className="text-purple-400">NVIDIA RTX 4090</span>, tüketici segmentinin en güçlü GPU'sudur. 
              24GB VRAM ile çoğu LLM inference görevi için yeterli performans sağlar.
            </>
          )}
        </p>
      </div>

      {/* Reset Button */}
      <button onClick={onReset} className="btn-secondary w-full flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5" />
        <span>Yeni Tahmin Yap</span>
      </button>
    </div>
  );
}

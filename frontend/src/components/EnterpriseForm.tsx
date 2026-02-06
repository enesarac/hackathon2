import { useState, useEffect, useCallback } from 'react';
import { Send, Cpu, Hash, Layers, Users, MessageSquare, Calculator, Loader2 } from 'lucide-react';
import type { GPUModelType, PredictLatencyRequest, TokenInputMode } from '../types';
import { countTokens } from '../api';

interface EnterpriseFormProps {
  onSubmit: (request: PredictLatencyRequest) => void;
  isLoading: boolean;
}

export function EnterpriseForm({ onSubmit, isLoading }: EnterpriseFormProps) {
  // Token input mode: 'prompt' veya 'manual'
  const [tokenInputMode, setTokenInputMode] = useState<TokenInputMode>('prompt');
  
  // Prompt girişi için
  const [prompt, setPrompt] = useState('');
  const [calculatedTokens, setCalculatedTokens] = useState<number | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [tokenizerName, setTokenizerName] = useState<string>('');
  
  // Manual token girişi için
  const [manualTokens, setManualTokens] = useState('1000');
  
  // Ortak alanlar
  const [gpuModel, setGpuModel] = useState<GPUModelType>('L40S');
  const [concurrency, setConcurrency] = useState('1');

  // Debounced token hesaplama
  useEffect(() => {
    if (tokenInputMode !== 'prompt' || !prompt.trim()) {
      setCalculatedTokens(null);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsCalculating(true);
      try {
        const response = await countTokens({ text: prompt });
        setCalculatedTokens(response.token_count);
        setTokenizerName(response.tokenizer);
      } catch (error) {
        console.error('Token hesaplama hatası:', error);
        // Fallback: karakter sayısı / 4
        setCalculatedTokens(Math.ceil(prompt.length / 4));
        setTokenizerName('fallback');
      } finally {
        setIsCalculating(false);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [prompt, tokenInputMode]);

  const getEffectiveTokens = useCallback((): number => {
    if (tokenInputMode === 'prompt') {
      return calculatedTokens || 0;
    }
    return parseInt(manualTokens) || 0;
  }, [tokenInputMode, calculatedTokens, manualTokens]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tokens = getEffectiveTokens();
    const conc = parseInt(concurrency);
    if (tokens <= 0) return;
    if (isNaN(conc) || conc <= 0) return;

    onSubmit({
      prompt_tokens: tokens,
      gpu_model: gpuModel,
      output_tokens: 512, // Sabit
      concurrency: conc,
    });
  };

  const tokenPresets = [
    { value: '256', label: '256' },
    { value: '512', label: '512' },
    { value: '1000', label: '1K' },
    { value: '2000', label: '2K' },
    { value: '4000', label: '4K' },
    { value: '8000', label: '8K' },
  ];

  const concurrencyPresets = [
    { value: '1', label: '1' },
    { value: '10', label: '10' },
    { value: '100', label: '100' },
    { value: '1000', label: '1K' },
    { value: '10000', label: '10K' },
    { value: '100000', label: '100K' },
  ];

  const effectiveTokens = getEffectiveTokens();
  const canSubmit = effectiveTokens > 0 && !isLoading && !isCalculating;

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
      {/* GPU Model Selection */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <Cpu className="w-5 h-5 text-cyan-400" />
          GPU Modeli
        </label>
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setGpuModel('L40S')}
            className={`p-5 rounded-xl text-center transition-all border ${
              gpuModel === 'L40S'
                ? 'bg-cyan-500/10 border-cyan-500 glow-cyan'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <div className={`font-bold text-lg ${gpuModel === 'L40S' ? 'text-cyan-400' : 'text-surface-300'}`}>
              NVIDIA L40S
            </div>
            <div className="text-xs text-surface-500 mt-2">Data Center GPU</div>
            <div className="text-xs text-surface-600 mt-1">48GB VRAM</div>
          </button>
          
          <button
            type="button"
            onClick={() => setGpuModel('RTX4090')}
            className={`p-5 rounded-xl text-center transition-all border ${
              gpuModel === 'RTX4090'
                ? 'bg-purple-500/10 border-purple-500 glow-purple'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <div className={`font-bold text-lg ${gpuModel === 'RTX4090' ? 'text-purple-400' : 'text-surface-300'}`}>
              NVIDIA RTX 4090
            </div>
            <div className="text-xs text-surface-500 mt-2">Consumer GPU</div>
            <div className="text-xs text-surface-600 mt-1">24GB VRAM</div>
          </button>
        </div>
      </div>

      {/* Token Input Mode Selector */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <Hash className="w-5 h-5 text-emerald-400" />
          Token Hesaplama Yöntemi
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTokenInputMode('prompt')}
            className={`p-4 rounded-xl text-center transition-all border flex flex-col items-center gap-2 ${
              tokenInputMode === 'prompt'
                ? 'bg-emerald-500/10 border-emerald-500 glow-emerald'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <MessageSquare className={`w-6 h-6 ${tokenInputMode === 'prompt' ? 'text-emerald-400' : 'text-surface-400'}`} />
            <div className={`font-semibold ${tokenInputMode === 'prompt' ? 'text-emerald-400' : 'text-surface-300'}`}>
              Prompt Gir
            </div>
            <div className="text-xs text-surface-500">Otomatik token hesapla</div>
          </button>
          
          <button
            type="button"
            onClick={() => setTokenInputMode('manual')}
            className={`p-4 rounded-xl text-center transition-all border flex flex-col items-center gap-2 ${
              tokenInputMode === 'manual'
                ? 'bg-blue-500/10 border-blue-500'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
            style={tokenInputMode === 'manual' ? { boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)' } : {}}
          >
            <Calculator className={`w-6 h-6 ${tokenInputMode === 'manual' ? 'text-blue-400' : 'text-surface-400'}`} />
            <div className={`font-semibold ${tokenInputMode === 'manual' ? 'text-blue-400' : 'text-surface-300'}`}>
              Token Sayısı Gir
            </div>
            <div className="text-xs text-surface-500">Direkt sayı belirle</div>
          </button>
        </div>
      </div>

      {/* Prompt Input (Prompt Mode) */}
      {tokenInputMode === 'prompt' && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-surface-300 font-medium">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            Prompt Metni
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Prompt metninizi buraya girin... Token sayısı otomatik hesaplanacak."
            className="textarea-field"
            rows={5}
            disabled={isLoading}
          />
          <div className="flex justify-between items-center text-sm">
            <span className="text-surface-500">{prompt.length} karakter</span>
            <div className="flex items-center gap-2">
              {isCalculating ? (
                <span className="flex items-center gap-2 text-surface-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Hesaplanıyor...
                </span>
              ) : calculatedTokens !== null ? (
                <span className="flex items-center gap-2">
                  <span className="text-emerald-400 font-semibold">{calculatedTokens.toLocaleString('tr-TR')} token</span>
                  <span className="text-surface-600 text-xs">({tokenizerName})</span>
                </span>
              ) : (
                <span className="text-surface-500">Prompt girin...</span>
              )}
            </div>
          </div>
          <p className="text-xs text-surface-500">
            Mistral-7B tokenizer kullanılarak gerçek token sayısı hesaplanır.
          </p>
        </div>
      )}

      {/* Manual Token Input (Manual Mode) */}
      {tokenInputMode === 'manual' && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-surface-300 font-medium">
            <Hash className="w-5 h-5 text-blue-400" />
            Prompt Token Sayısı
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {tokenPresets.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setManualTokens(preset.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  manualTokens === preset.value
                    ? 'bg-surface-700 border-blue-500 border text-blue-400'
                    : 'bg-surface-800 border-surface-700 border hover:bg-surface-700 text-surface-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <input
            type="number"
            value={manualTokens}
            onChange={(e) => setManualTokens(e.target.value)}
            min="1"
            max="100000"
            className="input-field"
            placeholder="Token sayısını girin..."
            disabled={isLoading}
          />
        </div>
      )}

      {/* Concurrency Input */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <Users className="w-5 h-5 text-orange-400" />
          Eşzamanlı İstek Sayısı (Concurrency)
        </label>
        <div className="flex flex-wrap gap-2 mb-3">
          {concurrencyPresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setConcurrency(preset.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                concurrency === preset.value
                  ? 'bg-surface-700 border-orange-500 border text-orange-400'
                  : 'bg-surface-800 border-surface-700 border hover:bg-surface-700 text-surface-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <input
          type="number"
          value={concurrency}
          onChange={(e) => setConcurrency(e.target.value)}
          min="1"
          max="100000"
          className="input-field"
          placeholder="Eşzamanlı istek sayısını girin..."
          disabled={isLoading}
        />
        <p className="text-xs text-surface-500">
          Aynı anda kaç isteğin GPU'ya gönderileceğini belirler. Yüksek değerler latency'yi artırır.
        </p>
      </div>

      {/* Output Tokens Info (Fixed) */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <Layers className="w-5 h-5 text-purple-400" />
          Çıktı Token Sayısı
        </label>
        <div className="input-field bg-surface-900/50 text-surface-400 cursor-not-allowed">
          512 token (sabit)
        </div>
        <p className="text-xs text-surface-500">
          Çıktı token sayısı model karşılaştırması için sabit tutulmaktadır.
        </p>
      </div>

      {/* Token Summary */}
      {effectiveTokens > 0 && (
        <div className="p-4 rounded-xl bg-surface-800/30 border border-surface-700">
          <div className="flex justify-between items-center">
            <span className="text-surface-400">Kullanılacak Token Sayısı:</span>
            <span className="text-xl font-bold text-emerald-400">
              {effectiveTokens.toLocaleString('tr-TR')}
            </span>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="btn-primary w-full flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <div className="spinner w-5 h-5"></div>
            <span>Hesaplanıyor...</span>
          </>
        ) : isCalculating ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Token Hesaplanıyor...</span>
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            <span>Latency Tahmini Yap</span>
          </>
        )}
      </button>
    </form>
  );
}

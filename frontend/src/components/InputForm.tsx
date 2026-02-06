import { useState } from 'react';
import { Send, DollarSign, Gauge, MessageSquare } from 'lucide-react';
import type { QualityPreference, EstimateRequest } from '../types';

interface InputFormProps {
  onSubmit: (request: EstimateRequest) => void;
  isLoading: boolean;
}

export function InputForm({ onSubmit, isLoading }: InputFormProps) {
  const [prompt, setPrompt] = useState('');
  const [budget, setBudget] = useState('0.15');
  const [quality, setQuality] = useState<QualityPreference>('medium');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    onSubmit({
      prompt: prompt.trim(),
      max_budget_usd: parseFloat(budget),
      quality_preference: quality,
    });
  };

  const budgetPresets = [
    { value: '0.01', label: '$0.01', color: 'text-emerald-400' },
    { value: '0.05', label: '$0.05', color: 'text-emerald-400' },
    { value: '0.15', label: '$0.15', color: 'text-cyan-400' },
    { value: '0.50', label: '$0.50', color: 'text-purple-400' },
    { value: '1.00', label: '$1.00', color: 'text-pink-400' },
  ];

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 md:p-8 space-y-6">
      {/* Prompt Input */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <MessageSquare className="w-5 h-5 text-cyan-400" />
          Sorgunuz
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Sorgunuzu buraya girin... (örn: Quicksort algoritması kullanan bir Python fonksiyonu yaz)"
          className="textarea-field"
          rows={5}
          disabled={isLoading}
        />
        <div className="flex justify-between text-sm text-surface-500">
          <span>{prompt.length} karakter</span>
          <span>~{Math.ceil(prompt.length / 4)} token</span>
        </div>
      </div>

      {/* Budget Input */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          Maksimum Bütçe (USD)
        </label>
        <div className="flex flex-wrap gap-2 mb-3">
          {budgetPresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setBudget(preset.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                budget === preset.value
                  ? 'bg-surface-700 border-cyan-500 border'
                  : 'bg-surface-800 border-surface-700 border hover:bg-surface-700'
              } ${preset.color}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-500">$</span>
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            min="0.001"
            max="100"
            step="0.001"
            className="input-field pl-8"
            disabled={isLoading}
          />
        </div>
      </div>

      {/* Quality Preference */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-surface-300 font-medium">
          <Gauge className="w-5 h-5 text-purple-400" />
          Kalite Tercihi
        </label>
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setQuality('low')}
            className={`p-4 rounded-xl text-center transition-all border ${
              quality === 'low'
                ? 'bg-emerald-500/10 border-emerald-500 glow-emerald'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <div className={`font-semibold ${quality === 'low' ? 'text-emerald-400' : 'text-surface-300'}`}>
              Düşük
            </div>
            <div className="text-xs text-surface-500 mt-1">Basit görevler</div>
          </button>
          
          <button
            type="button"
            onClick={() => setQuality('medium')}
            className={`p-4 rounded-xl text-center transition-all border ${
              quality === 'medium'
                ? 'bg-cyan-500/10 border-cyan-500 glow-cyan'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <div className={`font-semibold ${quality === 'medium' ? 'text-cyan-400' : 'text-surface-300'}`}>
              Orta
            </div>
            <div className="text-xs text-surface-500 mt-1">Standart kalite</div>
          </button>
          
          <button
            type="button"
            onClick={() => setQuality('high')}
            className={`p-4 rounded-xl text-center transition-all border ${
              quality === 'high'
                ? 'bg-purple-500/10 border-purple-500 glow-purple'
                : 'bg-surface-800/50 border-surface-700 hover:border-surface-600'
            }`}
          >
            <div className={`font-semibold ${quality === 'high' ? 'text-purple-400' : 'text-surface-300'}`}>
              Yüksek
            </div>
            <div className="text-xs text-surface-500 mt-1">En iyi sonuçlar</div>
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || !prompt.trim()}
        className="btn-primary w-full flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <div className="spinner w-5 h-5"></div>
            <span>Analiz ediliyor...</span>
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            <span>En Uygun Modeli Bul</span>
          </>
        )}
      </button>
    </form>
  );
}

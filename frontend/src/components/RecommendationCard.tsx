import { Check, X, Cpu, DollarSign, Zap, Brain, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ModelRecommendation, AlternativeModel } from '../types';

interface RecommendationCardProps {
  recommendation: ModelRecommendation;
  alternatives: AlternativeModel[];
  onConfirm: () => void;
  onCancel: () => void;
  onSelectAlternative: (modelId: string) => void;
  isLoading: boolean;
}

function getProviderColor(provider: string): string {
  switch (provider.toLowerCase()) {
    case 'openai':
      return 'provider-openai';
    case 'google':
      return 'provider-google';
    case 'xai':
      return 'provider-xai';
    default:
      return 'bg-surface-700 text-surface-300';
  }
}

function getQualityColor(score: number): string {
  if (score >= 8) return 'bg-gradient-to-r from-purple-500 to-pink-500';
  if (score >= 6) return 'bg-gradient-to-r from-cyan-500 to-blue-500';
  return 'bg-gradient-to-r from-emerald-500 to-teal-500';
}

export function RecommendationCard({
  recommendation,
  alternatives,
  onConfirm,
  onCancel,
  onSelectAlternative,
  isLoading,
}: RecommendationCardProps) {
  const [showAlternatives, setShowAlternatives] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-6 md:p-8 glow-cyan"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg text-surface-400 mb-1">Önerilen Model</h3>
          <h2 className="text-3xl font-bold gradient-text">{recommendation.model_name}</h2>
        </div>
        <span className={`provider-badge ${getProviderColor(recommendation.provider)}`}>
          {recommendation.provider}
        </span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-surface-800/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-surface-500 text-sm mb-1">
            <Brain className="w-4 h-4" />
            Kalite
          </div>
          <div className="text-2xl font-bold text-purple-400">
            {recommendation.quality_score}/10
          </div>
          <div className="quality-bar mt-2">
            <div
              className={`quality-fill ${getQualityColor(recommendation.quality_score)}`}
              style={{ width: `${recommendation.quality_score * 10}%` }}
            />
          </div>
        </div>

        <div className="bg-surface-800/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-surface-500 text-sm mb-1">
            <DollarSign className="w-4 h-4" />
            Tahmini Maliyet
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            ${recommendation.estimated_cost_usd.toFixed(4)}
          </div>
          <div className="text-xs text-surface-500 mt-1">USD</div>
        </div>

        <div className="bg-surface-800/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-surface-500 text-sm mb-1">
            <Zap className="w-4 h-4" />
            Girdi
          </div>
          <div className="text-2xl font-bold text-cyan-400">
            {recommendation.estimated_input_tokens.toLocaleString()}
          </div>
          <div className="text-xs text-surface-500 mt-1">token</div>
        </div>

        <div className="bg-surface-800/50 rounded-xl p-4">
          <div className="flex items-center gap-2 text-surface-500 text-sm mb-1">
            <Cpu className="w-4 h-4" />
            Çıktı
          </div>
          <div className="text-2xl font-bold text-pink-400">
            ~{recommendation.estimated_output_tokens.toLocaleString()}
          </div>
          <div className="text-xs text-surface-500 mt-1">token</div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="bg-surface-800/30 rounded-xl p-4 mb-6">
        <div className="text-sm text-surface-400 mb-2">Analiz</div>
        <p className="text-surface-200">{recommendation.reasoning}</p>
        <div className="flex items-center gap-4 mt-3 text-sm text-surface-500">
          <span>Güven: {Math.round(recommendation.confidence_score * 100)}%</span>
          <span>Yöntem: {recommendation.selection_method}</span>
        </div>
      </div>

      {/* Alternatives Toggle */}
      {alternatives.length > 0 && (
        <div className="mb-6">
          <button
            onClick={() => setShowAlternatives(!showAlternatives)}
            className="flex items-center gap-2 text-surface-400 hover:text-surface-200 transition-colors"
          >
            {showAlternatives ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>Alternatif Modeller ({alternatives.length})</span>
          </button>

          <AnimatePresence>
            {showAlternatives && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid gap-2 mt-3">
                  {alternatives.map((alt) => (
                    <button
                      key={alt.model_id}
                      onClick={() => onSelectAlternative(alt.model_id)}
                      className={`flex items-center justify-between p-3 rounded-lg transition-all ${
                        alt.within_budget
                          ? 'bg-surface-800/50 hover:bg-surface-700/50 border border-surface-700'
                          : 'bg-surface-800/30 border border-surface-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`provider-badge ${getProviderColor(alt.provider)}`}>
                          {alt.provider}
                        </span>
                        <span className="font-medium">{alt.model_name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-purple-400">Q: {alt.quality_score}/10</span>
                        <span className={alt.within_budget ? 'text-emerald-400' : 'text-red-400'}>
                          ${alt.estimated_cost_usd.toFixed(4)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-4">
        <button
          onClick={onCancel}
          disabled={isLoading}
          className="btn-secondary flex-1 flex items-center justify-center gap-2"
        >
          <X className="w-5 h-5" />
          İptal
        </button>
        <button
          onClick={onConfirm}
          disabled={isLoading}
          className="btn-primary flex-1 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="spinner w-5 h-5"></div>
              Çalıştırılıyor...
            </>
          ) : (
            <>
              <Check className="w-5 h-5" />
              Onayla ve Çalıştır
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}

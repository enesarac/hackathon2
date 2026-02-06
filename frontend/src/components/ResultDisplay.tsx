import { CheckCircle2, Copy, Cpu, DollarSign, Zap, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ExecuteResponse } from '../types';

interface ResultDisplayProps {
  result: ExecuteResponse;
  onReset: () => void;
}

export function ResultDisplay({ result, onReset }: ResultDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-6 md:p-8 glow-emerald"
    >
      {/* Success Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-emerald-500/20 p-3 rounded-xl">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-emerald-400">İşlem Tamamlandı</h3>
          <p className="text-surface-400">Model: {result.model_id}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-surface-800/50 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-2 text-surface-500 text-sm mb-1">
            <Zap className="w-4 h-4" />
            Girdi
          </div>
          <div className="text-xl font-bold text-cyan-400">
            {result.input_tokens.toLocaleString()}
          </div>
          <div className="text-xs text-surface-500">token</div>
        </div>

        <div className="bg-surface-800/50 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-2 text-surface-500 text-sm mb-1">
            <Cpu className="w-4 h-4" />
            Çıktı
          </div>
          <div className="text-xl font-bold text-pink-400">
            {result.output_tokens.toLocaleString()}
          </div>
          <div className="text-xs text-surface-500">token</div>
        </div>

        <div className="bg-surface-800/50 rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-2 text-surface-500 text-sm mb-1">
            <DollarSign className="w-4 h-4" />
            Maliyet
          </div>
          <div className="text-xl font-bold text-emerald-400">
            ${result.actual_cost_usd.toFixed(4)}
          </div>
          <div className="text-xs text-surface-500">USD</div>
        </div>
      </div>

      {/* Response */}
      <div className="relative">
        <div className="flex items-center justify-between mb-3">
          <span className="text-surface-400 font-medium">Cevap</span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-800 hover:bg-surface-700 transition-colors text-sm"
          >
            <Copy className="w-4 h-4" />
            {copied ? 'Kopyalandı!' : 'Kopyala'}
          </button>
        </div>
        <div className="response-container max-h-96 overflow-y-auto">
          {result.response}
        </div>
      </div>

      {/* Reset Button */}
      <button
        onClick={onReset}
        className="btn-secondary w-full mt-6 flex items-center justify-center gap-2"
      >
        <RotateCcw className="w-5 h-5" />
        Yeni İstek Başlat
      </button>
    </motion.div>
  );
}

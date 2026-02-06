import { Cpu, Sparkles } from 'lucide-react';
import type { TabType } from '../types';

interface HeaderProps {
  activeTab?: TabType;
}

export function Header({ activeTab = 'individual' }: HeaderProps) {
  const label = activeTab === 'individual' ? 'Akıllı LLM Seçimi' : 'GPU Performans Tahmini';

  return (
    <header className="relative z-10 py-8">
      <div className="flex items-center justify-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl blur-lg opacity-50"></div>
          <div className="relative bg-surface-900 p-4 rounded-2xl border border-surface-700">
            <Cpu className="w-10 h-10 text-cyan-400" />
          </div>
        </div>
        <div>
          <h1 className="text-4xl md:text-5xl font-bold">
            <span className="gradient-text">OptiMind</span>
          </h1>
          <p className="text-surface-400 mt-1 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            {label}
          </p>
        </div>
      </div>
    </header>
  );
}

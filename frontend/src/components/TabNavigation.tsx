import { User, Building2 } from 'lucide-react';
import type { TabType } from '../types';

interface TabNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <div className="flex justify-center mb-8">
      <div className="glass-card rounded-2xl p-2 flex gap-2">
        <button
          onClick={() => onTabChange('individual')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
            activeTab === 'individual'
              ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-lg'
              : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800/50'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Bireysel Çözüm</span>
        </button>
        
        <button
          onClick={() => onTabChange('enterprise')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
            activeTab === 'enterprise'
              ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-lg'
              : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800/50'
          }`}
        >
          <Building2 className="w-5 h-5" />
          <span>Kurumsal Çözüm</span>
        </button>
      </div>
    </div>
  );
}

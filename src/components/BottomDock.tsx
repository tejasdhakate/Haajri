import React from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck2, Users, Wallet, SlidersHorizontal, LucideIcon } from 'lucide-react';
import { TabId } from '../types';

interface BottomDockProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  unmarkedCount?: number;
}

const ITEMS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Haajri', icon: CalendarCheck2 },
  { id: 'workers', label: 'Workers', icon: Users },
  { id: 'hisaab', label: 'Hisaab', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
];

export const BottomDock: React.FC<BottomDockProps> = ({ activeTab, onChange, unmarkedCount = 0 }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-4 pb-5 pt-2 pointer-events-none safe-pb">
      <nav aria-label="Primary Navigation" className="dock-surface pointer-events-auto flex items-center gap-1 rounded-full p-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              whileTap={{ scale: 0.94 }}
              className="relative flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium tracking-tight transition-colors"
            >
              {isActive && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
                  className="absolute inset-0 rounded-full bg-amber-500/15 border border-amber-500/25 shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)]"
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icon
                  strokeWidth={isActive ? 1.9 : 1.5}
                  className={`h-[18px] w-[18px] ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--text-secondary)]'}`}
                />
                <span className={`hidden sm:inline ${isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-secondary)]'}`}>
                  {item.label}
                </span>
                {item.id === 'today' && unmarkedCount > 0 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-semibold text-zinc-950 tabular">
                    {unmarkedCount}
                  </span>
                )}
              </span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
};

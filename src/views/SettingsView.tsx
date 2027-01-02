import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Building2, LogOut, IndianRupee } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings, onLogout }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
    <div className="bento-card rounded-[24px] p-5 space-y-3">
      <h3 className="text-sm font-semibold">Appearance</h3>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => onUpdateSettings({ theme: 'dark' })} className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-semibold ${settings.theme === 'dark' ? 'border-amber-500/50 bg-amber-500/15 text-amber-400' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'}`}><Moon className="h-4 w-4" /> Dark</button>
        <button type="button" onClick={() => onUpdateSettings({ theme: 'light' })} className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-semibold ${settings.theme === 'light' ? 'border-amber-500/50 bg-amber-500/15 text-amber-700' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'}`}><Sun className="h-4 w-4" /> Light</button>
      </div>
    </div>
    <div className="bento-card rounded-[24px] p-5 space-y-3">
      <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-amber-500" /><h3 className="text-sm font-semibold">Company / Site</h3></div>
      <input type="text" value={settings.siteName} onChange={(e) => onUpdateSettings({ siteName: e.target.value })} placeholder="Company / Site Name" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
      <div className="grid grid-cols-2 gap-3">
        <select value={settings.shiftHours} onChange={(e) => onUpdateSettings({ shiftHours: Number(e.target.value) })} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm">
          <option value={8}>8 hrs shift</option><option value={9}>9 hrs shift</option><option value={10}>10 hrs shift</option><option value={12}>12 hrs shift</option>
        </select>
        <select value={settings.defaultOtMultiplier} onChange={(e) => onUpdateSettings({ defaultOtMultiplier: Number(e.target.value) })} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm">
          <option value={1}>OT 1×</option><option value={1.5}>OT 1.5×</option><option value={2}>OT 2×</option>
        </select>
      </div>
      <div>
        <label className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
          <IndianRupee className="h-3 w-3" />
          Fix OT Amount (₹)
        </label>
        <input
          type="text"
          inputMode="numeric"
          placeholder="0 (optional — e.g. 250)"
          value={(settings.defaultOtFixedAmount || 0) > 0 ? String(settings.defaultOtFixedAmount) : ''}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1');
            onUpdateSettings({ defaultOtFixedAmount: cleaned ? Number(cleaned) : 0 });
          }}
          className="mt-1.5 w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm font-semibold tabular placeholder:text-[var(--text-tertiary)]"
        />
        <p className="mt-1 text-[11px] text-[var(--text-tertiary)]">
          Agar set karoge to naye OT entry mein yeh fixed ₹ amount default aayega.
        </p>
      </div>
    </div>
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={onLogout}
      className="w-full bento-card flex h-12 items-center justify-center gap-2 rounded-[22px] text-sm font-semibold"
    >
      <LogOut className="h-4 w-4 text-amber-500" />
      Sign Out
    </motion.button>
  </motion.div>
);

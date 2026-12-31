import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, RotateCcw, Download, Building2, LogOut } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings, onExportBackup, onResetDemo, onLogout }) => (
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
      <input type="text" value={settings.siteName} onChange={(e) => onUpdateSettings({ siteName: e.target.value })} className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
      <div className="grid grid-cols-2 gap-3">
        <select value={settings.shiftHours} onChange={(e) => onUpdateSettings({ shiftHours: Number(e.target.value) })} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm">
          <option value={8}>8 hrs shift</option><option value={9}>9 hrs shift</option><option value={10}>10 hrs shift</option><option value={12}>12 hrs shift</option>
        </select>
        <select value={settings.defaultOtMultiplier} onChange={(e) => onUpdateSettings({ defaultOtMultiplier: Number(e.target.value) })} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm">
          <option value={1}>OT 1×</option><option value={1.5}>OT 1.5×</option><option value={2}>OT 2×</option>
        </select>
      </div>
    </div>
    <div className="bento-card rounded-[24px] p-5 space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onExportBackup} className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-xs font-semibold"><Download className="h-4 w-4" /> JSON Backup</button>
        <button type="button" onClick={onResetDemo} className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 text-xs font-semibold text-rose-500"><RotateCcw className="h-4 w-4" /> Reset</button>
      </div>
      <button type="button" onClick={onLogout} className="w-full flex h-11 items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-xs font-semibold"><LogOut className="h-4 w-4 text-amber-500" /> Sign Out</button>
    </div>
  </motion.div>
);

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus } from 'lucide-react';
import { Drawer } from './Drawer';
import { Worker } from '../types';
import { toDateKey } from '../utils/calc';

interface AddWorkerDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultOtMultiplier: number;
  onAdd: (worker: Worker) => void;
}

export const AddWorkerDrawer: React.FC<AddWorkerDrawerProps> = ({ open, onClose, defaultOtMultiplier, onAdd }) => {
  const [name, setName] = useState('');
  const [trade, setTrade] = useState('Helper (Beldar)');
  const [phone, setPhone] = useState('');
  const [site, setSite] = useState('Block A — Civil');
  const [dailyWage, setDailyWage] = useState(650);
  const [otMult, setOtMult] = useState(defaultOtMultiplier);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || dailyWage <= 0) return;
    const todayKey = toDateKey(new Date());
    onAdd({
      id: `w-${Date.now()}`,
      name: name.trim(),
      trade: trade.trim() || 'Worker',
      phone: phone.trim() || '—',
      site: site.trim() || 'Main Site',
      dailyWage: Math.round(dailyWage),
      defaultOtMultiplier: otMult,
      active: true,
      joinedDate: todayKey,
      wageHistory: [{ effectiveDate: todayKey, rate: Math.round(dailyWage), note: 'Starting roji' }],
      accentHue: 'from-amber-500/25 to-zinc-700/15',
    });
    setName('');
    setPhone('');
    onClose();
  };

  return (
    <Drawer open={open} onClose={onClose} title="Add New Worker" subtitle="Enter worker details and daily roji">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3 text-sm" />
        <input type="text" value={trade} onChange={(e) => setTrade(e.target.value)} placeholder="Trade (Mason, Helper...)" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
        <div className="grid grid-cols-2 gap-3">
          <input type="text" required inputMode="numeric" value={dailyWage > 0 ? String(dailyWage) : ''} onChange={(e) => setDailyWage(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)} placeholder="Daily Roji ₹" className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm font-semibold tabular placeholder:text-[var(--text-tertiary)]" />
          <select value={otMult} onChange={(e) => setOtMult(Number(e.target.value))} className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm">
            <option value={1}>OT 1×</option>
            <option value={1.5}>OT 1.5×</option>
            <option value={2}>OT 2×</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
          <input type="text" value={site} onChange={(e) => setSite(e.target.value)} placeholder="Site" className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
        </div>
        <motion.button type="submit" whileTap={{ scale: 0.97 }} className="w-full h-12 flex items-center justify-center gap-2 rounded-2xl bg-amber-500 text-sm font-semibold text-zinc-950">
          <UserPlus className="h-4 w-4" /> Add Worker
        </motion.button>
      </form>
    </Drawer>
  );
};

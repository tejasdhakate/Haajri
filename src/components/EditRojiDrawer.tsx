import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Drawer } from './Drawer';
import { Worker } from '../types';
import { formatINR, formatShortDate } from '../utils/calc';

interface EditRojiDrawerProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  shiftHours: number;
  selectedDate: string;
  onUpdateRoji: (workerId: string, newRate: number, scope: 'today_onward' | 'this_month', note?: string) => void;
}

export const EditRojiDrawer: React.FC<EditRojiDrawerProps> = ({ open, onClose, worker, shiftHours, selectedDate, onUpdateRoji }) => {
  const [rate, setRate] = useState(0);
  const [scope, setScope] = useState<'today_onward' | 'this_month'>('today_onward');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!worker || !open) return;
    setRate(worker.dailyWage);
    setScope('today_onward');
    setNote('');
  }, [worker, open]);

  if (!worker) return null;

  return (
    <Drawer open={open} onClose={onClose} title="Edit Daily Roji" subtitle={`${worker.name} · ${worker.trade}`}>
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[var(--text-tertiary)]">New Roji / Day (Current: {formatINR(worker.dailyWage)})</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl text-[var(--text-tertiary)]">₹</span>
            <input type="text" inputMode="numeric" placeholder="0" value={rate > 0 ? String(rate) : ''} onChange={(e) => setRate(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)} className="w-full bg-transparent text-4xl font-semibold tabular placeholder:text-[var(--text-tertiary)] focus:outline-none" />
          </div>
          <div className="mt-3 flex gap-1.5">
            {[-50, -20, 20, 50, 100].map((d) => (
              <button key={d} type="button" onClick={() => setRate((p) => Math.max(50, p + d))} className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] py-1.5 text-[11px] font-medium tabular">{d > 0 ? `+${d}` : d}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
            <p className="text-[10px] text-[var(--text-tertiary)]">Hourly ({shiftHours}h)</p>
            <p className="text-base font-semibold tabular">{formatINR(shiftHours > 0 ? rate / shiftHours : 0)}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
            <p className="text-[10px] text-[var(--text-tertiary)]">26-Day Est.</p>
            <p className="text-base font-semibold tabular">{formatINR(rate * 26)}</p>
          </div>
        </div>
        <div className="space-y-2">
          <button type="button" onClick={() => setScope('today_onward')} className={`w-full rounded-2xl border p-3 text-left text-xs ${scope === 'today_onward' ? 'border-amber-500/50 bg-amber-500/10' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'}`}>
            <p className="font-semibold">From {formatShortDate(selectedDate)} onward</p>
            <p className="text-[var(--text-secondary)]">Keeps older records unchanged</p>
          </button>
          <button type="button" onClick={() => setScope('this_month')} className={`w-full rounded-2xl border p-3 text-left text-xs ${scope === 'this_month' ? 'border-amber-500/50 bg-amber-500/10' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'}`}>
            <p className="font-semibold">Apply to full month ({selectedDate.slice(0, 7)})</p>
          </button>
        </div>
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason note (optional)" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => { if (rate > 0) { onUpdateRoji(worker.id, Math.round(rate), scope, note.trim() || undefined); onClose(); } }} className="w-full h-12 flex items-center justify-center gap-2 rounded-2xl bg-amber-500 text-sm font-semibold text-zinc-950">
          <span>Update Roji to {formatINR(rate)}</span><ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </Drawer>
  );
};

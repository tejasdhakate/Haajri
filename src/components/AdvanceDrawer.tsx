import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { IndianRupee } from 'lucide-react';
import { Drawer } from './Drawer';
import { Worker } from '../types';
import { formatINR } from '../utils/calc';

interface AdvanceDrawerProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  selectedDate: string;
  onAddAdvance: (workerId: string, amount: number, date: string, note?: string) => void;
}

export const AdvanceDrawer: React.FC<AdvanceDrawerProps> = ({ open, onClose, worker, selectedDate, onAddAdvance }) => {
  const [amount, setAmount] = useState(1000);
  const [note, setNote] = useState('Kharchi advance');
  if (!worker) return null;

  return (
    <Drawer open={open} onClose={onClose} title="Record Advance (Kharchi)" subtitle={worker.name}>
      <form onSubmit={(e) => { e.preventDefault(); if (amount > 0) { onAddAdvance(worker.id, Math.round(amount), selectedDate, note.trim() || undefined); onClose(); } }} className="space-y-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4">
          <div className="flex items-baseline gap-2">
            <IndianRupee className="h-5 w-5 text-[var(--text-tertiary)]" />
            <input type="text" required inputMode="numeric" placeholder="0" value={amount > 0 ? String(amount) : ''} onChange={(e) => setAmount(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)} className="w-full bg-transparent text-3xl font-semibold tabular placeholder:text-[var(--text-tertiary)] focus:outline-none" />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[500, 1000, 1500, 2000, 3000].map((p) => (
              <button key={p} type="button" onClick={() => setAmount(p)} className={`rounded-full border px-3 py-1 text-xs tabular ${amount === p ? 'border-amber-500/50 bg-amber-500/15 text-amber-500' : 'border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--text-secondary)]'}`}>{formatINR(p)}</button>
            ))}
          </div>
        </div>
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />
        <motion.button type="submit" whileTap={{ scale: 0.97 }} className="w-full h-12 rounded-2xl bg-amber-500 text-sm font-semibold text-zinc-950">Save Advance {formatINR(amount)}</motion.button>
      </form>
    </Drawer>
  );
};

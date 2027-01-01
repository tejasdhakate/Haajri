import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Clock3, IndianRupee, Trash2 } from 'lucide-react';
import { Drawer } from './Drawer';
import { AttendanceRecord, OtMode, Worker } from '../types';
import { formatINR, formatShortDate } from '../utils/calc';

interface OtDrawerProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  dateKey: string;
  record: AttendanceRecord | undefined;
  shiftHours: number;
  onSave: (patch: { otHours: number; otMode: OtMode; otMultiplier: number; otFixedAmount: number; note?: string }) => void;
}

export const OtDrawer: React.FC<OtDrawerProps> = ({ open, onClose, worker, dateKey, record, shiftHours, onSave }) => {
  const [otHours, setOtHours] = useState(0);
  const [otMode, setOtMode] = useState<OtMode>('multiplier');
  const [otMultiplier, setOtMultiplier] = useState(1.5);
  const [otFixedAmount, setOtFixedAmount] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!worker || !open) return;
    setOtHours(record?.otHours || 0);
    setOtMode(record?.otMode || 'multiplier');
    setOtMultiplier(record?.otMultiplier || worker.defaultOtMultiplier || 1.5);
    setOtFixedAmount(record?.otFixedAmount || 0);
    setNote(record?.note || '');
  }, [worker, record, open]);

  if (!worker) return null;
  const baseWage = record?.wageAtTime || worker.dailyWage;
  const hourly = shiftHours > 0 ? baseWage / shiftHours : 0;
  const computed = otMode === 'fixed' ? Math.max(0, otFixedAmount) : Math.round(hourly * otHours * otMultiplier);

  return (
    <Drawer open={open} onClose={onClose} title="Overtime (OT)" subtitle={`${worker.name} · ${formatShortDate(dateKey)}`}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 rounded-2xl p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
          {(['multiplier', 'fixed'] as OtMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOtMode(mode)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium ${otMode === mode ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'}`}
            >
              {mode === 'multiplier' ? <><Clock3 className="h-3.5 w-3.5" /> Hourly</> : <><IndianRupee className="h-3.5 w-3.5" /> Fixed ₹</>}
            </button>
          ))}
        </div>

        {otMode === 'multiplier' ? (
          <>
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
              <button type="button" onClick={() => setOtHours((p) => Math.max(0, Math.round((p - 0.5) * 2) / 2))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Minus className="h-4 w-4" /></button>
              <span className="text-2xl font-semibold tabular">{otHours} <span className="text-xs font-normal text-[var(--text-secondary)]">hrs</span></span>
              <button type="button" onClick={() => setOtHours((p) => Math.min(16, Math.round((p + 0.5) * 2) / 2))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 6].map((h) => (
                <button key={h} type="button" onClick={() => setOtHours(h)} className={`flex-1 rounded-xl border py-1.5 text-xs font-medium tabular ${otHours === h ? 'border-amber-500/50 bg-amber-500/15 text-amber-500' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>+{h}h</button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 1.5, 2].map((m) => (
                <button key={m} type="button" onClick={() => setOtMultiplier(m)} className={`rounded-xl border py-2 text-xs font-semibold tabular ${otMultiplier === m ? 'border-amber-500/50 bg-amber-500/15 text-amber-500' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>{m}× · {formatINR(hourly * m)}/h</button>
              ))}
            </div>
          </>
        ) : (
          <input type="text" inputMode="numeric" value={otFixedAmount > 0 ? String(otFixedAmount) : ''} onChange={(e) => setOtFixedAmount(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)} placeholder="Fixed ₹ amount" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3 text-lg font-semibold tabular placeholder:text-[var(--text-tertiary)]" />
        )}

        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />

        <div className="flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
          <span className="text-xs text-[var(--text-secondary)]">OT Payout</span>
          <span className="text-lg font-semibold text-amber-500 tabular">+{formatINR(computed)}</span>
        </div>

        <div className="flex gap-2">
          {(record?.otHours || 0) > 0 && (
            <button type="button" onClick={() => { onSave({ otHours: 0, otMode: 'multiplier', otMultiplier: worker.defaultOtMultiplier, otFixedAmount: 0 }); onClose(); }} className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-500"><Trash2 className="h-4 w-4" /></button>
          )}
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => { onSave({ otHours, otMode, otMultiplier, otFixedAmount: Math.round(otFixedAmount), note: note.trim() || undefined }); onClose(); }} className="flex-1 h-12 rounded-2xl bg-amber-500 text-sm font-semibold text-zinc-950">Save Overtime</motion.button>
        </div>
      </div>
    </Drawer>
  );
};

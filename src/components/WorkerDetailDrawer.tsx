import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, Wallet, FileText } from 'lucide-react';
import { Drawer } from './Drawer';
import { AdvanceEntry, AppSettings, AttendanceData, Worker } from '../types';
import { formatINR, formatMonthLabel, getDaysInMonth, getInitials, getWorkerMonthSummary } from '../utils/calc';

interface WorkerDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  monthKey: string;
  attendance: AttendanceData;
  advances: AdvanceEntry[];
  settings: AppSettings;
  onEditRoji: (w: Worker) => void;
  onEditWorker?: (w: Worker) => void;
  onAddAdvance: (w: Worker) => void;
  onPaymentSlip: (w: Worker) => void;
}

export const WorkerDetailDrawer: React.FC<WorkerDetailDrawerProps> = ({
  open,
  onClose,
  worker,
  monthKey,
  attendance,
  advances,
  settings,
  onEditRoji,
  onEditWorker,
  onAddAdvance,
  onPaymentSlip,
}) => {
  if (!worker) return null;
  const sum = getWorkerMonthSummary(worker, monthKey, attendance, advances, settings);
  const days = getDaysInMonth(monthKey);

  return (
    <Drawer open={open} onClose={onClose} title={worker.name} subtitle={`${worker.trade} · ${formatMonthLabel(monthKey)}`}>
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${worker.accentHue} border border-[var(--border-hairline)] text-xs font-semibold`}>{getInitials(worker.name)}</div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">{worker.site}</p>
              <p className="text-[11px] text-[var(--text-tertiary)] tabular">{worker.phone}</p>
            </div>
          </div>
          <p className="text-base font-semibold tabular">{formatINR(worker.dailyWage)}/d</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5">
            <p className="text-[10px] text-[var(--text-tertiary)]">Days</p>
            <p className="text-lg font-semibold tabular">{sum.effectiveDays}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5">
            <p className="text-[10px] text-[var(--text-tertiary)]">OT (H | D)</p>
            <p className="text-sm font-semibold text-amber-500 tabular leading-tight mt-0.5">{sum.otHours}h | {sum.otDays}d</p>
            {sum.otPay > 0 && <p className="text-[10px] text-amber-400 tabular">+{formatINR(sum.otPay)}</p>}
          </div>
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5">
            <p className="text-[10px] text-[var(--text-tertiary)]">Net</p>
            <p className="text-lg font-semibold tabular">{formatINR(sum.netPay)}</p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const rec = attendance[d]?.[worker.id];
            const n = Number(d.slice(8, 10));
            const cls =
              rec?.status === 'present'
                ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30 font-semibold'
                : rec?.status === 'half'
                ? 'bg-amber-500/20 text-amber-500 border-amber-500/30 font-semibold'
                : rec?.status === 'holiday'
                ? 'bg-sky-500/20 text-sky-500 border-sky-500/30 font-semibold'
                : rec?.status === 'leave' || rec?.status === 'absent'
                ? 'bg-rose-500/15 text-rose-500 border-rose-500/25'
                : 'bg-[var(--surface-subtle)] text-[var(--text-tertiary)] border-[var(--border-hairline)]';
            return <div key={d} className={`flex h-8 items-center justify-center rounded-xl border text-[11px] tabular ${cls}`}>{n}</div>;
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {onEditWorker && (
            <button type="button" onClick={() => { onClose(); onEditWorker(worker); }} className="flex h-10 items-center justify-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px] font-semibold">
              <Pencil className="h-3.5 w-3.5" /> Worker
            </button>
          )}
          <button type="button" onClick={() => { onClose(); onEditRoji(worker); }} className="flex h-10 items-center justify-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px] font-semibold">
            <Pencil className="h-3.5 w-3.5" /> Roji
          </button>
          <button type="button" onClick={() => { onClose(); onAddAdvance(worker); }} className="flex h-10 items-center justify-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px] font-semibold">
            <Wallet className="h-3.5 w-3.5" /> Kharchi
          </button>
        </div>

        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => { onClose(); onPaymentSlip(worker); }} className="w-full h-11 flex items-center justify-center gap-2 rounded-2xl bg-amber-500 text-xs font-semibold text-zinc-950">
          <FileText className="h-4 w-4" /> Direct Payment Slip (PDF)
        </motion.button>
      </div>
    </Drawer>
  );
};

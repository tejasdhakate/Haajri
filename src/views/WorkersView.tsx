import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Pencil, UserPlus, Search, FileText } from 'lucide-react';
import { AdvanceEntry, AppSettings, AttendanceData, Worker } from '../types';
import { formatINR, getInitials, getWorkerMonthSummary } from '../utils/calc';

interface WorkersViewProps {
  workers: Worker[];
  attendance: AttendanceData;
  advances: AdvanceEntry[];
  monthKey: string;
  settings: AppSettings;
  onEditRoji: (w: Worker) => void;
  onEditWorker?: (w: Worker) => void;
  onOpenDetail: (w: Worker) => void;
  onPaymentSlip: (w: Worker) => void;
  onOpenAddWorker: () => void;
}

export const WorkersView: React.FC<WorkersViewProps> = ({
  workers,
  attendance,
  advances,
  monthKey,
  settings,
  onEditRoji,
  onEditWorker,
  onOpenDetail,
  onPaymentSlip,
  onOpenAddWorker,
}) => {
  const [search, setSearch] = useState('');
  const filtered = workers.filter(
    (w) => !search.trim() || w.name.toLowerCase().includes(search.toLowerCase()) || w.trade.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search workers..." className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] pl-10 pr-4 py-2.5 text-sm" />
        </div>
        <button type="button" onClick={onOpenAddWorker} className="inline-flex h-[42px] items-center gap-1.5 rounded-2xl bg-amber-500 px-4 text-xs font-semibold text-zinc-950">
          <UserPlus className="h-4 w-4" /> Add
        </button>
      </div>

      <div className="space-y-2.5">
        {filtered.map((w) => {
          const sum = getWorkerMonthSummary(w, monthKey, attendance, advances, settings);
          return (
            <div key={w.id} className="bento-card rounded-[24px] p-4 flex items-center justify-between gap-2.5">
              <button type="button" onClick={() => onOpenDetail(w)} className="flex items-center gap-3 min-w-0 flex-1 text-left">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${w.accentHue} border border-[var(--border-hairline)] text-xs font-semibold`}>{getInitials(w.name)}</div>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{w.name}</p>
                  <p className="truncate text-xs text-[var(--text-secondary)] tabular">{w.trade} · {sum.effectiveDays}d · {formatINR(w.dailyWage)}/d</p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => (onEditWorker ? onEditWorker(w) : onEditRoji(w))} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)]" title="Edit Worker">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => onPaymentSlip(w)} className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 text-[11px] font-semibold text-amber-500" title="Payment Slip PDF">
                  <FileText className="h-3.5 w-3.5" /> Slip
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, FileDown, FileText, ChevronDown, Wallet } from 'lucide-react';
import { AdvanceEntry, AppSettings, AttendanceData, Worker } from '../types';
import { formatINR, formatMonthLabel, formatOtDays, getInitials, getOtDays, getWorkerMonthSummary, shiftMonth } from '../utils/calc';

interface HisaabViewProps {
  workers: Worker[];
  attendance: AttendanceData;
  advances: AdvanceEntry[];
  monthKey: string;
  settings: AppSettings;
  onChangeMonth: (next: string) => void;
  onAddAdvance: (w: Worker) => void;
  onExportCompanyPdf: () => void;
  onPaymentSlip: (w: Worker) => void;
}

export const HisaabView: React.FC<HisaabViewProps> = ({
  workers,
  attendance,
  advances,
  monthKey,
  settings,
  onChangeMonth,
  onAddAdvance,
  onExportCompanyPdf,
  onPaymentSlip,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const rows = useMemo(
    () => workers.map((w) => ({ worker: w, sum: getWorkerMonthSummary(w, monthKey, attendance, advances, settings) })),
    [workers, monthKey, attendance, advances, settings]
  );

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, r) => ({
          base: acc.base + r.sum.basePay,
          ot: acc.ot + r.sum.otPay,
          otHrs: acc.otHrs + r.sum.otHours,
          adv: acc.adv + r.sum.advanceTotal,
          gross: acc.gross + r.sum.grossPay,
          net: acc.net + r.sum.netPay,
        }),
        { base: 0, ot: 0, otHrs: 0, adv: 0, gross: 0, net: 0 }
      ),
    [rows]
  );

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => onChangeMonth(shiftMonth(monthKey, -1))} className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[130px] text-center text-sm font-semibold">{formatMonthLabel(monthKey)}</span>
          <button type="button" onClick={() => onChangeMonth(shiftMonth(monthKey, 1))} className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]"><ChevronRight className="h-4 w-4" /></button>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onExportCompanyPdf}
          className="inline-flex h-9 items-center gap-1.5 rounded-2xl bg-amber-500 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
        >
          <FileDown className="h-3.5 w-3.5" />
          PDF Report
        </motion.button>
      </div>

      <div className="grid grid-cols-12 gap-3">
        <div className="bento-card col-span-12 sm:col-span-6 relative overflow-hidden rounded-[26px] p-5">
          <div className="pointer-events-none absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-amber-500/15 blur-3xl" />
          <p className="text-[11px] uppercase tracking-wider text-[var(--text-tertiary)]">Net Payable Balance</p>
          <p className="mt-2 text-[34px] leading-none font-semibold tracking-display tabular">{formatINR(totals.net)}</p>
          <p className="mt-2.5 text-xs text-[var(--text-secondary)] tabular">Gross {formatINR(totals.gross)} − Adv {formatINR(totals.adv)}</p>
        </div>

        <div className="col-span-12 sm:col-span-6 grid grid-cols-2 gap-3">
          <div className="bento-card rounded-[22px] p-4"><span className="text-[11px] text-[var(--text-tertiary)]">Base Wages</span><p className="mt-1.5 text-xl font-semibold tabular">{formatINR(totals.base)}</p></div>
          <div className="bento-card rounded-[22px] p-3.5 flex flex-col justify-between">
            <span className="text-[11px] text-[var(--text-tertiary)]">OT ({totals.otHrs}h · {getOtDays(totals.otHrs, settings.shiftHours)}d)</span>
            <p className="mt-1.5 text-xl font-semibold text-amber-500 tabular">+{formatINR(totals.ot)}</p>
          </div>
          <div className="bento-card col-span-2 rounded-[22px] p-4 flex items-center justify-between">
            <div><span className="text-[11px] text-[var(--text-tertiary)]">Total Advances (Kharchi)</span><p className="text-lg font-semibold text-rose-500 tabular">−{formatINR(totals.adv)}</p></div>
            <Wallet className="h-5 w-5 text-[var(--text-tertiary)]" />
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {rows.map(({ worker, sum }) => {
          const isOpen = expandedId === worker.id;
          return (
            <div key={worker.id} className="bento-card rounded-[24px] overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-2.5">
                <button type="button" onClick={() => setExpandedId(isOpen ? null : worker.id)} className="flex items-center gap-3 min-w-0 flex-1 text-left">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${worker.accentHue} border border-[var(--border-hairline)] text-xs font-semibold`}>{getInitials(worker.name)}</div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{worker.name}</p>
                    <p className="truncate text-xs text-[var(--text-secondary)] tabular">{sum.effectiveDays}d · {sum.otHours}h ({formatOtDays(sum.otHours, settings.shiftHours)}) OT · <span className="font-semibold text-[var(--text-primary)]">{formatINR(sum.netPay)}</span></p>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onPaymentSlip(worker)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 text-[11px] font-semibold text-amber-500"
                    title="Direct Payment Slip PDF"
                  >
                    <FileText className="h-3.5 w-3.5" /> Slip
                  </motion.button>
                  <button type="button" onClick={() => setExpandedId(isOpen ? null : worker.id)} className="p-1 text-[var(--text-tertiary)]">
                    <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40">
                    <div className="p-4 space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <div><p className="text-[var(--text-tertiary)]">Attendance</p><p className="font-semibold tabular">{sum.present}P · {sum.half}H · {sum.leave}L · {sum.holiday}Hol</p></div>
                        <div><p className="text-[var(--text-tertiary)]">Base Pay</p><p className="font-semibold tabular">{formatINR(sum.basePay)}</p></div>
                        <div><p className="text-[var(--text-tertiary)]">OT Pay</p><p className="font-semibold text-amber-500 tabular">+{formatINR(sum.otPay)}</p></div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[var(--text-secondary)] tabular">Advance deducted: {formatINR(sum.advanceTotal)}</span>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => onAddAdvance(worker)} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-1.5 font-semibold">+ Kharchi</button>
                          <button type="button" onClick={() => onPaymentSlip(worker)} className="rounded-xl bg-amber-500 px-3 py-1.5 font-semibold text-zinc-950">Payment Slip</button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

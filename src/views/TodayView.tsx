import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Clock3, CheckCheck, Search, Pencil, UserPlus } from 'lucide-react';
import { AppSettings, AttendanceData, AttendanceStatus, Worker } from '../types';
import { addDays, formatINR, formatShortDate, getDayTotal, getInitials, getOtAmount, getOtDays, parseDateKey, toDateKey } from '../utils/calc';

interface TodayViewProps {
  workers: Worker[];
  attendance: AttendanceData;
  selectedDate: string;
  settings: AppSettings;
  onSelectDate: (d: string) => void;
  onMarkStatus: (workerId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: () => void;
  onOpenOt: (w: Worker) => void;
  onEditRoji: (w: Worker) => void;
  onOpenDetail: (w: Worker) => void;
  onOpenAddWorker: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  workers,
  attendance,
  selectedDate,
  settings,
  onSelectDate,
  onMarkStatus,
  onMarkAllPresent,
  onOpenOt,
  onEditRoji,
  onOpenDetail,
  onOpenAddWorker,
}) => {
  const [search, setSearch] = useState('');
  const todayKey = toDateKey(new Date());
  const dayRecords = attendance[selectedDate] || {};
  const activeWorkers = useMemo(() => workers.filter((w) => w.active), [workers]);
  const weekStrip = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(selectedDate, i - 3)), [selectedDate]);

  const stats = useMemo(() => {
    let present = 0, half = 0, leave = 0, holiday = 0, unmarked = 0, otHours = 0, otPay = 0, basePay = 0;
    activeWorkers.forEach((w) => {
      const rec = dayRecords[w.id];
      if (!rec) { unmarked++; return; }
      if (rec.status === 'present') present++;
      else if (rec.status === 'half') half++;
      else if (rec.status === 'holiday') holiday++;
      else leave++;
      const total = getDayTotal(rec, w.dailyWage, settings.shiftHours);
      const ot = getOtAmount(rec, w.dailyWage, settings.shiftHours);
      otPay += ot;
      basePay += total - ot;
      otHours += Number(rec.otHours) || 0;
    });
    const marked = activeWorkers.length - unmarked;
    const otDays = getOtDays(otHours, settings.shiftHours);
    return { present, half, leave, holiday, absent: leave, unmarked, otHours, otDays, otPay, basePay, totalPay: basePay + otPay, marked, pct: activeWorkers.length ? Math.round((marked / activeWorkers.length) * 100) : 0 };
  }, [activeWorkers, dayRecords, settings.shiftHours]);

  const filtered = useMemo(
    () => activeWorkers.filter((w) => !search.trim() || w.name.toLowerCase().includes(search.toLowerCase()) || w.trade.toLowerCase().includes(search.toLowerCase())),
    [activeWorkers, search]
  );

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="grid grid-cols-12 gap-3">
        <div className="bento-card col-span-12 sm:col-span-7 relative overflow-hidden rounded-[26px] p-5">
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-tertiary)]">
                {selectedDate === todayKey ? "Today's Payable" : `Payable · ${formatShortDate(selectedDate)}`}
              </p>
              <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                <h2 className="text-[34px] leading-none font-semibold tracking-display tabular">{formatINR(stats.totalPay)}</h2>
                {stats.otPay > 0 && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500 tabular">+{formatINR(stats.otPay)} OT</span>}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold tabular">{stats.pct}%</p>
              <p className="text-[10px] text-[var(--text-tertiary)] tabular">{stats.marked}/{activeWorkers.length}</p>
            </div>
          </div>
          <div className="mt-4 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <motion.div animate={{ width: `${stats.pct}%` }} className="h-full rounded-full bg-amber-500" />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="tabular">Base {formatINR(stats.basePay)}</span>
            <button type="button" onClick={onMarkAllPresent} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
              <CheckCheck className="h-3.5 w-3.5 text-emerald-500" /> Mark All Present
            </button>
          </div>
        </div>

        <div className="col-span-12 sm:col-span-5 grid grid-cols-2 gap-3">
          <div className="bento-card rounded-[22px] p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[var(--text-tertiary)]">Present</span>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular">{stats.present}</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
          </div>
          <div className="bento-card rounded-[22px] p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-tertiary)]">Overtime</span>
              {stats.otPay > 0 ? (
                <span className="text-[10px] font-semibold text-amber-500 tabular">+{formatINR(stats.otPay)}</span>
              ) : (
                <Clock3 className="h-3.5 w-3.5 text-amber-500" />
              )}
            </div>
            <div className="mt-1.5 grid grid-cols-2 items-end gap-2">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-[var(--text-tertiary)]">Hours</p>
                <p className="text-lg leading-tight font-semibold text-amber-500 tabular">{stats.otHours}h</p>
              </div>
              <div className="border-l border-[var(--border-hairline)] pl-2">
                <p className="text-[9px] uppercase tracking-wider text-[var(--text-tertiary)]">Days</p>
                <p className="text-lg leading-tight font-semibold tabular">{stats.otDays}d</p>
              </div>
            </div>
          </div>
          <div className="bento-card rounded-[22px] p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[var(--text-tertiary)]">Half Day</span>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular">{stats.half}</span>
              <span className="h-2 w-2 rounded-full bg-amber-500" />
            </div>
          </div>
          <div className="bento-card rounded-[22px] p-4 flex flex-col justify-between">
            <span className="text-[11px] text-[var(--text-tertiary)]">Leave / Hol</span>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular">{stats.leave}<span className="text-sm font-medium text-sky-500">/{stats.holiday}</span></span>
              <span className="h-2 w-2 rounded-full bg-rose-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onSelectDate(addDays(selectedDate, -1))} className="flex h-10 w-9 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]"><ChevronLeft className="h-4 w-4" /></button>
        <div className="flex flex-1 gap-1.5 overflow-x-auto no-scrollbar">
          {weekStrip.map((dKey) => {
            const dt = parseDateKey(dKey);
            const active = dKey === selectedDate;
            return (
              <button key={dKey} type="button" onClick={() => onSelectDate(dKey)} className={`flex-1 min-w-[44px] rounded-2xl py-2 text-center transition-colors ${active ? 'bg-[var(--text-primary)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'}`}>
                <p className="text-[10px] opacity-75">{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                <p className="text-sm font-semibold tabular">{dt.getDate()}</p>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => onSelectDate(addDays(selectedDate, 1))} className="flex h-10 w-9 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]"><ChevronRight className="h-4 w-4" /></button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search worker or trade..." className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] pl-10 pr-4 py-2.5 text-sm" />
        </div>
        <button type="button" onClick={onOpenAddWorker} className="flex h-[42px] w-[42px] items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]"><UserPlus className="h-4 w-4" /></button>
      </div>

      <div className="space-y-2.5">
        <AnimatePresence mode="popLayout">
          {filtered.map((worker) => {
            const rec = dayRecords[worker.id];
            const otAmt = getOtAmount(rec, worker.dailyWage, settings.shiftHours);
            const total = getDayTotal(rec, worker.dailyWage, settings.shiftHours);
            return (
              <motion.div key={worker.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="bento-card rounded-[24px] p-4">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => onOpenDetail(worker)} className="flex items-center gap-3 text-left min-w-0">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${worker.accentHue} border border-[var(--border-hairline)] text-xs font-semibold`}>{getInitials(worker.name)}</div>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold">{worker.name}</p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">{worker.trade}</p>
                    </div>
                  </button>
                  <div className="text-right shrink-0">
                    <p className="text-base font-semibold tabular">{rec ? formatINR(total) : '—'}</p>
                    <button type="button" onClick={() => onEditRoji(worker)} className="inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)] hover:text-amber-500 tabular">
                      {formatINR(rec?.wageAtTime || worker.dailyWage)}/d <Pencil className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['present', 'half', 'leave', 'holiday'] as AttendanceStatus[]).map((s) => {
                      const active = rec?.status === s || (s === 'leave' && rec?.status === 'absent');
                      const cls =
                        s === 'present'
                          ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-500'
                          : s === 'half'
                          ? 'bg-amber-500/20 border-amber-500/45 text-amber-500'
                          : s === 'holiday'
                          ? 'bg-sky-500/20 border-sky-500/45 text-sky-500'
                          : 'bg-rose-500/20 border-rose-500/45 text-rose-500';
                      const label = s === 'present' ? 'P' : s === 'half' ? 'H' : s === 'holiday' ? 'Hol' : 'L';
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onMarkStatus(worker.id, s)}
                          aria-label={s}
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[10.5px] font-semibold transition-colors ${
                            active
                              ? cls
                              : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenOt(worker)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold tabular transition-colors ${
                      otAmt > 0
                        ? 'border-amber-500/45 bg-amber-500/15 text-amber-500'
                        : rec?.status === 'holiday' && (rec.holidayPay || 0) > 0
                        ? 'border-sky-500/45 bg-sky-500/15 text-sky-400'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Clock3 className="h-3.5 w-3.5 shrink-0" />
                    {otAmt > 0 && (rec?.otHours || 0) > 0
                      ? `${rec?.otHours}h · +${formatINR(otAmt)}`
                      : otAmt > 0
                      ? `OT +${formatINR(otAmt)}`
                      : rec?.status === 'holiday'
                      ? 'Edit Hol/OT'
                      : '+ OT'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

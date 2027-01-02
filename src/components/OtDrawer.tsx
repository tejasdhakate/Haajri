import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Clock3, IndianRupee, Trash2, Sun, CalendarDays } from 'lucide-react';
import { Drawer } from './Drawer';
import { AttendanceRecord, OtMode, Worker } from '../types';
import { formatINR, formatOtDays, formatShortDate } from '../utils/calc';

type OtUiTab = 'hourly' | 'day' | 'fixed';

interface OtDrawerProps {
  open: boolean;
  onClose: () => void;
  worker: Worker | null;
  dateKey: string;
  record: AttendanceRecord | undefined;
  shiftHours: number;
  defaultOtFixedAmount?: number;
  onSave: (patch: { otHours: number; otMode: OtMode; otMultiplier: number; otFixedAmount: number; holidayPay?: number; note?: string }) => void;
}

export const OtDrawer: React.FC<OtDrawerProps> = ({ open, onClose, worker, dateKey, record, shiftHours, defaultOtFixedAmount = 0, onSave }) => {
  const [otTab, setOtTab] = useState<OtUiTab>('hourly');
  const [otHours, setOtHours] = useState(0);
  const [otDays, setOtDays] = useState(0);
  const [otMultiplier, setOtMultiplier] = useState(1.5);
  const [otFixedAmount, setOtFixedAmount] = useState(0);
  const [holidayPay, setHolidayPay] = useState(0);
  const [note, setNote] = useState('');

  const safeShift = Number(shiftHours) > 0 ? Number(shiftHours) : 8;

  useEffect(() => {
    if (!worker || !open) return;
    const recHours = Number(record?.otHours) || 0;
    setOtHours(recHours);
    setOtDays(recHours > 0 ? Math.round((recHours / safeShift) * 100) / 100 : 0);
    setHolidayPay(Number(record?.holidayPay) || 0);
    if (record) {
      if (record.otMode === 'fixed' && (Number(record.otFixedAmount) || 0) > 0) {
        setOtTab('fixed');
      } else if (recHours > 0 && recHours % (safeShift / 2) === 0 && recHours >= safeShift / 2) {
        setOtTab('day');
      } else {
        setOtTab('hourly');
      }
      setOtMultiplier(Number(record.otMultiplier) || Number(worker.defaultOtMultiplier) || 1.5);
      setOtFixedAmount(Number(record.otFixedAmount) || 0);
    } else if (defaultOtFixedAmount > 0) {
      setOtTab('fixed');
      setOtMultiplier(Number(worker.defaultOtMultiplier) || 1.5);
      setOtFixedAmount(defaultOtFixedAmount);
    } else {
      setOtTab('hourly');
      setOtMultiplier(Number(worker.defaultOtMultiplier) || 1.5);
      setOtFixedAmount(0);
    }
    setNote(record?.note || '');
  }, [worker, record, open, defaultOtFixedAmount, safeShift]);

  if (!worker) return null;
  const isHoliday = record?.status === 'holiday';
  const baseWage = Number(record?.wageAtTime) || Number(worker.dailyWage) || 0;
  const hourly = safeShift > 0 ? baseWage / safeShift : 0;

  const effectiveHours = otTab === 'day' ? Math.round(otDays * safeShift * 100) / 100 : otTab === 'hourly' ? otHours : 0;
  const computed =
    otTab === 'fixed'
      ? Math.max(0, Number(otFixedAmount) || 0)
      : Math.round(hourly * effectiveHours * (Number(otMultiplier) || 1));

  const handleSave = () => {
    const patch =
      otTab === 'fixed'
        ? {
            otHours: 0,
            otMode: 'fixed' as OtMode,
            otMultiplier,
            otFixedAmount: Math.max(0, Math.round(Number(otFixedAmount) || 0)),
            holidayPay: isHoliday ? Math.round(holidayPay) : undefined,
            note: note.trim() || undefined,
          }
        : {
            otHours: Math.max(0, Math.round(effectiveHours * 100) / 100),
            otMode: 'multiplier' as OtMode,
            otMultiplier,
            otFixedAmount: 0,
            holidayPay: isHoliday ? Math.round(holidayPay) : undefined,
            note: note.trim() || undefined,
          };
    onSave(patch);
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isHoliday ? 'Holiday Roji & OT' : 'Overtime (OT)'}
      subtitle={`${worker.name} · ${formatShortDate(dateKey)}`}
    >
      <div className="space-y-4">
        {isHoliday && (
          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                <Sun className="h-3.5 w-3.5" /> Holiday Roji (₹)
              </span>
              <span className="text-[11px] text-[var(--text-tertiary)] tabular">Full: {formatINR(baseWage)}</span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={holidayPay > 0 ? String(holidayPay) : ''}
              onChange={(e) => setHolidayPay(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)}
              placeholder="0 (unpaid holiday)"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-lg font-semibold tabular placeholder:text-[var(--text-tertiary)]"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => setHolidayPay(0)} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] py-1.5 text-xs font-semibold tabular">₹0</button>
              <button type="button" onClick={() => setHolidayPay(Math.round(baseWage * 0.5))} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] py-1.5 text-xs font-semibold tabular">Half ({formatINR(baseWage * 0.5)})</button>
              <button type="button" onClick={() => setHolidayPay(Math.round(baseWage))} className="rounded-xl border border-sky-500/40 bg-sky-500/15 py-1.5 text-xs font-semibold text-sky-400 tabular">Full</button>
            </div>
          </div>
        )}

        {/* 3-Tab Mode Switcher: Hourly | Day | Fixed ₹ */}
        <div className="grid grid-cols-3 rounded-2xl p-1 bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
          {(
            [
              { id: 'hourly', label: 'Hourly', Icon: Clock3 },
              { id: 'day', label: 'Day', Icon: CalendarDays },
              { id: 'fixed', label: 'Fixed ₹', Icon: IndianRupee },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setOtTab(id);
                if (id === 'day' && otDays === 0 && otHours > 0) {
                  setOtDays(Math.round((otHours / safeShift) * 100) / 100);
                } else if (id === 'hourly' && otHours === 0 && otDays > 0) {
                  setOtHours(Math.round(otDays * safeShift * 100) / 100);
                }
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium ${
                otTab === id
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {otTab === 'hourly' && (
          <>
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
              <button type="button" onClick={() => setOtHours((p) => Math.max(0, Math.round((p - 0.5) * 2) / 2))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Minus className="h-4 w-4" /></button>
              <div className="text-center">
                <span className="text-2xl font-semibold tabular">{otHours}h</span>
                <span className="ml-2 text-xs font-semibold text-amber-500 tabular">({formatOtDays(otHours, safeShift)})</span>
              </div>
              <button type="button" onClick={() => setOtHours((p) => Math.min(24, Math.round((p + 0.5) * 2) / 2))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Plus className="h-4 w-4" /></button>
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
        )}

        {otTab === 'day' && (
          <>
            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
              <button type="button" onClick={() => setOtDays((p) => Math.max(0, Math.round((p - 0.5) * 100) / 100))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Minus className="h-4 w-4" /></button>
              <div className="text-center">
                <span className="text-2xl font-semibold tabular">{otDays}d</span>
                <span className="ml-2 text-xs font-semibold text-amber-500 tabular">({Math.round(otDays * safeShift * 10) / 10}h)</span>
              </div>
              <button type="button" onClick={() => setOtDays((p) => Math.min(10, Math.round((p + 0.5) * 100) / 100))} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border-hairline)]"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[0.5, 1, 1.5, 2].map((d) => (
                <button key={d} type="button" onClick={() => setOtDays(d)} className={`rounded-xl border py-2 text-xs font-semibold tabular ${otDays === d ? 'border-amber-500/50 bg-amber-500/15 text-amber-500' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>
                  +{d}d
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 1.5, 2].map((m) => (
                <button key={m} type="button" onClick={() => setOtMultiplier(m)} className={`rounded-xl border py-2 text-xs font-semibold tabular ${otMultiplier === m ? 'border-amber-500/50 bg-amber-500/15 text-amber-500' : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'}`}>{m}× · {formatINR(baseWage * m)}/d</button>
              ))}
            </div>
          </>
        )}

        {otTab === 'fixed' && (
          <input type="text" inputMode="numeric" value={otFixedAmount > 0 ? String(otFixedAmount) : ''} onChange={(e) => setOtFixedAmount(Number(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(\d)/, '$1')) || 0)} placeholder="Fixed ₹ amount (e.g. 300)" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3 text-lg font-semibold tabular placeholder:text-[var(--text-tertiary)]" />
        )}

        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm" />

        <div className="flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
          <span className="text-xs text-[var(--text-secondary)]">
            {isHoliday ? 'Holiday + OT Payout' : 'OT Payout'}
          </span>
          <span className="text-lg font-semibold text-amber-500 tabular">
            +{formatINR(computed + (isHoliday ? Math.max(0, holidayPay) : 0))}
          </span>
        </div>

        <div className="flex gap-2">
          {((record?.otHours || 0) > 0 || (record?.otFixedAmount || 0) > 0) && (
            <button type="button" onClick={() => { onSave({ otHours: 0, otMode: 'multiplier', otMultiplier: worker.defaultOtMultiplier, otFixedAmount: 0, holidayPay: isHoliday ? Math.round(holidayPay) : undefined }); onClose(); }} className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-500"><Trash2 className="h-4 w-4" /></button>
          )}
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleSave} className="flex-1 h-12 rounded-2xl bg-amber-500 text-sm font-semibold text-zinc-950">
            {isHoliday ? 'Save Holiday & OT' : 'Save Overtime'}
          </motion.button>
        </div>
      </div>
    </Drawer>
  );
};

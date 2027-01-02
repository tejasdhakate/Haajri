import { AdvanceEntry, AppSettings, AttendanceData, AttendanceRecord, AttendanceStatus, Worker } from '../types';

export function formatINR(amount: number): string {
  const n = Number(amount);
  const rounded = Number.isFinite(n) ? Math.round(n) : 0;
  return '₹' + rounded.toLocaleString('en-IN');
}

export function isNonWorkingStatus(status: AttendanceStatus | undefined): boolean {
  return status === 'leave' || status === 'holiday' || status === 'absent';
}

export function getOtDays(otHours: number, shiftHours: number): number {
  const h = Number(otHours) || 0;
  const s = Number(shiftHours) || 8;
  if (h <= 0 || s <= 0) return 0;
  return Math.round((h / s) * 100) / 100;
}

export function formatOtDays(otHours: number, shiftHours: number): string {
  const d = getOtDays(otHours, shiftHours);
  if (d === 0) return '0d';
  return `${Number(d.toFixed(2))}d`;
}

export function getStatusLabel(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'Full Day';
    case 'half':
      return 'Half Day';
    case 'holiday':
      return 'Holiday';
    case 'leave':
    case 'absent':
    default:
      return 'Leave';
  }
}

export function getOtAmount(
  record: AttendanceRecord | undefined,
  dailyWage: number,
  shiftHours: number
): number {
  if (!record) return 0;
  if (record.otMode === 'fixed') return Math.max(0, Number(record.otFixedAmount) || 0);
  const hrs = Number(record.otHours) || 0;
  if (hrs <= 0) return 0;
  const baseWage = Number(record.wageAtTime) || Number(dailyWage) || 0;
  const shift = Number(shiftHours) || 8;
  const hourly = shift > 0 ? baseWage / shift : 0;
  return Math.round(hourly * hrs * (Number(record.otMultiplier) || 1));
}

export function getBasePay(record: AttendanceRecord | undefined, fallbackWage: number): number {
  if (!record) return 0;
  const wage = Number(record.wageAtTime) || Number(fallbackWage) || 0;
  if (record.status === 'present') return wage;
  if (record.status === 'half') return Math.round(wage * 0.5);
  if (record.status === 'holiday') return Math.max(0, Number(record.holidayPay) || 0);
  return 0;
}

export function getDayTotal(
  record: AttendanceRecord | undefined,
  dailyWage: number,
  shiftHours: number
): number {
  if (!record) return 0;
  return getBasePay(record, dailyWage) + getOtAmount(record, dailyWage, shiftHours);
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function getDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const total = new Date(y, m, 0).getDate();
  const days: string[] = [];
  for (let d = 1; d <= total; d++) {
    days.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

export function getWorkerRangeSummary(
  worker: Worker,
  startDate: string,
  endDate: string,
  attendance: AttendanceData,
  advances: AdvanceEntry[],
  settings: AppSettings
) {
  const inRange = (d: string) =>
    (!startDate || d >= startDate) && (!endDate || d <= endDate);

  let present = 0;
  let half = 0;
  let leave = 0;
  let holiday = 0;
  let otHours = 0;
  let basePay = 0;
  let otPay = 0;
  const entries: { date: string; record: AttendanceRecord }[] = [];

  Object.entries(attendance)
    .filter(([d]) => inRange(d))
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([dateKey, dayMap]) => {
      const rec = dayMap?.[worker.id];
      if (!rec) return;
      entries.push({ date: dateKey, record: rec });
      if (rec.status === 'present') present++;
      else if (rec.status === 'half') half++;
      else if (rec.status === 'holiday') holiday++;
      else if (rec.status === 'leave' || rec.status === 'absent') leave++;
      basePay += getBasePay(rec, worker.dailyWage);
      otHours += Number(rec.otHours) || 0;
      otPay += getOtAmount(rec, worker.dailyWage, settings.shiftHours);
    });

  const matchedAdvances = advances
    .filter((a) => a && a.workerId === worker.id && inRange(a.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  const advanceTotal = matchedAdvances.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  const grossPay = basePay + otPay;
  const netPay = grossPay - advanceTotal;
  const otDays = getOtDays(otHours, settings.shiftHours);

  return {
    entries,
    matchedAdvances,
    present,
    half,
    leave,
    holiday,
    absent: leave,
    effectiveDays: present + half * 0.5,
    otHours,
    otDays,
    basePay,
    otPay,
    grossPay,
    advanceTotal,
    netPay,
  };
}

export function getWorkerMonthSummary(
  worker: Worker,
  monthKey: string,
  attendance: AttendanceData,
  advances: AdvanceEntry[],
  settings: AppSettings
) {
  const [y, m] = monthKey.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  return getWorkerRangeSummary(
    worker,
    `${monthKey}-01`,
    `${monthKey}-${String(lastDay).padStart(2, '0')}`,
    attendance,
    advances,
    settings
  );
}

import { AdvanceEntry, AppSettings, AttendanceData, AttendanceRecord, Worker } from '../types';

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}

export function getOtAmount(
  record: AttendanceRecord | undefined,
  dailyWage: number,
  shiftHours: number
): number {
  if (!record) return 0;
  if (record.otMode === 'fixed') return Math.max(0, record.otFixedAmount || 0);
  if ((record.otHours || 0) <= 0) return 0;
  const baseWage = record.wageAtTime || dailyWage;
  const hourly = shiftHours > 0 ? baseWage / shiftHours : 0;
  return Math.round(hourly * record.otHours * (record.otMultiplier || 1));
}

export function getBasePay(record: AttendanceRecord | undefined, fallbackWage: number): number {
  if (!record) return 0;
  const wage = record.wageAtTime || fallbackWage;
  if (record.status === 'present') return wage;
  if (record.status === 'half') return Math.round(wage * 0.5);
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
  let absent = 0;
  let otHours = 0;
  let basePay = 0;
  let otPay = 0;
  const entries: { date: string; record: AttendanceRecord }[] = [];

  Object.entries(attendance)
    .filter(([d]) => inRange(d))
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([dateKey, dayMap]) => {
      const rec = dayMap[worker.id];
      if (!rec) return;
      entries.push({ date: dateKey, record: rec });
      if (rec.status === 'present') present++;
      else if (rec.status === 'half') half++;
      else if (rec.status === 'absent') absent++;
      basePay += getBasePay(rec, worker.dailyWage);
      otHours += rec.otHours || 0;
      otPay += getOtAmount(rec, worker.dailyWage, settings.shiftHours);
    });

  const matchedAdvances = advances
    .filter((a) => a.workerId === worker.id && inRange(a.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  const advanceTotal = matchedAdvances.reduce((sum, a) => sum + a.amount, 0);
  const grossPay = basePay + otPay;
  const netPay = grossPay - advanceTotal;

  return {
    entries,
    matchedAdvances,
    present,
    half,
    absent,
    effectiveDays: present + half * 0.5,
    otHours,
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

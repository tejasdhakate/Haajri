export type AttendanceStatus = 'present' | 'half' | 'leave' | 'holiday' | 'absent';
export type OtMode = 'multiplier' | 'fixed';

export interface WageChange {
  effectiveDate: string;
  rate: number;
  note?: string;
}

export interface Worker {
  id: string;
  name: string;
  trade: string;
  phone: string;
  site: string;
  dailyWage: number;
  defaultOtMultiplier: number;
  active: boolean;
  joinedDate: string;
  wageHistory: WageChange[];
  accentHue: string;
}

export interface AttendanceRecord {
  status: AttendanceStatus;
  wageAtTime: number;
  holidayPay?: number;
  otHours: number;
  otMode: OtMode;
  otMultiplier: number;
  otFixedAmount: number;
  note?: string;
}

export interface AdvanceEntry {
  id: string;
  workerId: string;
  date: string;
  amount: number;
  note?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  shiftHours: number;
  defaultOtMultiplier: number;
  defaultOtFixedAmount?: number;
  siteName: string;
  currency: string;
}

export type TabId = 'today' | 'workers' | 'hisaab' | 'settings';
export type AttendanceData = Record<string, Record<string, AttendanceRecord>>;

export interface AppState {
  workers: Worker[];
  attendance: AttendanceData;
  advances: AdvanceEntry[];
  settings: AppSettings;
}

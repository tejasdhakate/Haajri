import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Pencil } from 'lucide-react';
import { AppSettings, AppState, AttendanceStatus, OtMode, TabId, Worker } from './types';
import { buildSeedState } from './data/seed';
import { formatINR, getMonthKey, toDateKey } from './utils/calc';
import { BottomDock } from './components/BottomDock';
import { OtDrawer } from './components/OtDrawer';
import { EditRojiDrawer } from './components/EditRojiDrawer';
import { AddWorkerDrawer } from './components/AddWorkerDrawer';
import { AdvanceDrawer } from './components/AdvanceDrawer';
import { WorkerDetailDrawer } from './components/WorkerDetailDrawer';
import { PdfExportDrawer } from './components/PdfExportDrawer';
import { signOut } from 'firebase/auth';
import { auth, loadUserStateFromCloud, recordUserLoginMeta, saveUserStateToCloud } from './firebase';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen, AuthUser } from './components/AuthScreen';
import { SkeletonView } from './components/SkeletonView';
import { Toast, ToastState } from './components/Toast';
import { TodayView } from './views/TodayView';
import { WorkersView } from './views/WorkersView';
import { HisaabView } from './views/HisaabView';
import { SettingsView } from './views/SettingsView';

const STORAGE_KEY = 'haajri_company_state_v3';
const AUTH_USERS_KEY = 'haajri_company_auth_users_v1';
const AUTH_SESSION_KEY = 'haajri_company_auth_session_v1';

function loadSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function loadInitial(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.workers) && parsed.attendance && parsed.settings) return parsed;
    }
  } catch {
    // ignore
  }
  return buildSeedState();
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitial());
  const [showSplash, setShowSplash] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadSession());
  const [cloudReady, setCloudReady] = useState<boolean>(() => Boolean(loadSession()));
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthKey(toDateKey(new Date())));

  const [otWorker, setOtWorker] = useState<Worker | null>(null);
  const [rojiWorker, setRojiWorker] = useState<Worker | null>(null);
  const [detailWorker, setDetailWorker] = useState<Worker | null>(null);
  const [advanceWorker, setAdvanceWorker] = useState<Worker | null>(null);
  const [addWorkerOpen, setAddWorkerOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);

  // PDF drawer state: open=true with pdfWorker=null => All-Workers Payroll PDF; with pdfWorker=Worker => Direct Payment Slip PDF
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfWorker, setPdfWorker] = useState<Worker | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = (message: string, onUndo?: () => void) => {
    setToast({ message, onUndo });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1650);
    const t = window.setTimeout(() => setLoading(false), 1750);
    return () => { window.clearTimeout(splashTimer); window.clearTimeout(t); };
  }, []);

  const handleAuthenticated = async (user: AuthUser) => {
    setCloudReady(false);
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
    if (user.isFirebase) {
      await recordUserLoginMeta('haajri_company_users', {
        uid: user.id,
        name: user.name,
        identifier: user.identifier,
        role: 'company',
        companyName: user.companyName,
        isNewSignup: user.isNewSignup,
      });
      const cloud = await loadUserStateFromCloud<AppState>('haajri_company_users', user.id);
      if (cloud && Array.isArray(cloud.workers) && cloud.attendance && cloud.settings) {
        setState(cloud);
      } else if (user.companyName) {
        setState((p) => ({ ...p, settings: { ...p.settings, siteName: user.companyName! } }));
      }
    } else if (user.companyName) {
      setState((p) => ({ ...p, settings: { ...p.settings, siteName: user.companyName! } }));
    }
    setCurrentUser(user);
    setCloudReady(true);
    notify(`Welcome, ${user.name}`);
  };

  const handleLogout = async () => {
    if (auth) {
      try { await signOut(auth); } catch {}
    }
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setCloudReady(false);
    setState(buildSeedState());
    setCurrentUser(null);
  };
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    if (currentUser?.isFirebase && cloudReady) {
      const timer = window.setTimeout(() => {
        saveUserStateToCloud('haajri_company_users', currentUser.id, state);
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [state, currentUser, cloudReady]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.settings.theme === 'dark' ? '#09090B' : '#F6F6F7');
  }, [state.settings.theme]);

  const unmarkedCount = useMemo(() => {
    const dayMap = state.attendance[selectedDate] || {};
    return state.workers.filter((w) => w.active && !dayMap[w.id]).length;
  }, [state.workers, state.attendance, selectedDate]);

  const handleMarkStatus = (workerId: string, status: AttendanceStatus) => {
    const w = state.workers.find((x) => x.id === workerId);
    if (!w) return;
    const isLeave = status === 'leave' || status === 'absent';
    setState((prev) => {
      const dayMap = prev.attendance[selectedDate] || {};
      const ex = dayMap[workerId];
      const useFixed = !ex && (prev.settings.defaultOtFixedAmount || 0) > 0;
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [selectedDate]: {
            ...dayMap,
            [workerId]: {
              status,
              wageAtTime: ex?.wageAtTime || w.dailyWage,
              holidayPay: status === 'holiday' ? (ex?.holidayPay ?? 0) : 0,
              otHours: isLeave ? 0 : ex?.otHours || 0,
              otMode: ex?.otMode || (useFixed ? 'fixed' : 'multiplier'),
              otMultiplier: ex?.otMultiplier || w.defaultOtMultiplier,
              otFixedAmount: isLeave ? 0 : ex?.otFixedAmount || 0,
              note: ex?.note,
            },
          },
        },
      };
    });
  };

  const handleMarkAllPresent = () => {
    setState((prev) => {
      const dayMap = { ...(prev.attendance[selectedDate] || {}) };
      prev.workers.forEach((w) => {
        if (w.active && !dayMap[w.id]) {
          dayMap[w.id] = { status: 'present', wageAtTime: w.dailyWage, otHours: 0, otMode: 'multiplier', otMultiplier: w.defaultOtMultiplier, otFixedAmount: 0 };
        }
      });
      return { ...prev, attendance: { ...prev.attendance, [selectedDate]: dayMap } };
    });
    notify('Marked all pending workers Present');
  };

  const handleSaveOt = (patch: { otHours: number; otMode: OtMode; otMultiplier: number; otFixedAmount: number; holidayPay?: number; note?: string }) => {
    if (!otWorker) return;
    const target = otWorker;
    setState((prev) => {
      const dayMap = prev.attendance[selectedDate] || {};
      const ex = dayMap[target.id];
      const nextStatus = ex?.status === 'absent' || ex?.status === 'leave' ? 'present' : ex?.status || 'present';
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [selectedDate]: {
            ...dayMap,
            [target.id]: {
              status: nextStatus,
              wageAtTime: ex?.wageAtTime || target.dailyWage,
              ...patch,
            },
          },
        },
      };
    });
    notify(`Saved for ${target.name}`);
  };

  const handleUpdateRoji = (workerId: string, newRate: number, scope: 'today_onward' | 'this_month', note?: string) => {
    const monthPrefix = selectedDate.slice(0, 7);
    setState((prev) => {
      const nextAtt = { ...prev.attendance };
      Object.keys(nextAtt).forEach((d) => {
        const hit = scope === 'this_month' ? d.startsWith(monthPrefix) : d >= selectedDate;
        if (hit && nextAtt[d]?.[workerId]) nextAtt[d] = { ...nextAtt[d], [workerId]: { ...nextAtt[d][workerId], wageAtTime: newRate } };
      });
      return {
        ...prev,
        workers: prev.workers.map((w) => (w.id === workerId ? { ...w, dailyWage: newRate, wageHistory: [...w.wageHistory, { effectiveDate: selectedDate, rate: newRate, note }] } : w)),
        attendance: nextAtt,
      };
    });
    notify(`Roji updated to ${formatINR(newRate)}/day`);
  };

  const openCompanyPdf = () => { setPdfWorker(null); setPdfOpen(true); };
  const openPaymentSlip = (w: Worker) => { setPdfWorker(w); setPdfOpen(true); };

  const title = activeTab === 'today' ? 'Haajri' : activeTab === 'workers' ? 'Workers' : activeTab === 'hisaab' ? 'Hisaab' : 'Settings';

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="noise-overlay" aria-hidden="true" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-amber-500/[0.06] via-transparent to-transparent" />

      {loading ? <SkeletonView /> : (
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 pt-5 pb-28">
          <header className="mb-5 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.75)]" />
                <h1 className="text-[22px] font-semibold tracking-display">{title}</h1>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-amber-500 transition-colors"
              >
                <span>{state.settings.siteName || 'Company / Site Name set karein'}</span>
                <Pencil className="h-3 w-3 opacity-70" />
              </button>
            </div>
            <button type="button" onClick={() => setState((p) => ({ ...p, settings: { ...p.settings, theme: p.settings.theme === 'dark' ? 'light' : 'dark' } }))} className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface)]">
              {state.settings.theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
          </header>

          <AnimatePresence mode="wait">
            {activeTab === 'today' && (
              <TodayView key="today" workers={state.workers} attendance={state.attendance} selectedDate={selectedDate} settings={state.settings} onSelectDate={(d) => { setSelectedDate(d); setSelectedMonth(getMonthKey(d)); }} onMarkStatus={handleMarkStatus} onMarkAllPresent={handleMarkAllPresent} onOpenOt={setOtWorker} onEditRoji={setRojiWorker} onOpenDetail={setDetailWorker} onOpenAddWorker={() => setAddWorkerOpen(true)} />
            )}
            {activeTab === 'workers' && (
              <WorkersView key="workers" workers={state.workers} attendance={state.attendance} advances={state.advances} monthKey={selectedMonth} settings={state.settings} onEditRoji={setRojiWorker} onEditWorker={(w) => { setEditingWorker(w); setAddWorkerOpen(true); }} onOpenDetail={setDetailWorker} onPaymentSlip={openPaymentSlip} onOpenAddWorker={() => { setEditingWorker(null); setAddWorkerOpen(true); }} />
            )}
            {activeTab === 'hisaab' && (
              <HisaabView key="hisaab" workers={state.workers} attendance={state.attendance} advances={state.advances} monthKey={selectedMonth} settings={state.settings} onChangeMonth={setSelectedMonth} onAddAdvance={setAdvanceWorker} onExportCompanyPdf={openCompanyPdf} onPaymentSlip={openPaymentSlip} />
            )}
            {activeTab === 'settings' && (
              <SettingsView key="settings" settings={state.settings} onUpdateSettings={(patch: Partial<AppSettings>) => setState((p) => ({ ...p, settings: { ...p.settings, ...patch } }))} onExportBackup={() => { const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `haajri-company-backup-${selectedDate}.json`; a.click(); URL.revokeObjectURL(u); notify('Backup downloaded'); }} onResetDemo={() => { const f = buildSeedState(); f.settings.theme = state.settings.theme; setState(f); notify('Sample data restored'); }} onLogout={handleLogout} />
            )}
          </AnimatePresence>
        </div>
      )}

      <BottomDock activeTab={activeTab} onChange={setActiveTab} unmarkedCount={unmarkedCount} />
      <OtDrawer open={Boolean(otWorker)} onClose={() => setOtWorker(null)} worker={otWorker} dateKey={selectedDate} record={otWorker ? state.attendance[selectedDate]?.[otWorker.id] : undefined} shiftHours={state.settings.shiftHours} defaultOtFixedAmount={state.settings.defaultOtFixedAmount || 0} onSave={handleSaveOt} />
      <EditRojiDrawer open={Boolean(rojiWorker)} onClose={() => setRojiWorker(null)} worker={rojiWorker} shiftHours={state.settings.shiftHours} selectedDate={selectedDate} onUpdateRoji={handleUpdateRoji} />
      <AddWorkerDrawer
        open={addWorkerOpen}
        onClose={() => { setAddWorkerOpen(false); setEditingWorker(null); }}
        defaultOtMultiplier={state.settings.defaultOtMultiplier}
        editingWorker={editingWorker}
        onAdd={(w) => { setState((p) => ({ ...p, workers: [...p.workers, w] })); notify(`${w.name} added`); }}
        onUpdate={(updated) => { setState((p) => ({ ...p, workers: p.workers.map((x) => (x.id === updated.id ? updated : x)) })); notify(`${updated.name} updated`); }}
      />
      <AdvanceDrawer open={Boolean(advanceWorker)} onClose={() => setAdvanceWorker(null)} worker={advanceWorker} selectedDate={selectedDate} onAddAdvance={(wid, amt, dt, note) => { setState((p) => ({ ...p, advances: [...p.advances, { id: `adv-${Date.now()}`, workerId: wid, amount: amt, date: dt, note }] })); notify(`Advance ${formatINR(amt)} saved`); }} />
      <WorkerDetailDrawer open={Boolean(detailWorker)} onClose={() => setDetailWorker(null)} worker={detailWorker} monthKey={selectedMonth} attendance={state.attendance} advances={state.advances} settings={state.settings} onEditRoji={setRojiWorker} onEditWorker={(w) => { setEditingWorker(w); setAddWorkerOpen(true); }} onAddAdvance={setAdvanceWorker} onPaymentSlip={openPaymentSlip} />
      <PdfExportDrawer open={pdfOpen} onClose={() => setPdfOpen(false)} worker={pdfWorker} workers={state.workers} attendance={state.attendance} advances={state.advances} settings={state.settings} monthKey={selectedMonth} onNotify={(m) => notify(m)} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {!showSplash && !currentUser && (
        <div className="fixed inset-0 z-[90] overflow-y-auto bg-[var(--bg)]">
          <AuthScreen
            appName="Haajri"
            tagline="Company Attendance, OT & Payroll"
            storageKey={AUTH_USERS_KEY}
            onAuthenticated={handleAuthenticated}
          />
        </div>
      )}

      <AnimatePresence>
        {showSplash && (
          <SplashScreen
            key="splash"
            appName="Haajri"
            tagline="Company Attendance & Payroll"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

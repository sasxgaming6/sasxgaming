import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlarmClock,
  ArrowLeft,
  BellRing,
  Calculator,
  CheckCircle2,
  Coins,
  Gamepad2,
  LogIn,
  LogOut,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Square,
  Trash2,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import {
  CONSOLE_MODELS,
  calculateSessionCost,
  formatSlotRange,
  getHourlyRateForPlayers,
  getTodayDateString,
  type ConsoleLiveStatus,
  type ConsoleModel,
  type PlayStationConsole,
} from '../data/businessContent';
import { auth, googleProvider, OWNER_EMAIL } from '../lib/firebase';
import {
  acknowledgeSessionAlarm,
  addConsoleStation,
  addManualRevenueLog,
  adminCompleteBooking,
  cancelActiveSessionOnly,
  cancelBookingAndReleaseLocks,
  DEFAULT_PROFIT_CONFIG,
  deleteConsoleStation,
  deleteRevenueLog,
  extendActiveSession,
  finishAndLogSession,
  saveProfitConfig,
  seedDefaultConsoles,
  startActiveSession,
  subscribeActiveSessions,
  subscribeBookings,
  subscribeProfitConfig,
  subscribeRevenueLogs,
  updateConsoleStation,
  type ActiveSessionRecord,
  type BookingRecord,
  type ProfitConfig,
  type RevenueLogRecord,
} from '../services/bookingService';
import { playTimerAlarmChime } from '../utils/alarmAudio';

interface AdminPageProps {
  consoles: PlayStationConsole[];
  isSeededInDb: boolean;
  user: User | null;
  isAdminUser: boolean;
  onExitAdmin: () => void;
}

type AdminTab = 'timers' | 'calculator' | 'consoles' | 'profit' | 'bookings';

function formatCountdown(msRemaining: number): string {
  const absSeconds = Math.floor(Math.abs(msRemaining) / 1000);
  const hrs = Math.floor(absSeconds / 3600);
  const mins = Math.floor((absSeconds % 3600) / 60);
  const secs = absSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const prefix = msRemaining < 0 ? '-' : '';
  return `${prefix}${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function AdminPage({
  consoles,
  isSeededInDb,
  user,
  isAdminUser,
  onExitAdmin,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('timers');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Firestore admin data
  const [activeSessions, setActiveSessions] = useState<Record<string, ActiveSessionRecord>>({});
  const [revenueLogs, setRevenueLogs] = useState<RevenueLogRecord[]>([]);
  const [profitConfig, setProfitConfig] = useState<ProfitConfig>(DEFAULT_PROFIT_CONFIG);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  // Per-console typed playing hours & player draft inputs for Timers tab
  const [timerDrafts, setTimerDrafts] = useState<
    Record<string, { hoursText: string; players: number; playerLabel: string; customAmountText: string }>
  >({});

  // Standalone Price Calculator state
  const [calcConsoleId, setCalcConsoleId] = useState<string>(consoles[0]?.id || '');
  const [calcHoursText, setCalcHoursText] = useState<string>('1.5');
  const [calcPlayers, setCalcPlayers] = useState<number>(2);
  const [calcDiscountText, setCalcDiscountText] = useState<string>('0');
  const [calcCustomRateText, setCalcCustomRateText] = useState<string>('');
  const [calcNote, setCalcNote] = useState<string>('Walk-in player');

  // Consoles editor state
  const [consoleDrafts, setConsoleDrafts] = useState<Record<string, PlayStationConsole>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [newConsole, setNewConsole] = useState<{
    name: string;
    model: ConsoleModel;
    displaySpec: string;
    hourlyRateSolo: number;
    hourlyRateDuo: number;
    extraControllerRate: number;
    maxPlayers: number;
    featuredGames: string;
    liveStatus: ConsoleLiveStatus;
  }>({
    name: '',
    model: 'PS4',
    displaySpec: '43" Full HD Display · DualShock Controllers',
    hourlyRateSolo: 80,
    hourlyRateDuo: 120,
    extraControllerRate: 40,
    maxPlayers: 4,
    featuredGames: '',
    liveStatus: 'available',
  });

  // Profit calculator projection state
  const [profitMode, setProfitMode] = useState<'actual' | 'projected'>('actual');
  const [projectedDailyHours, setProjectedDailyHours] = useState<Record<string, number>>({});
  const [expenseDraft, setExpenseDraft] = useState<ProfitConfig>(DEFAULT_PROFIT_CONFIG);

  // 1-second live clock tick for timers & alarms
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync console drafts & timer drafts whenever consoles change
  useEffect(() => {
    const map: Record<string, PlayStationConsole> = {};
    for (const c of consoles) {
      map[c.id] = { ...c };
    }
    setConsoleDrafts(map);

    setTimerDrafts((prev) => {
      const next = { ...prev };
      for (const c of consoles) {
        if (!next[c.id]) {
          next[c.id] = {
            hoursText: '1',
            players: Math.min(c.maxPlayers, c.model === 'Simulator' ? 1 : 2),
            playerLabel: '',
            customAmountText: '',
          };
        }
      }
      return next;
    });

    setProjectedDailyHours((prev) => {
      const next = { ...prev };
      for (const c of consoles) {
        if (next[c.id] === undefined) {
          next[c.id] = 4;
        }
      }
      return next;
    });

    if (!consoles.some((c) => c.id === calcConsoleId) && consoles[0]) {
      setCalcConsoleId(consoles[0].id);
    }
  }, [consoles, calcConsoleId]);

  // Subscribe to Admin Firestore streams when authenticated as owner
  useEffect(() => {
    if (!isAdminUser || !user) return;
    const unsubSessions = subscribeActiveSessions(setActiveSessions, (e) => setErrorNotice(e.message));
    const unsubRevenue = subscribeRevenueLogs(setRevenueLogs, (e) => setErrorNotice(e.message));
    const unsubConfig = subscribeProfitConfig((cfg) => {
      setProfitConfig(cfg);
      setExpenseDraft(cfg);
    }, (e) => setErrorNotice(e.message));
    const unsubBookings = subscribeBookings(user.uid, true, setBookings, (e) => setErrorNotice(e.message));

    return () => {
      unsubSessions();
      unsubRevenue();
      unsubConfig();
      unsubBookings();
    };
  }, [isAdminUser, user]);

  // Trigger audio chime when any active session expires & hasn't been acknowledged
  const expiredUnackedSessions = useMemo(
    () =>
      Object.values(activeSessions).filter(
        (s) => s.endsAtMs <= nowMs && !s.alarmAcknowledged
      ),
    [activeSessions, nowMs]
  );

  useEffect(() => {
    if (!isAdminUser || expiredUnackedSessions.length === 0) return;
    playTimerAlarmChime();
    const repeat = window.setInterval(() => {
      playTimerAlarmChime();
    }, 8000);
    return () => window.clearInterval(repeat);
  }, [isAdminUser, expiredUnackedSessions.length]);

  const clearNotices = () => {
    setStatusNotice(null);
    setErrorNotice(null);
  };

  const handleOwnerLogin = async () => {
    clearNotices();
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleSeedStarter = async () => {
    clearNotices();
    setBusyKey('seed');
    try {
      await seedDefaultConsoles();
      setStatusNotice('Starter inventory saved (1 Racing Simulator, 2 PS4, 1 PS2).');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to initialize consoles.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddConsole = async (e: FormEvent) => {
    e.preventDefault();
    clearNotices();
    if (newConsole.name.trim().length < 2) {
      setErrorNotice('Please enter a console name (e.g., PS5 Station 01).');
      return;
    }
    setBusyKey('add-console');
    try {
      await addConsoleStation({
        ...newConsole,
        sortOrder: consoles.length + 1,
      });
      setStatusNotice(`Added "${newConsole.name.trim()}" to your gaming centre.`);
      setNewConsole((prev) => ({ ...prev, name: '', featuredGames: '' }));
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to add console.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveConsole = async (id: string) => {
    const draft = consoleDrafts[id];
    if (!draft) return;
    clearNotices();
    setBusyKey(`save-${id}`);
    try {
      await updateConsoleStation(draft);
      setStatusNotice(`Updated ${draft.name} pricing and availability.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to update console.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteConsole = async (id: string) => {
    clearNotices();
    setBusyKey(`del-${id}`);
    try {
      await deleteConsoleStation(id);
      setConfirmDeleteId(null);
      setStatusNotice('Console removed from your lineup.');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to delete console.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleStartTimer = async (station: PlayStationConsole) => {
    clearNotices();
    if (!isSeededInDb) {
      setErrorNotice('Please click "Initialize Starter Consoles" first so live timers can save to Firestore.');
      return;
    }
    const draft = timerDrafts[station.id] ?? {
      hoursText: '1',
      players: 1,
      playerLabel: '',
      customAmountText: '',
    };
    const hours = parseFloat(draft.hoursText);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      setErrorNotice(`Enter valid playing hours (0.1 to 24) for ${station.name}.`);
      return;
    }
    const autoCost = calculateSessionCost(station, draft.players, hours);
    const parsedCustom = draft.customAmountText.trim() ? Number(draft.customAmountText) : NaN;
    const finalCost = Number.isFinite(parsedCustom) && parsedCustom >= 0 ? Math.round(parsedCustom) : autoCost;

    setBusyKey(`start-${station.id}`);
    try {
      await startActiveSession({
        station,
        playerLabel: draft.playerLabel,
        players: draft.players,
        playingHours: Number(hours.toFixed(2)),
        calculatedCost: finalCost,
        markConsoleOccupied: true,
      });
      setStatusNotice(`Started ${hours} hr timer on ${station.name} (₹${finalCost}).`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to start session timer.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleExtendTimer = async (session: ActiveSessionRecord, station: PlayStationConsole, addHours: number) => {
    clearNotices();
    const extraCost = calculateSessionCost(station, session.players, addHours);
    setBusyKey(`ext-${session.consoleId}`);
    try {
      await extendActiveSession(session, addHours, extraCost);
      setStatusNotice(`Extended ${station.name} by ${addHours} hr (+₹${extraCost}).`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to extend session.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleFinishSession = async (session: ActiveSessionRecord, station: PlayStationConsole) => {
    clearNotices();
    setBusyKey(`fin-${session.consoleId}`);
    try {
      await finishAndLogSession({
        session,
        station,
        finalAmount: session.calculatedCost,
        date: getTodayDateString(),
        note: session.playerLabel || 'Timed floor session',
        markConsoleAvailable: true,
      });
      setStatusNotice(`Logged ₹${session.calculatedCost} for ${station.name} and marked station available.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to finish session.');
    } finally {
      setBusyKey(null);
    }
  };

  // Price calculator math
  const calcStation = consoles.find((c) => c.id === calcConsoleId) ?? consoles[0];
  const calcHoursNum = Math.max(0, parseFloat(calcHoursText) || 0);
  const calcBaseHourly = calcStation ? getHourlyRateForPlayers(calcStation, calcPlayers) : 0;
  const calcEffectiveHourly =
    calcCustomRateText.trim() !== '' && Number.isFinite(Number(calcCustomRateText))
      ? Math.max(0, Number(calcCustomRateText))
      : calcBaseHourly;
  const calcGross = Math.round(calcEffectiveHourly * calcHoursNum);
  const calcDiscount = Math.max(0, Math.round(Number(calcDiscountText) || 0));
  const calcFinalTotal = Math.max(0, calcGross - calcDiscount);

  const handleStartFromCalculator = async () => {
    if (!calcStation || calcHoursNum <= 0) {
      setErrorNotice('Enter valid playing hours above 0.');
      return;
    }
    if (!isSeededInDb) {
      setErrorNotice('Initialize Starter Consoles first in the Consoles tab.');
      return;
    }
    clearNotices();
    setBusyKey('calc-start');
    try {
      await startActiveSession({
        station: calcStation,
        playerLabel: calcNote,
        players: calcPlayers,
        playingHours: Number(calcHoursNum.toFixed(2)),
        calculatedCost: calcFinalTotal,
        markConsoleOccupied: true,
      });
      setActiveTab('timers');
      setStatusNotice(`Started ${calcHoursNum} hr session on ${calcStation.name} for ₹${calcFinalTotal}.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not start timer.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogFromCalculator = async () => {
    if (!calcStation || calcHoursNum <= 0) {
      setErrorNotice('Enter valid playing hours above 0.');
      return;
    }
    clearNotices();
    setBusyKey('calc-log');
    try {
      await addManualRevenueLog({
        station: calcStation,
        players: calcPlayers,
        playingHours: Number(calcHoursNum.toFixed(2)),
        amount: calcFinalTotal,
        date: getTodayDateString(),
        note: calcNote || 'Walk-in session',
      });
      setStatusNotice(`Added ₹${calcFinalTotal} (${calcStation.name}) to Revenue & Profit log.`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Could not log revenue.');
    } finally {
      setBusyKey(null);
    }
  };

  // Profit calculator aggregations
  const todayStr = getTodayDateString();
  const currentMonthPrefix = todayStr.slice(0, 7);

  const todayRevenue = useMemo(
    () => revenueLogs.filter((l) => l.date === todayStr).reduce((acc, l) => acc + l.amount, 0),
    [revenueLogs, todayStr]
  );

  const monthLoggedRevenue = useMemo(
    () =>
      revenueLogs
        .filter((l) => l.date.startsWith(currentMonthPrefix))
        .reduce((acc, l) => acc + l.amount, 0),
    [revenueLogs, currentMonthPrefix]
  );

  const projectedMonthlyRevenue = useMemo(() => {
    const daily = consoles.reduce((sum, c) => {
      const hrs = Math.max(0, Number(projectedDailyHours[c.id] ?? 0));
      return sum + Math.round(c.hourlyRateSolo * hrs);
    }, 0);
    return daily * Math.max(1, expenseDraft.workingDaysPerMonth || 30);
  }, [consoles, projectedDailyHours, expenseDraft.workingDaysPerMonth]);

  const totalMonthlyExpenses =
    (Number(expenseDraft.rent) || 0) +
    (Number(expenseDraft.electricity) || 0) +
    (Number(expenseDraft.internet) || 0) +
    (Number(expenseDraft.maintenance) || 0) +
    (Number(expenseDraft.staff) || 0) +
    (Number(expenseDraft.other) || 0);

  const activeMonthlyRevenue =
    profitMode === 'actual' ? monthLoggedRevenue : projectedMonthlyRevenue;
  const netMonthlyProfit = activeMonthlyRevenue - totalMonthlyExpenses;
  const profitMarginPct =
    activeMonthlyRevenue > 0
      ? ((netMonthlyProfit / activeMonthlyRevenue) * 100).toFixed(1)
      : '0.0';
  const dailyBreakEven = Math.ceil(
    totalMonthlyExpenses / Math.max(1, expenseDraft.workingDaysPerMonth || 30)
  );

  const handleSaveExpenses = async (e: FormEvent) => {
    e.preventDefault();
    clearNotices();
    setBusyKey('save-expenses');
    try {
      await saveProfitConfig(expenseDraft);
      setStatusNotice('Saved monthly expense configuration.');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to save expenses.');
    } finally {
      setBusyKey(null);
    }
  };

  // Unauthenticated or non-admin gate
  if (!user || !isAdminUser) {
    return (
      <div className="min-h-screen bg-[#07090F] px-4 py-16 text-slate-100 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#0D111A] p-8">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-[#00D4FF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Sasx Gaming Website</span>
          </button>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#A855F7]/40 bg-[#A855F7]/15 text-[#A855F7]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Sasx Gaming Admin Page
              </h1>
              <p className="text-xs text-slate-400">
                Owner Console · Timers, Alarms, Pricing &amp; Profit Calculator
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            Sign in with the owner Google account (<span className="font-mono text-white">{OWNER_EMAIL}</span>) to manage your Simulator, PS4, and PS2 stations, type playing hours, run session alarms, and track profit.
          </p>

          {user && !isAdminUser && (
            <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
              Currently signed in as <strong>{user.email}</strong>, which is not the owner account. Sign out and sign in with {OWNER_EMAIL}.
            </div>
          )}

          {errorNotice && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {errorNotice}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {!user ? (
              <button
                type="button"
                onClick={() => void handleOwnerLogin()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#05080F] hover:bg-[#47E3FF] btn-glow-blue"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in with Google (Owner)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Switch Google Account</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090F] text-slate-100">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#00D4FF]/50 hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Public Site</span>
            </button>
            <h1 className="font-display text-lg font-bold text-white whitespace-nowrap">
              Sasx Gaming <span className="text-[#A855F7]">Admin</span>
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => playTimerAlarmChime()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#10E88A]/40 bg-[#10E88A]/10 px-3 py-1.5 text-xs font-semibold text-[#10E88A] hover:bg-[#10E88A]/20 whitespace-nowrap"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Test Alarm</span>
            </button>

            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Urgent Expired Timer Alarm Banner */}
        {expiredUnackedSessions.length > 0 && (
          <div
            role="alert"
            className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-rose-500 bg-rose-500/15 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <BellRing className="mt-0.5 h-6 w-6 shrink-0 text-rose-400" aria-hidden="true" />
              <div>
                <p className="font-display text-base font-bold text-white">
                  Playing Time Finished — Alarm Active!
                </p>
                <p className="mt-0.5 text-xs text-rose-200 sm:text-sm">
                  {expiredUnackedSessions.map((s) => `${s.consoleName} (₹${s.calculatedCost})`).join(' · ')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {expiredUnackedSessions.map((s) => (
                <button
                  key={s.consoleId}
                  type="button"
                  onClick={() => void acknowledgeSessionAlarm(s)}
                  className="min-h-[40px] rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
                >
                  Stop Alarm · {s.consoleName}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Top Metrics Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
            <p className="text-xs text-slate-400">Active Consoles</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {consoles.length}
            </p>
            <p className="mt-0.5 text-xs text-[#10E88A]">
              {consoles.filter((c) => c.liveStatus === 'available').length} available now
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
            <p className="text-xs text-slate-400">Running Timers</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#00D4FF]">
              {Object.keys(activeSessions).length}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {expiredUnackedSessions.length} alarm(s) ringing
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
            <p className="text-xs text-slate-400">Today&apos;s Revenue</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#10E88A]">
              &#8377;{todayRevenue}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{todayStr}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
            <p className="text-xs text-slate-400">Month Net Profit</p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                netMonthlyProfit >= 0 ? 'text-[#10E88A]' : 'text-rose-400'
              }`}
            >
              &#8377;{netMonthlyProfit}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {profitMode === 'actual' ? 'From logged sessions' : 'From daily projection'}
            </p>
          </div>
        </div>

        {/* Starter Database Prompt if Empty */}
        {!isSeededInDb && (
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#A855F7]/40 bg-[#A855F7]/12 p-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-base font-bold text-white">
                Initialize Your 1 Simulator + 2 PS4 + 1 PS2 Stations
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Save your starter consoles to Firestore so live timers, availability edits, and adding/removing consoles persist across devices.
              </p>
            </div>
            <button
              type="button"
              disabled={busyKey === 'seed'}
              onClick={() => void handleSeedStarter()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#A855F7] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B975F9] whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{busyKey === 'seed' ? 'Saving...' : 'Initialize Starter Consoles'}</span>
            </button>
          </div>
        )}

        {/* Notices */}
        {statusNotice && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#10E88A]/40 bg-[#10E88A]/10 px-4 py-3 text-xs font-medium text-[#10E88A] sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusNotice}</span>
          </div>
        )}
        {errorNotice && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm">
            {errorNotice}
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Admin management sections"
          className="mt-7 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#0D111A] p-1.5"
        >
          {(
            [
              { id: 'timers', label: 'Timers & Alarms', Icon: AlarmClock },
              { id: 'calculator', label: 'Price Calculator', Icon: Calculator },
              { id: 'consoles', label: 'Consoles & Availability', Icon: Gamepad2 },
              { id: 'profit', label: 'Profit Calculator', Icon: TrendingUp },
              { id: 'bookings', label: `Online Bookings (${bookings.length})`, Icon: Coins },
            ] as const
          ).map((tab) => {
            const Icon = tab.Icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selected
                    ? 'bg-[#00D4FF] text-[#05080F]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: LIVE TIMERS, TYPE PLAYING HOURS & ALARM */}
        {activeTab === 'timers' && (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {consoles.map((station) => {
              const active = activeSessions[station.id];
              const remainingMs = active ? active.endsAtMs - nowMs : 0;
              const isExpired = Boolean(active && remainingMs <= 0);
              const draft = timerDrafts[station.id] ?? {
                hoursText: '1',
                players: 1,
                playerLabel: '',
                customAmountText: '',
              };
              const typedHours = Math.max(0, parseFloat(draft.hoursText) || 0);
              const previewCost = calculateSessionCost(station, draft.players, typedHours);

              return (
                <div
                  key={station.id}
                  className={`rounded-2xl border p-6 transition-colors ${
                    isExpired
                      ? 'border-rose-500 bg-rose-950/20'
                      : active
                        ? 'border-[#00D4FF]/60 bg-[#0D111A]'
                        : 'border-white/10 bg-[#0D111A]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#00D4FF]">
                        {station.model} · ₹{station.hourlyRateSolo}/hr Solo
                        {station.maxPlayers > 1 ? ` · ₹${station.hourlyRateDuo}/hr 2P` : ''}
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-white">
                        {station.name}
                      </h2>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        isExpired
                          ? 'text-rose-400'
                          : active
                            ? 'text-[#00D4FF]'
                            : station.liveStatus === 'available'
                              ? 'text-[#10E88A]'
                              : 'text-amber-400'
                      }`}
                    >
                      {isExpired
                        ? 'Time Up!'
                        : active
                          ? 'Timer Running'
                          : station.liveStatus === 'available'
                            ? 'Ready / Free'
                            : station.liveStatus}
                    </span>
                  </div>

                  {active ? (
                    <div className="mt-5 space-y-4">
                      <div className="rounded-xl border border-white/10 bg-[#07090F] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-400">
                              {active.playerLabel || 'Walk-in Session'} · {active.players}P · {active.playingHours} hr(s)
                            </p>
                            <p
                              className={`mt-1 font-mono text-3xl font-extrabold tabular-nums ${
                                isExpired ? 'text-rose-400' : 'text-[#00D4FF]'
                              }`}
                            >
                              {formatCountdown(remainingMs)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-slate-400">Session Fee</p>
                            <p className="font-mono text-xl font-bold tabular-nums text-[#10E88A]">
                              &#8377;{active.calculatedCost}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {isExpired && !active.alarmAcknowledged && (
                          <button
                            type="button"
                            onClick={() => void acknowledgeSessionAlarm(active)}
                            className="min-h-[40px] rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-400"
                          >
                            Mute Alarm
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyKey === `ext-${station.id}`}
                          onClick={() => void handleExtendTimer(active, station, 0.5)}
                          className="min-h-[40px] rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:border-[#00D4FF]"
                        >
                          +30 Mins
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `ext-${station.id}`}
                          onClick={() => void handleExtendTimer(active, station, 1)}
                          className="min-h-[40px] rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:border-[#00D4FF]"
                        >
                          +1 Hour
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `fin-${station.id}`}
                          onClick={() => void handleFinishSession(active, station)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#10E88A] px-4 py-2 text-xs font-bold text-[#05080F] hover:bg-[#3EF2A5]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Finish &amp; Log &#8377;{active.calculatedCost}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void cancelActiveSessionOnly(station.id, true)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
                        >
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-400">
                            Type Playing Hours
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            max="24"
                            value={draft.hoursText}
                            onChange={(e) =>
                              setTimerDrafts((prev) => ({
                                ...prev,
                                [station.id]: { ...draft, hoursText: e.target.value },
                              }))
                            }
                            placeholder="e.g. 1.5"
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-400">
                            Players
                          </label>
                          <select
                            value={draft.players}
                            onChange={(e) =>
                              setTimerDrafts((prev) => ({
                                ...prev,
                                [station.id]: { ...draft, players: Number(e.target.value) },
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-sm text-white focus:border-[#00D4FF] focus:outline-none"
                          >
                            {Array.from({ length: station.maxPlayers }, (_, i) => i + 1).map((n) => (
                              <option key={n} value={n}>
                                {n} Player{n > 1 ? 's' : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[11px] font-medium text-slate-400">
                            Override &#8377; (Optional)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={draft.customAmountText}
                            onChange={(e) =>
                              setTimerDrafts((prev) => ({
                                ...prev,
                                [station.id]: { ...draft, customAmountText: e.target.value },
                              }))
                            }
                            placeholder={`Auto: ₹${previewCost}`}
                            className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="text"
                          value={draft.playerLabel}
                          onChange={(e) =>
                            setTimerDrafts((prev) => ({
                              ...prev,
                              [station.id]: { ...draft, playerLabel: e.target.value },
                            }))
                          }
                          placeholder="Player name / note (optional)"
                          className="min-w-[180px] flex-1 rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none"
                        />

                        <button
                          type="button"
                          disabled={busyKey === `start-${station.id}`}
                          onClick={() => void handleStartTimer(station)}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#05080F] hover:bg-[#47E3FF] btn-glow-blue whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Start Timer · &#8377;
                            {draft.customAmountText.trim() !== ''
                              ? Math.round(Number(draft.customAmountText) || 0)
                              : previewCost}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: WALK-IN PRICE CALCULATOR (TYPE PLAYING HOURS) */}
        {activeTab === 'calculator' && calcStation && (
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
            <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-7">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Walk-In Price Calculator (Type Playing Hours)
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Select any Simulator or PlayStation unit, type exact playing hours, and apply custom rates or discounts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="calc-console" className="block text-xs font-semibold text-slate-300">
                    Console / Simulator
                  </label>
                  <select
                    id="calc-console"
                    value={calcStation.id}
                    onChange={(e) => {
                      setCalcConsoleId(e.target.value);
                      const target = consoles.find((c) => c.id === e.target.value);
                      if (target && calcPlayers > target.maxPlayers) {
                        setCalcPlayers(target.maxPlayers);
                      }
                    }}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 text-sm text-white"
                  >
                    {consoles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.model}) — ₹{c.hourlyRateSolo}/hr
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="calc-players" className="block text-xs font-semibold text-slate-300">
                    Number of Players
                  </label>
                  <select
                    id="calc-players"
                    value={calcPlayers}
                    onChange={(e) => setCalcPlayers(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 text-sm text-white"
                  >
                    {Array.from({ length: calcStation.maxPlayers }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} Player{n > 1 ? 's' : ''} (₹{getHourlyRateForPlayers(calcStation, n)}/hr)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="calc-hours" className="block text-xs font-semibold text-slate-300">
                    Playing Hours (Type Any)
                  </label>
                  <input
                    id="calc-hours"
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="24"
                    value={calcHoursText}
                    onChange={(e) => setCalcHoursText(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 font-mono text-base font-bold text-[#00D4FF]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['0.5', '1', '1.5', '2', '3'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCalcHoursText(preset)}
                        className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-300 hover:border-[#00D4FF]"
                      >
                        {preset}h
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="calc-custom-rate" className="block text-xs font-semibold text-slate-300">
                    Custom Rate ₹/hr (Opt)
                  </label>
                  <input
                    id="calc-custom-rate"
                    type="number"
                    min="0"
                    value={calcCustomRateText}
                    onChange={(e) => setCalcCustomRateText(e.target.value)}
                    placeholder={`Default ₹${calcBaseHourly}`}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label htmlFor="calc-discount" className="block text-xs font-semibold text-slate-300">
                    Discount (&#8377;)
                  </label>
                  <input
                    id="calc-discount"
                    type="number"
                    min="0"
                    value={calcDiscountText}
                    onChange={(e) => setCalcDiscountText(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 font-mono text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="calc-note" className="block text-xs font-semibold text-slate-300">
                  Player Name / Session Note
                </label>
                <input
                  id="calc-note"
                  type="text"
                  maxLength={120}
                  value={calcNote}
                  onChange={(e) => setCalcNote(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-5">
              <p className="text-xs font-semibold text-[#10E88A]">Calculated Quote</p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                {calcStation.name}
              </h3>

              <dl className="mt-5 space-y-2.5 border-t border-b border-white/10 py-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Hourly Rate ({calcPlayers}P)</dt>
                  <dd className="font-mono text-white">&#8377;{calcEffectiveHourly} / hr</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Playing Hours</dt>
                  <dd className="font-mono text-white">{calcHoursNum} hr(s)</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Subtotal</dt>
                  <dd className="font-mono text-white">&#8377;{calcGross}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Discount</dt>
                  <dd className="font-mono text-rose-300">-&#8377;{calcDiscount}</dd>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-3">
                  <dt className="font-bold text-white">Total Price</dt>
                  <dd className="font-mono text-3xl font-extrabold tabular-nums text-[#10E88A]">
                    &#8377;{calcFinalTotal}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  disabled={busyKey === 'calc-start'}
                  onClick={() => void handleStartFromCalculator()}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#05080F] hover:bg-[#47E3FF] btn-glow-blue"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Start Live Timer &amp; Alarm Now</span>
                </button>

                <button
                  type="button"
                  disabled={busyKey === 'calc-log'}
                  onClick={() => void handleLogFromCalculator()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#10E88A]/50 bg-[#10E88A]/12 px-4 py-2.5 text-sm font-bold text-[#10E88A] hover:bg-[#10E88A]/20"
                >
                  <Coins className="h-4 w-4" aria-hidden="true" />
                  <span>Log &#8377;{calcFinalTotal} as Cash / Completed Sale</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CONSOLES (ADD / REMOVE / EDIT PRICE & AVAILABILITY) */}
        {activeTab === 'consoles' && (
          <div className="mt-6 space-y-8">
            {/* Add New Console Form */}
            <form
              onSubmit={handleAddConsole}
              className="rounded-2xl border border-[#00D4FF]/30 bg-[#0D111A] p-6"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#00D4FF]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Add a New Console or Simulator
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Expanding your shop? Add PS5, extra PS4s, PS2, or another Simulator anytime.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300">Station Name</label>
                  <input
                    type="text"
                    required
                    value={newConsole.name}
                    onChange={(e) => setNewConsole((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. PS5 Station 01"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Console Type</label>
                  <select
                    value={newConsole.model}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, model: e.target.value as ConsoleModel }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-sm text-white"
                  >
                    {CONSOLE_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">1P Rate (&#8377;/hr)</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={newConsole.hourlyRateSolo}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, hourlyRateSolo: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">2P Rate (&#8377;/hr)</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={newConsole.hourlyRateDuo}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, hourlyRateDuo: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Extra Pad (&#8377;/hr)</label>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    value={newConsole.extraControllerRate}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, extraControllerRate: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">Max Players</label>
                  <select
                    value={newConsole.maxPlayers}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, maxPlayers: Number(e.target.value) }))
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-sm text-white"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} Player{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300">Display &amp; Games</label>
                  <input
                    type="text"
                    value={newConsole.featuredGames}
                    onChange={(e) =>
                      setNewConsole((p) => ({ ...p, featuredGames: e.target.value }))
                    }
                    placeholder="e.g. FC 25, Tekken 8, GTA V"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="mt-5">
                <button
                  type="submit"
                  disabled={busyKey === 'add-console'}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2 text-sm font-bold text-[#05080F] hover:bg-[#47E3FF]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{busyKey === 'add-console' ? 'Adding...' : 'Add Console to Floor'}</span>
                </button>
              </div>
            </form>

            {/* Existing Consoles Editor */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {consoles.map((station) => {
                const draft = consoleDrafts[station.id] ?? station;
                return (
                  <div
                    key={station.id}
                    className="space-y-4 rounded-2xl border border-white/10 bg-[#0D111A] p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={draft.name}
                          onChange={(e) =>
                            setConsoleDrafts((p) => ({
                              ...p,
                              [station.id]: { ...draft, name: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-white/10 bg-[#07090F] px-3 py-1.5 font-display text-lg font-bold text-white"
                        />
                      </div>

                      <select
                        value={draft.liveStatus}
                        onChange={(e) =>
                          setConsoleDrafts((p) => ({
                            ...p,
                            [station.id]: {
                              ...draft,
                              liveStatus: e.target.value as ConsoleLiveStatus,
                            },
                          }))
                        }
                        className="rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 text-xs font-semibold text-white"
                      >
                        <option value="available">Available Now</option>
                        <option value="occupied">In Session</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="block text-[11px] text-slate-400">Type</label>
                        <select
                          value={draft.model}
                          onChange={(e) =>
                            setConsoleDrafts((p) => ({
                              ...p,
                              [station.id]: { ...draft, model: e.target.value as ConsoleModel },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-2.5 py-1.5 text-xs text-white"
                        >
                          {CONSOLE_MODELS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">1P Rate (&#8377;/hr)</label>
                        <input
                          type="number"
                          min={10}
                          value={draft.hourlyRateSolo}
                          onChange={(e) =>
                            setConsoleDrafts((p) => ({
                              ...p,
                              [station.id]: { ...draft, hourlyRateSolo: Number(e.target.value) },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-2.5 py-1.5 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">2P Rate (&#8377;/hr)</label>
                        <input
                          type="number"
                          min={10}
                          value={draft.hourlyRateDuo}
                          onChange={(e) =>
                            setConsoleDrafts((p) => ({
                              ...p,
                              [station.id]: { ...draft, hourlyRateDuo: Number(e.target.value) },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-2.5 py-1.5 font-mono text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400">Max Players</label>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={draft.maxPlayers}
                          onChange={(e) =>
                            setConsoleDrafts((p) => ({
                              ...p,
                              [station.id]: { ...draft, maxPlayers: Number(e.target.value) },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-2.5 py-1.5 font-mono text-xs text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400">Games / Setup Notes</label>
                      <input
                        type="text"
                        value={draft.featuredGames}
                        onChange={(e) =>
                          setConsoleDrafts((p) => ({
                            ...p,
                            [station.id]: { ...draft, featuredGames: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-1.5 text-xs text-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {isSeededInDb && (
                        <button
                          type="button"
                          disabled={busyKey === `save-${station.id}`}
                          onClick={() => void handleSaveConsole(station.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00D4FF] px-4 py-1.5 text-xs font-bold text-[#05080F] hover:bg-[#47E3FF]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{busyKey === `save-${station.id}` ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                      )}

                      {isSeededInDb &&
                        (confirmDeleteId === station.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyKey === `del-${station.id}`}
                              onClick={() => void handleDeleteConsole(station.id)}
                              className="min-h-[36px] rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Confirm Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(station.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-500/35 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove Console</span>
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: PROFIT CALCULATOR & REVENUE LOGS */}
        {activeTab === 'profit' && (
          <div className="mt-6 space-y-8">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              {/* Left: Monthly Expenses & Mode */}
              <div className="space-y-6 rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      Profit &amp; Expense Calculator
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      Compare real logged revenue or estimate monthly profit based on daily hours per console.
                    </p>
                  </div>

                  <div className="flex rounded-lg border border-white/10 bg-[#07090F] p-1">
                    <button
                      type="button"
                      onClick={() => setProfitMode('actual')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                        profitMode === 'actual'
                          ? 'bg-[#00D4FF] text-[#05080F]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Logged Revenue
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfitMode('projected')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                        profitMode === 'projected'
                          ? 'bg-[#00D4FF] text-[#05080F]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Forecast Mode
                    </button>
                  </div>
                </div>

                {profitMode === 'projected' && (
                  <div className="rounded-xl border border-[#00D4FF]/30 bg-[#07090F] p-4">
                    <p className="text-xs font-semibold text-[#00D4FF]">
                      Expected Avg Playing Hours / Day per Console
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {consoles.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0D111A] px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">{c.name}</p>
                            <p className="font-mono text-[11px] text-slate-400">&#8377;{c.hourlyRateSolo}/hr</p>
                          </div>
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={24}
                            value={projectedDailyHours[c.id] ?? 4}
                            onChange={(e) =>
                              setProjectedDailyHours((p) => ({
                                ...p,
                                [c.id]: Number(e.target.value),
                              }))
                            }
                            className="w-20 rounded border border-white/15 bg-[#07090F] px-2 py-1 text-right font-mono text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSaveExpenses} className="space-y-4">
                  <p className="text-xs font-semibold text-slate-300">
                    Monthly Operating Expenses (&#8377;)
                  </p>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {(
                      [
                        { key: 'rent', label: 'Shop Rent' },
                        { key: 'electricity', label: 'Electricity / EB' },
                        { key: 'internet', label: 'Internet / Wi-Fi' },
                        { key: 'maintenance', label: 'Games & Repairs' },
                        { key: 'staff', label: 'Staff Salary' },
                        { key: 'other', label: 'Other Costs' },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] text-slate-400">{field.label}</label>
                        <input
                          type="number"
                          min={0}
                          value={expenseDraft[field.key]}
                          onChange={(e) =>
                            setExpenseDraft((p) => ({
                              ...p,
                              [field.key]: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
                    <div className="w-44">
                      <label className="block text-[11px] text-slate-400">Open Days / Month</label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={expenseDraft.workingDaysPerMonth}
                        onChange={(e) =>
                          setExpenseDraft((p) => ({
                            ...p,
                            workingDaysPerMonth: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#07090F] px-3 py-2 font-mono text-sm text-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busyKey === 'save-expenses'}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#A855F7] px-5 py-2 text-xs font-bold text-white hover:bg-[#B975F9]"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>{busyKey === 'save-expenses' ? 'Saving...' : 'Save Expenses'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Right: Net Profit Summary */}
              <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-5">
                <p className="text-xs font-semibold text-[#10E88A]">
                  {profitMode === 'actual' ? `Monthly Summary (${currentMonthPrefix})` : 'Projected Monthly Summary'}
                </p>

                <dl className="mt-4 space-y-3 border-b border-white/10 pb-5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Gross Revenue</dt>
                    <dd className="font-mono font-bold tabular-nums text-white">
                      &#8377;{activeMonthlyRevenue}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Total Expenses</dt>
                    <dd className="font-mono font-bold tabular-nums text-rose-300">
                      -&#8377;{totalMonthlyExpenses}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Daily Break-Even Target</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#00D4FF]">
                      &#8377;{dailyBreakEven} / day
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 rounded-xl border border-white/10 bg-[#07090F] p-5">
                  <p className="text-xs font-medium text-slate-400">
                    {netMonthlyProfit >= 0 ? 'Net Monthly Profit' : 'Net Monthly Deficit'}
                  </p>
                  <p
                    className={`mt-1 font-mono text-4xl font-extrabold tabular-nums ${
                      netMonthlyProfit >= 0 ? 'text-[#10E88A]' : 'text-rose-400'
                    }`}
                  >
                    {netMonthlyProfit < 0 ? '-' : ''}&#8377;{Math.abs(netMonthlyProfit)}
                  </p>
                  <p className="mt-2 font-mono text-xs text-slate-300">
                    Profit Margin: {profitMarginPct}% · Saved Config Total: &#8377;
                    {profitConfig.rent +
                      profitConfig.electricity +
                      profitConfig.internet +
                      profitConfig.maintenance +
                      profitConfig.staff +
                      profitConfig.other}
                  </p>
                </div>
              </div>
            </div>

            {/* Logged Session Revenue History */}
            <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6">
              <h3 className="font-display text-lg font-bold text-white">
                Logged Session Revenue ({revenueLogs.length})
              </h3>
              {revenueLogs.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  No completed sessions logged yet. Finish a live timer or log a walk-in sale from the Price Calculator.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-white/10">
                  {revenueLogs.slice(0, 20).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {log.consoleName} <span className="text-xs text-slate-400">({log.consoleModel})</span>
                        </p>
                        <p className="text-xs text-slate-400">
                          {log.date} · {log.playingHours} hr(s) · {log.players}P
                          {log.note ? ` · ${log.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-base font-bold tabular-nums text-[#10E88A]">
                          +&#8377;{log.amount}
                        </span>
                        <button
                          type="button"
                          aria-label="Delete revenue entry"
                          onClick={() => void deleteRevenueLog(log.id)}
                          className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: ONLINE CUSTOMER BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#0D111A] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Online Customer Reservations ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">No online bookings yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {bookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#07090F] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#00D4FF]">
                        {bk.date} · {formatSlotRange(bk.startHour, bk.durationHours)} · {bk.consoleName}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white">
                        {bk.customerName} ({bk.customerPhone}) — {bk.players}P · &#8377;{bk.totalCost}
                      </p>
                      <p className="text-xs text-slate-400">
                        Status: <span className="capitalize text-slate-200">{bk.status}</span>
                        {bk.notes ? ` · ${bk.notes}` : ''}
                      </p>
                    </div>

                    {bk.status === 'confirmed' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void adminCompleteBooking(bk)}
                          className="min-h-[36px] rounded-lg border border-[#10E88A]/40 bg-[#10E88A]/10 px-3 py-1.5 text-xs font-semibold text-[#10E88A]"
                        >
                          Mark Completed
                        </button>
                        <button
                          type="button"
                          onClick={() => void cancelBookingAndReleaseLocks(bk)}
                          className="min-h-[36px] rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300"
                        >
                          Cancel &amp; Free Slot
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

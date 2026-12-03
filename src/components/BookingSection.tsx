import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Gamepad2,
  LogIn,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BOOKING_HOURS,
  BUSINESS_INFO,
  buildWhatsAppUrl,
  calculateSessionCost,
  formatHourLabel,
  formatSlotRange,
  getTodayDateString,
  type PlayStationConsole,
} from '../data/businessContent';
import { auth, googleProvider } from '../lib/firebase';
import {
  cancelBookingAndReleaseLocks,
  createPlayStationBooking,
  subscribeBookings,
  subscribeSlotLocksForDate,
  type BookingRecord,
  type SlotLockRecord,
} from '../services/bookingService';

interface BookingSectionProps {
  consoles: PlayStationConsole[];
  selectedConsoleId: string;
  onSelectConsoleId: (id: string) => void;
  isSeededInDb: boolean;
  user: User | null;
  isAdminUser: boolean;
  onOpenAdmin: () => void;
}

type BookingTab = 'book' | 'my-bookings';

function addDays(baseDateStr: string, days: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function BookingSection({
  consoles,
  selectedConsoleId,
  onSelectConsoleId,
  isSeededInDb,
  user,
  isAdminUser,
  onOpenAdmin,
}: BookingSectionProps) {
  const todayStr = getTodayDateString();
  const tomorrowStr = addDays(todayStr, 1);

  const [activeTab, setActiveTab] = useState<BookingTab>('book');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dateLocks, setDateLocks] = useState<SlotLockRecord[]>([]);
  const [startHour, setStartHour] = useState<number>(17);
  const [durationHours, setDurationHours] = useState<number>(1);
  const [players, setPlayers] = useState<number>(2);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    id: string;
    consoleName: string;
    date: string;
    range: string;
    players: number;
    totalCost: number;
  } | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  const activeConsole = useMemo(
    () => consoles.find((c) => c.id === selectedConsoleId) ?? consoles[0],
    [consoles, selectedConsoleId]
  );

  // Keep player count within station limits
  useEffect(() => {
    if (activeConsole && players > activeConsole.maxPlayers) {
      setPlayers(activeConsole.maxPlayers);
    }
  }, [activeConsole, players]);

  // Autofill name from signed-in Google account
  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  // Subscribe to slot locks for the selected date
  useEffect(() => {
    const unsub = subscribeSlotLocksForDate(
      selectedDate,
      (locks) => setDateLocks(locks),
      (err) => setFormError(err.message)
    );
    return () => unsub();
  }, [selectedDate]);

  // Subscribe to bookings when signed in
  useEffect(() => {
    if (!user) {
      setBookings([]);
      return;
    }
    const unsub = subscribeBookings(
      user.uid,
      isAdminUser,
      (list) => setBookings(list),
      (err) => setFormError(err.message)
    );
    return () => unsub();
  }, [user, isAdminUser]);

  const currentHourNow = new Date().getHours();

  const bookedHoursSet = useMemo(() => {
    const set = new Set<number>();
    if (!activeConsole) return set;
    for (const lock of dateLocks) {
      if (lock.consoleId === activeConsole.id) {
        set.add(lock.hour);
      }
    }
    return set;
  }, [dateLocks, activeConsole]);

  const isHourPastToday = (hour: number) => selectedDate === todayStr && hour <= currentHourNow;

  const isHourFree = (hour: number) => !bookedHoursSet.has(hour) && !isHourPastToday(hour);

  // Auto-pick first available hour if currently selected startHour becomes unavailable
  useEffect(() => {
    if (!isHourFree(startHour)) {
      const nextFree = BOOKING_HOURS.find((h) => !bookedHoursSet.has(h) && !(selectedDate === todayStr && h <= currentHourNow));
      if (nextFree !== undefined) {
        setStartHour(nextFree);
      }
    }
  }, [selectedDate, selectedConsoleId, bookedHoursSet]);

  const maxAllowedDuration = useMemo(() => {
    let valid = 0;
    for (let d = 1; d <= 3; d++) {
      const hr = startHour + d - 1;
      if (hr > 21 || !isHourFree(hr)) break;
      valid = d;
    }
    return valid;
  }, [startHour, bookedHoursSet, selectedDate]);

  useEffect(() => {
    if (maxAllowedDuration > 0 && durationHours > maxAllowedDuration) {
      setDurationHours(maxAllowedDuration);
    }
  }, [maxAllowedDuration, durationHours]);

  const totalCost = activeConsole
    ? calculateSessionCost(activeConsole, players, durationHours)
    : 0;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    if (activeTab === 'my-bookings') {
      setActiveTab('book');
    }
  };

  const validatePhoneAndName = (): string | null => {
    if (customerName.trim().length < 2) {
      return 'Please enter your name (at least 2 characters).';
    }
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      return 'Please enter a valid 10-digit mobile number.';
    }
    return null;
  };

  const handleOnlineBookingSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setConfirmedBooking(null);

    if (!activeConsole) {
      setFormError('Please select a PlayStation console.');
      return;
    }
    if (activeConsole.liveStatus === 'maintenance') {
      setFormError('This console is currently under maintenance. Please pick another station.');
      return;
    }
    if (maxAllowedDuration < durationHours || !isHourFree(startHour)) {
      setFormError('The selected time slot is no longer available. Please choose an open hour.');
      return;
    }

    const validationErr = validatePhoneAndName();
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    if (!user) {
      setFormError('Please sign in with Google to lock your slot online, or use WhatsApp Instant Booking.');
      return;
    }

    if (!isSeededInDb) {
      setFormError('Console database is not initialized yet. Please use WhatsApp booking or sign in as Owner to initialize.');
      return;
    }

    setIsSubmitting(true);
    try {
      const bookingId = await createPlayStationBooking({
        userId: user.uid,
        customerName,
        customerPhone,
        customerEmail: user.email || 'verified@player.local',
        station: activeConsole,
        date: selectedDate,
        startHour,
        durationHours,
        players,
        totalCost,
        notes,
      });

      setConfirmedBooking({
        id: bookingId,
        consoleName: activeConsole.name,
        date: selectedDate,
        range: formatSlotRange(startHour, durationHours),
        players,
        totalCost,
      });
      setNotes('');
    } catch (err) {
      let readable = 'Could not complete booking. The slot may have just been taken.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          readable = parsed.error || err.message;
        } catch {
          readable = err.message;
        }
      }
      setFormError(readable);
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappBookingHref = useMemo(() => {
    if (!activeConsole) return buildWhatsAppUrl();
    const msg = [
      `Hello Sasx Gaming! I want to book a PlayStation session:`,
      `Console: ${activeConsole.name} (${activeConsole.model})`,
      `Date: ${selectedDate}`,
      `Time Slot: ${formatSlotRange(startHour, durationHours)} (${durationHours} hr${durationHours > 1 ? 's' : ''})`,
      `Players: ${players}`,
      `Estimated Cost: ₹${totalCost}`,
      customerName.trim() ? `Name: ${customerName.trim()}` : null,
      customerPhone.trim() ? `Phone: ${customerPhone.trim()}` : null,
      notes.trim() ? `Games / Notes: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    return buildWhatsAppUrl(msg);
  }, [activeConsole, selectedDate, startHour, durationHours, players, totalCost, customerName, customerPhone, notes]);

  return (
    <section
      id="booking"
      className="scroll-mt-20 border-b border-white/10 bg-[#07090F] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header + Account / Tab Controls */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#10E88A]">
              Live Availability &amp; Slot Booking
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              Check Open Hours &amp; Book Your Console
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Pick a date and station (Simulator, PS4, or PS2) to check hourly availability in real time, see your exact cost, and lock your slot online or via WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0D111A] px-3.5 py-2">
                <span className="text-xs text-slate-300">
                  Signed in as <strong className="text-white">{user.displayName || user.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-[#0D111A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#00D4FF]/60 hover:text-[#00D4FF] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-4 w-4 text-[#00D4FF]" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>

        {authError && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {authError}
          </p>
        )}

        {/* Section Mode Tabs */}
        <div
          role="tablist"
          aria-label="Booking workspace views"
          className="mt-8 inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0D111A] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'book'}
            onClick={() => setActiveTab('book')}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'book'
                ? 'bg-[#00D4FF] text-[#05080F]'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Book &amp; Check Availability
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my-bookings'}
            onClick={() => setActiveTab('my-bookings')}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'my-bookings'
                ? 'bg-[#00D4FF] text-[#05080F]'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            My Bookings {user && bookings.length > 0 ? `(${bookings.length})` : ''}
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-[#A855F7] transition-colors hover:bg-[#A855F7]/15 whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAdminUser ? 'Open Admin Page' : 'Admin Page'}</span>
          </button>
        </div>

        {/* TAB 1: BOOK & CHECK AVAILABILITY */}
        {activeTab === 'book' && activeConsole && (
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
            {/* Left: Date, Console & Real-Time Hourly Grid */}
            <div className="space-y-6 rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-7">
              {/* Step 1: Date & Console Selectors */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="booking-date" className="block text-xs font-semibold text-slate-300">
                    1. Select Date
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayStr)}
                      className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        selectedDate === todayStr
                          ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                          : 'border-white/15 bg-[#07090F] text-slate-300 hover:text-white'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDate(tomorrowStr)}
                      className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        selectedDate === tomorrowStr
                          ? 'border-[#00D4FF] bg-[#00D4FF]/15 text-[#00D4FF]'
                          : 'border-white/15 bg-[#07090F] text-slate-300 hover:text-white'
                      }`}
                    >
                      Tomorrow
                    </button>
                    <input
                      id="booking-date"
                      type="date"
                      min={todayStr}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value || todayStr)}
                      className="min-h-[40px] flex-1 rounded-lg border border-white/15 bg-[#07090F] px-3 font-mono text-xs text-white focus:border-[#00D4FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="booking-console" className="block text-xs font-semibold text-slate-300">
                    2. Choose PlayStation Station
                  </label>
                  <select
                    id="booking-console"
                    value={activeConsole.id}
                    onChange={(e) => onSelectConsoleId(e.target.value)}
                    className="mt-2 min-h-[40px] w-full rounded-lg border border-white/15 bg-[#07090F] px-3 text-sm font-medium text-white focus:border-[#00D4FF] focus:outline-none"
                  >
                    {consoles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.model}) — ₹{c.hourlyRateSolo}/hr Solo · ₹{c.hourlyRateDuo}/hr 2P
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 2: Live Hourly Availability Grid */}
              <div className="border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-300">
                    3. Live Slot Availability for {activeConsole.name} ({selectedDate})
                  </p>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="text-[#10E88A]">Open = Click to select</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-rose-400">Booked / Past</span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {BOOKING_HOURS.map((hr) => {
                    const isBooked = bookedHoursSet.has(hr);
                    const isPast = isHourPastToday(hr);
                    const disabled = isBooked || isPast;
                    const inSelectedRange =
                      !disabled &&
                      maxAllowedDuration > 0 &&
                      hr >= startHour &&
                      hr < startHour + durationHours;

                    return (
                      <button
                        key={hr}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setStartHour(hr);
                          setConfirmedBooking(null);
                        }}
                        className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all duration-150 ${
                          disabled
                            ? 'cursor-not-allowed border-white/5 bg-[#07090F]/60 text-slate-500'
                            : inSelectedRange
                              ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-white'
                              : 'border-white/15 bg-[#07090F] text-slate-200 hover:border-[#10E88A]/60 hover:text-white'
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {formatHourLabel(hr)}
                        </span>
                        <span
                          className={`mt-0.5 text-[11px] font-medium ${
                            isBooked
                              ? 'text-rose-400'
                              : isPast
                                ? 'text-slate-600'
                                : inSelectedRange
                                  ? 'text-[#00D4FF]'
                                  : 'text-[#10E88A]'
                          }`}
                        >
                          {isBooked ? 'Booked' : isPast ? 'Past' : inSelectedRange ? 'Selected' : 'Open'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Players & Duration */}
              <div className="grid grid-cols-1 gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Users className="h-3.5 w-3.5 text-[#A855F7]" aria-hidden="true" />
                    <span>4. Number of Players (Controllers)</span>
                  </p>
                  <div className="mt-2.5 grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((count) => {
                      const disabled = count > activeConsole.maxPlayers;
                      const active = players === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          disabled={disabled}
                          onClick={() => setPlayers(count)}
                          className={`min-h-[42px] rounded-lg border font-mono text-xs font-bold transition-colors ${
                            disabled
                              ? 'cursor-not-allowed border-white/5 bg-[#07090F]/40 text-slate-600'
                              : active
                                ? 'border-[#A855F7] bg-[#A855F7]/20 text-white'
                                : 'border-white/15 bg-[#07090F] text-slate-300 hover:border-white/30'
                          }`}
                        >
                          {count}P
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden="true" />
                    <span>5. Session Duration</span>
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((hrs) => {
                      const disabled = hrs > maxAllowedDuration;
                      const active = durationHours === hrs;
                      return (
                        <button
                          key={hrs}
                          type="button"
                          disabled={disabled}
                          onClick={() => setDurationHours(hrs)}
                          className={`min-h-[42px] rounded-lg border font-mono text-xs font-bold transition-colors ${
                            disabled
                              ? 'cursor-not-allowed border-white/5 bg-[#07090F]/40 text-slate-600'
                              : active
                                ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-white'
                                : 'border-white/15 bg-[#07090F] text-slate-300 hover:border-white/30'
                          }`}
                        >
                          {hrs} Hr{hrs > 1 ? 's' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Cost Breakdown & Player Details Form */}
            <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 lg:col-span-5">
              <div className="rounded-xl border border-white/10 bg-[#07090F] p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#00D4FF]">Session Summary</span>
                  <span className="font-mono text-xs text-slate-400">{activeConsole.model}</span>
                </div>
                <p className="mt-1 font-display text-lg font-bold text-white">
                  {activeConsole.name}
                </p>

                <dl className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Date &amp; Time</dt>
                    <dd className="font-mono font-medium text-slate-200">
                      {selectedDate} · {maxAllowedDuration > 0 ? formatSlotRange(startHour, durationHours) : 'No open slots'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Players</dt>
                    <dd className="font-mono font-medium text-slate-200">
                      {players} Player{players > 1 ? 's' : ''} ({durationHours} hr{durationHours > 1 ? 's' : ''})
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm">
                    <dt className="font-semibold text-white">Total Cost</dt>
                    <dd className="font-mono text-xl font-extrabold tabular-nums text-[#10E88A]">
                      &#8377;{totalCost}
                    </dd>
                  </div>
                </dl>
              </div>

              {confirmedBooking ? (
                <div className="mt-6 rounded-xl border border-[#10E88A]/40 bg-[#10E88A]/10 p-5">
                  <div className="flex items-center gap-2 text-[#10E88A]">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold text-white">
                      PlayStation Slot Reserved!
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {confirmedBooking.consoleName} is locked for <strong>{confirmedBooking.date}</strong> ({confirmedBooking.range}) · {confirmedBooking.players}P · Total <strong>&#8377;{confirmedBooking.totalCost}</strong>.
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-slate-400">
                    Booking ID: {confirmedBooking.id}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('my-bookings')}
                      className="min-h-[40px] rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-bold text-[#05080F]"
                    >
                      View My Bookings
                    </button>
                    <a
                      href={whatsappBookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#10E88A]/50 bg-[#10E88A]/15 px-4 py-2 text-xs font-bold text-[#10E88A]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Send Details to WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleOnlineBookingSubmit} noValidate className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs font-semibold text-slate-300">
                      Player Name
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      required
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-xs font-semibold text-slate-300">
                      Mobile Number
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="bk-notes" className="block text-xs font-semibold text-slate-300">
                      Preferred PS Games / Notes (Optional)
                    </label>
                    <input
                      id="bk-notes"
                      type="text"
                      maxLength={200}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g., FC 25, Tekken 8, GTA V"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#07090F] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {formError}
                    </p>
                  )}

                  {!user ? (
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#05080F] transition-colors hover:bg-[#47E3FF] btn-glow-blue"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Sign in with Google to Lock Slot</span>
                    </button>
                  ) : !isSeededInDb ? (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                      {isAdminUser
                        ? 'Open the Owner Console tab and click "Initialize PlayStation Stations" to enable online slot locking.'
                        : 'Online slot locking will activate once the owner initializes the stations. Use WhatsApp Instant Booking below!'}
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting || maxAllowedDuration === 0}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#05080F] transition-all hover:bg-[#47E3FF] disabled:cursor-not-allowed disabled:opacity-50 btn-glow-blue"
                    >
                      <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isSubmitting
                          ? 'Locking Slot...'
                          : `Confirm Booking · ₹${totalCost}`}
                      </span>
                    </button>
                  )}

                  <a
                    href={whatsappBookingHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#10E88A]/50 bg-[#10E88A]/12 px-4 py-2.5 text-sm font-bold text-[#10E88A] transition-colors hover:border-[#10E88A] hover:bg-[#10E88A]/20"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Book Instantly via WhatsApp ({BUSINESS_INFO.phoneDisplay})</span>
                  </a>
                </form>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MY BOOKINGS */}
        {activeTab === 'my-bookings' && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0D111A] p-6">
            {!user ? (
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Sign in to View Your Reservations
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Sign in with Google to view your booked PlayStation slots or cancel a reservation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00D4FF] px-5 py-2.5 text-sm font-bold text-[#05080F]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : bookings.length === 0 ? (
              <div className="py-8 text-center">
                <Gamepad2 className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-semibold text-white">
                  No PlayStation bookings yet
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Reserve a PS5 or PS4 Pro slot from the booking tab to see it listed here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#07090F] p-5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#00D4FF]">{bk.consoleModel}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="font-mono text-slate-300">{bk.date}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          className={`font-semibold capitalize ${
                            bk.status === 'confirmed'
                              ? 'text-[#10E88A]'
                              : bk.status === 'completed'
                                ? 'text-slate-300'
                                : 'text-rose-400'
                          }`}
                        >
                          {bk.status}
                        </span>
                      </div>
                      <h4 className="font-display text-base font-bold text-white">
                        {bk.consoleName} — {formatSlotRange(bk.startHour, bk.durationHours)}
                      </h4>
                      <p className="text-xs text-slate-400">
                        {bk.players} Player{bk.players > 1 ? 's' : ''} · &#8377;{bk.totalCost}
                        {bk.notes ? ` · ${bk.notes}` : ''}
                      </p>
                    </div>

                    {bk.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void cancelBookingAndReleaseLocks(bk)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 sm:self-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel &amp; Free Slot</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

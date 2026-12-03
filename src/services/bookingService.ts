import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_CONSOLES,
  type ConsoleLiveStatus,
  type ConsoleModel,
  type PlayStationConsole,
} from '../data/businessContent';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface SlotLockRecord {
  id: string;
  consoleId: string;
  date: string;
  hour: number;
  bookingId: string;
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export interface BookingRecord {
  id: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  consoleId: string;
  consoleName: string;
  consoleModel: ConsoleModel;
  date: string;
  startHour: number;
  durationHours: number;
  players: number;
  totalCost: number;
  lockIds: string[];
  notes: string;
  status: BookingStatus;
  createdAt?: unknown;
}

export interface ActiveSessionRecord {
  consoleId: string;
  consoleName: string;
  playerLabel: string;
  players: number;
  playingHours: number;
  calculatedCost: number;
  startedAtMs: number;
  endsAtMs: number;
  alarmAcknowledged: boolean;
}

export interface RevenueLogRecord {
  id: string;
  consoleId: string;
  consoleName: string;
  consoleModel: ConsoleModel;
  players: number;
  playingHours: number;
  amount: number;
  date: string;
  note: string;
}

export interface ProfitConfig {
  rent: number;
  electricity: number;
  internet: number;
  maintenance: number;
  staff: number;
  other: number;
  workingDaysPerMonth: number;
}

export const DEFAULT_PROFIT_CONFIG: ProfitConfig = {
  rent: 8000,
  electricity: 3500,
  internet: 1000,
  maintenance: 1500,
  staff: 0,
  other: 1000,
  workingDaysPerMonth: 30,
};

export function subscribeConsoles(
  onData: (consoles: PlayStationConsole[], isSeededInDb: boolean) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'consoles';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_CONSOLES, false);
        return;
      }
      const list: PlayStationConsole[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || ''),
          model: (d.model as ConsoleModel) || 'PS4',
          displaySpec: String(d.displaySpec || ''),
          hourlyRateSolo: Number(d.hourlyRateSolo || 0),
          hourlyRateDuo: Number(d.hourlyRateDuo || 0),
          extraControllerRate: Number(d.extraControllerRate || 0),
          maxPlayers: Number(d.maxPlayers || 2),
          liveStatus: (d.liveStatus as ConsoleLiveStatus) || 'available',
          featuredGames: String(d.featuredGames || ''),
          sortOrder: Number(d.sortOrder || 0),
        };
      });
      onData(list, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeSlotLocksForDate(
  date: string,
  onData: (locks: SlotLockRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'slot_locks';
  const q = query(collection(db, path), where('date', '==', date));

  return onSnapshot(
    q,
    (snapshot) => {
      const locks: SlotLockRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          consoleId: String(d.consoleId || ''),
          date: String(d.date || ''),
          hour: Number(d.hour || 0),
          bookingId: String(d.bookingId || ''),
        };
      });
      onData(locks);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeBookings(
  userId: string,
  isAdminUser: boolean,
  onData: (bookings: BookingRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'bookings';
  const q = isAdminUser
    ? query(collection(db, path), orderBy('date', 'desc'))
    : query(collection(db, path), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const records: BookingRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId || ''),
          customerName: String(d.customerName || ''),
          customerPhone: String(d.customerPhone || ''),
          customerEmail: String(d.customerEmail || ''),
          consoleId: String(d.consoleId || ''),
          consoleName: String(d.consoleName || ''),
          consoleModel: (d.consoleModel as ConsoleModel) || 'PS4',
          date: String(d.date || ''),
          startHour: Number(d.startHour || 10),
          durationHours: Number(d.durationHours || 1),
          players: Number(d.players || 1),
          totalCost: Number(d.totalCost || 0),
          lockIds: Array.isArray(d.lockIds) ? d.lockIds.map(String) : [],
          notes: String(d.notes || ''),
          status: (d.status as BookingStatus) || 'confirmed',
          createdAt: d.createdAt,
        };
      });

      records.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.startHour - a.startHour;
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function seedDefaultConsoles(): Promise<void> {
  const path = 'consoles';
  try {
    const batch = writeBatch(db);
    for (const item of DEFAULT_CONSOLES) {
      const ref = doc(db, path, item.id);
      batch.set(ref, {
        ...item,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addConsoleStation(
  station: Omit<PlayStationConsole, 'id'>
): Promise<string> {
  const slug = station.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const id = `${slug || 'console'}-${Date.now().toString(36)}`;
  const path = `consoles/${id}`;

  try {
    await setDoc(doc(db, 'consoles', id), {
      id,
      name: station.name.trim().slice(0, 60),
      model: station.model,
      displaySpec: station.displaySpec.trim().slice(0, 80) || 'Gaming Display & Controllers',
      hourlyRateSolo: Math.max(10, Math.round(station.hourlyRateSolo)),
      hourlyRateDuo: Math.max(10, Math.round(station.hourlyRateDuo)),
      extraControllerRate: Math.max(0, Math.round(station.extraControllerRate)),
      maxPlayers: Math.min(4, Math.max(1, Math.round(station.maxPlayers))),
      liveStatus: station.liveStatus,
      featuredGames: station.featuredGames.trim().slice(0, 140),
      sortOrder: Math.min(500, Math.max(0, Math.round(station.sortOrder))),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateConsoleStation(station: PlayStationConsole): Promise<void> {
  const path = `consoles/${station.id}`;
  try {
    await updateDoc(doc(db, 'consoles', station.id), {
      name: station.name.trim().slice(0, 60),
      model: station.model,
      displaySpec: station.displaySpec.trim().slice(0, 80),
      hourlyRateSolo: Math.max(10, Math.round(station.hourlyRateSolo)),
      hourlyRateDuo: Math.max(10, Math.round(station.hourlyRateDuo)),
      extraControllerRate: Math.max(0, Math.round(station.extraControllerRate)),
      maxPlayers: Math.min(4, Math.max(1, Math.round(station.maxPlayers))),
      liveStatus: station.liveStatus,
      featuredGames: station.featuredGames.trim().slice(0, 140),
      sortOrder: Math.min(500, Math.max(0, Math.round(station.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConsoleStation(consoleId: string): Promise<void> {
  const path = `consoles/${consoleId}`;
  try {
    await deleteDoc(doc(db, 'consoles', consoleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CreateBookingInput {
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  station: PlayStationConsole;
  date: string;
  startHour: number;
  durationHours: number;
  players: number;
  totalCost: number;
  notes: string;
}

export async function createPlayStationBooking(input: CreateBookingInput): Promise<string> {
  const bookingId = `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `bookings/${bookingId}`;

  const lockIds: string[] = [];
  for (let i = 0; i < input.durationHours; i++) {
    const hour = input.startHour + i;
    lockIds.push(`${input.station.id}_${input.date}_${hour}`);
  }

  try {
    const batch = writeBatch(db);

    for (let i = 0; i < input.durationHours; i++) {
      const hour = input.startHour + i;
      const lockId = lockIds[i];
      const lockRef = doc(db, 'slot_locks', lockId);
      batch.set(lockRef, {
        consoleId: input.station.id,
        date: input.date,
        hour,
        bookingId,
        createdAt: serverTimestamp(),
      });
    }

    const bookingRef = doc(db, 'bookings', bookingId);
    batch.set(bookingRef, {
      userId: input.userId,
      customerName: input.customerName.trim().slice(0, 80),
      customerPhone: input.customerPhone.trim().slice(0, 20),
      customerEmail: input.customerEmail.trim().slice(0, 120),
      consoleId: input.station.id,
      consoleName: input.station.name,
      consoleModel: input.station.model,
      date: input.date,
      startHour: input.startHour,
      durationHours: input.durationHours,
      players: input.players,
      totalCost: Math.round(input.totalCost),
      lockIds,
      notes: input.notes.trim().slice(0, 200),
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelBookingAndReleaseLocks(booking: BookingRecord): Promise<void> {
  const path = `bookings/${booking.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', booking.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    for (const lockId of booking.lockIds) {
      batch.delete(doc(db, 'slot_locks', lockId));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCompleteBooking(booking: BookingRecord): Promise<void> {
  const path = `bookings/${booking.id}`;
  try {
    await updateDoc(doc(db, 'bookings', booking.id), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- ADMIN FLOOR TIMERS & ALARMS ----------------

export function subscribeActiveSessions(
  onData: (sessions: Record<string, ActiveSessionRecord>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'active_sessions';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const map: Record<string, ActiveSessionRecord> = {};
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        map[docSnap.id] = {
          consoleId: String(d.consoleId || docSnap.id),
          consoleName: String(d.consoleName || ''),
          playerLabel: String(d.playerLabel || ''),
          players: Number(d.players || 1),
          playingHours: Number(d.playingHours || 1),
          calculatedCost: Number(d.calculatedCost || 0),
          startedAtMs: Number(d.startedAtMs || 0),
          endsAtMs: Number(d.endsAtMs || 0),
          alarmAcknowledged: Boolean(d.alarmAcknowledged),
        };
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function startActiveSession(params: {
  station: PlayStationConsole;
  playerLabel: string;
  players: number;
  playingHours: number;
  calculatedCost: number;
  markConsoleOccupied: boolean;
}): Promise<void> {
  const now = Date.now();
  const durationMs = Math.round(params.playingHours * 3600 * 1000);
  const path = `active_sessions/${params.station.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'active_sessions', params.station.id), {
      consoleId: params.station.id,
      consoleName: params.station.name,
      playerLabel: params.playerLabel.trim().slice(0, 60),
      players: Math.min(4, Math.max(1, Math.round(params.players))),
      playingHours: Number(params.playingHours),
      calculatedCost: Math.max(0, Math.round(params.calculatedCost)),
      startedAtMs: now,
      endsAtMs: now + durationMs,
      alarmAcknowledged: false,
      updatedAt: serverTimestamp(),
    });

    if (params.markConsoleOccupied) {
      batch.update(doc(db, 'consoles', params.station.id), {
        liveStatus: 'occupied',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function extendActiveSession(
  session: ActiveSessionRecord,
  extraHours: number,
  extraCost: number
): Promise<void> {
  const path = `active_sessions/${session.consoleId}`;
  const baseEnd = Math.max(Date.now(), session.endsAtMs);
  const addedMs = Math.round(extraHours * 3600 * 1000);

  try {
    await updateDoc(doc(db, 'active_sessions', session.consoleId), {
      consoleName: session.consoleName,
      playerLabel: session.playerLabel,
      players: session.players,
      playingHours: Number((session.playingHours + extraHours).toFixed(2)),
      calculatedCost: Math.round(session.calculatedCost + extraCost),
      startedAtMs: session.startedAtMs,
      endsAtMs: baseEnd + addedMs,
      alarmAcknowledged: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function acknowledgeSessionAlarm(session: ActiveSessionRecord): Promise<void> {
  const path = `active_sessions/${session.consoleId}`;
  try {
    await updateDoc(doc(db, 'active_sessions', session.consoleId), {
      consoleName: session.consoleName,
      playerLabel: session.playerLabel,
      players: session.players,
      playingHours: session.playingHours,
      calculatedCost: session.calculatedCost,
      startedAtMs: session.startedAtMs,
      endsAtMs: session.endsAtMs,
      alarmAcknowledged: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishAndLogSession(params: {
  session: ActiveSessionRecord;
  station: PlayStationConsole;
  finalAmount: number;
  date: string;
  note: string;
  markConsoleAvailable: boolean;
}): Promise<void> {
  const logId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `active_sessions/${params.session.consoleId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'revenue_logs', logId), {
      consoleId: params.station.id,
      consoleName: params.station.name,
      consoleModel: params.station.model,
      players: params.session.players,
      playingHours: params.session.playingHours,
      amount: Math.max(0, Math.round(params.finalAmount)),
      date: params.date,
      note: params.note.trim().slice(0, 140),
      createdAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'active_sessions', params.session.consoleId));

    if (params.markConsoleAvailable) {
      batch.update(doc(db, 'consoles', params.station.id), {
        liveStatus: 'available',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cancelActiveSessionOnly(
  consoleId: string,
  markConsoleAvailable: boolean
): Promise<void> {
  const path = `active_sessions/${consoleId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'active_sessions', consoleId));
    if (markConsoleAvailable) {
      batch.update(doc(db, 'consoles', consoleId), {
        liveStatus: 'available',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- ADMIN REVENUE & PROFIT CALCULATOR ----------------

export function subscribeRevenueLogs(
  onData: (logs: RevenueLogRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'revenue_logs';
  const q = query(collection(db, path), orderBy('date', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RevenueLogRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          consoleId: String(d.consoleId || ''),
          consoleName: String(d.consoleName || ''),
          consoleModel: (d.consoleModel as ConsoleModel) || 'PS4',
          players: Number(d.players || 1),
          playingHours: Number(d.playingHours || 1),
          amount: Number(d.amount || 0),
          date: String(d.date || ''),
          note: String(d.note || ''),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function addManualRevenueLog(entry: {
  station: PlayStationConsole;
  players: number;
  playingHours: number;
  amount: number;
  date: string;
  note: string;
}): Promise<void> {
  const logId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `revenue_logs/${logId}`;

  try {
    await setDoc(doc(db, 'revenue_logs', logId), {
      consoleId: entry.station.id,
      consoleName: entry.station.name,
      consoleModel: entry.station.model,
      players: Math.min(4, Math.max(1, Math.round(entry.players))),
      playingHours: Number(entry.playingHours),
      amount: Math.max(0, Math.round(entry.amount)),
      date: entry.date,
      note: entry.note.trim().slice(0, 140),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRevenueLog(logId: string): Promise<void> {
  const path = `revenue_logs/${logId}`;
  try {
    await deleteDoc(doc(db, 'revenue_logs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeProfitConfig(
  onData: (config: ProfitConfig) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'admin_settings/profit_config';
  return onSnapshot(
    doc(db, 'admin_settings', 'profit_config'),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(DEFAULT_PROFIT_CONFIG);
        return;
      }
      const d = docSnap.data();
      onData({
        rent: Number(d.rent ?? 0),
        electricity: Number(d.electricity ?? 0),
        internet: Number(d.internet ?? 0),
        maintenance: Number(d.maintenance ?? 0),
        staff: Number(d.staff ?? 0),
        other: Number(d.other ?? 0),
        workingDaysPerMonth: Number(d.workingDaysPerMonth ?? 30),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveProfitConfig(config: ProfitConfig): Promise<void> {
  const path = 'admin_settings/profit_config';
  try {
    await setDoc(doc(db, 'admin_settings', 'profit_config'), {
      rent: Math.max(0, Math.round(config.rent)),
      electricity: Math.max(0, Math.round(config.electricity)),
      internet: Math.max(0, Math.round(config.internet)),
      maintenance: Math.max(0, Math.round(config.maintenance)),
      staff: Math.max(0, Math.round(config.staff)),
      other: Math.max(0, Math.round(config.other)),
      workingDaysPerMonth: Math.min(31, Math.max(1, Math.round(config.workingDaysPerMonth))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

import { useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Gamepad2, Wrench } from 'lucide-react';
import {
  BOOKING_HOURS,
  type ConsoleLiveStatus,
  type ConsoleModel,
  type PlayStationConsole,
} from '../data/businessContent';
import type { SlotLockRecord } from '../services/bookingService';

interface FacilitiesSectionProps {
  consoles: PlayStationConsole[];
  slotLocksToday: SlotLockRecord[];
  isSeededInDb: boolean;
  onSelectConsoleToBook: (consoleId: string) => void;
}

type ModelFilter = 'All' | ConsoleModel;

const STATUS_META: Record<
  ConsoleLiveStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  available: {
    label: 'Available Now',
    colorClass: 'text-[#10E88A]',
    Icon: CheckCircle2,
  },
  occupied: {
    label: 'In Session',
    colorClass: 'text-amber-400',
    Icon: Clock,
  },
  maintenance: {
    label: 'Maintenance',
    colorClass: 'text-rose-400',
    Icon: Wrench,
  },
};

export function FacilitiesSection({
  consoles,
  slotLocksToday,
  isSeededInDb,
  onSelectConsoleToBook,
}: FacilitiesSectionProps) {
  const [modelFilter, setModelFilter] = useState<ModelFilter>('All');

  const uniqueModels = Array.from(new Set(consoles.map((c) => c.model)));
  const availableModels: ModelFilter[] = ['All', ...uniqueModels];

  const activeFilter: ModelFilter = availableModels.includes(modelFilter)
    ? modelFilter
    : 'All';

  const filteredConsoles =
    activeFilter === 'All'
      ? consoles
      : consoles.filter((c) => c.model === activeFilter);

  const totalOpenNow = consoles.filter((c) => c.liveStatus === 'available').length;

  return (
    <section
      id="consoles"
      className="scroll-mt-20 border-b border-white/10 bg-[#090C14] gaming-grid-bg py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#00D4FF]">
              Consoles, Simulator &amp; Pricing
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              Check Console Availability &amp; Per-Station Hourly Rates
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Compare hourly rates across our Racing Simulator, PS4, and PS2 stations ({totalOpenNow} of {consoles.length} stations currently available on the floor) and reserve your time slot.
            </p>
          </div>

          {/* Dynamic Model Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter stations by console type"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0D111A] p-1 self-start lg:self-auto"
          >
            {availableModels.map((model) => {
              const selected = activeFilter === model;
              return (
                <button
                  key={model}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setModelFilter(model)}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] ${
                    selected
                      ? 'bg-[#00D4FF] text-[#05080F]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {model === 'All' ? 'All Stations' : model}
                </button>
              );
            })}
          </div>
        </div>

        {!isSeededInDb && (
          <div className="mt-6 rounded-xl border border-[#A855F7]/30 bg-[#A855F7]/10 px-4 py-3 text-xs text-slate-200 sm:text-sm">
            Showing starter setup (1 Simulator, 2 PS4, 1 PS2). Open the Admin Page when signed in as the owner to customize prices, add or remove consoles, and control live availability.
          </div>
        )}

        {/* Console Cards Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredConsoles.map((station) => {
            const statusInfo = STATUS_META[station.liveStatus] ?? STATUS_META.available;
            const StatusIcon = statusInfo.Icon;
            const bookedCountToday = slotLocksToday.filter(
              (lock) => lock.consoleId === station.id
            ).length;
            const openSlotsToday = Math.max(0, BOOKING_HOURS.length - bookedCountToday);
            const isSim = station.model === 'Simulator';
            const isPS5 = station.model === 'PS5';

            return (
              <article
                key={station.id}
                className={`flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D111A]/95 p-6 transition-all duration-200 hover:-translate-y-0.5 ${
                  isSim || isPS5 ? 'hover:border-[#00D4FF]/50' : 'hover:border-[#A855F7]/50'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p
                        className={`text-xs font-semibold ${
                          isSim || isPS5 ? 'text-[#00D4FF]' : 'text-[#A855F7]'
                        }`}
                      >
                        {station.model} · Max {station.maxPlayers} Player{station.maxPlayers > 1 ? 's' : ''}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold text-white">
                        {station.name}
                      </h3>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusInfo.colorClass}`}
                    >
                      <StatusIcon className="h-4 w-4" aria-hidden="true" />
                      <span>{statusInfo.label}</span>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-400">{station.displaySpec}</p>

                  {/* Pricing Table */}
                  <dl className="mt-5 divide-y divide-white/10 border-t border-b border-white/10">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-xs font-medium text-slate-300">1 Player (Solo)</dt>
                      <dd className="font-mono text-sm font-bold tabular-nums text-white">
                        &#8377;{station.hourlyRateSolo} <span className="text-xs font-normal text-slate-400">/ hr</span>
                      </dd>
                    </div>
                    {station.maxPlayers > 1 && (
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-xs font-medium text-slate-300">2 Players (Co-op / VS)</dt>
                        <dd className="font-mono text-sm font-bold tabular-nums text-[#10E88A]">
                          &#8377;{station.hourlyRateDuo} <span className="text-xs font-normal text-slate-400">/ hr</span>
                        </dd>
                      </div>
                    )}
                    {station.maxPlayers > 2 && (
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-xs font-medium text-slate-300">Extra Controller (3–4P)</dt>
                        <dd className="font-mono text-sm font-semibold tabular-nums text-slate-200">
                          +&#8377;{station.extraControllerRate} <span className="text-xs font-normal text-slate-400">/ hr each</span>
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-xs font-medium text-slate-300">Today&apos;s Open Hours</dt>
                      <dd className="font-mono text-xs font-semibold tabular-nums text-[#00D4FF]">
                        {openSlotsToday} / {BOOKING_HOURS.length} slots open
                      </dd>
                    </div>
                  </dl>

                  {station.featuredGames && (
                    <div className="mt-4 flex items-start gap-2 text-xs text-slate-400">
                      <Gamepad2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <span>{station.featuredGames}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    disabled={station.liveStatus === 'maintenance'}
                    onClick={() => onSelectConsoleToBook(station.id)}
                    className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      station.liveStatus === 'maintenance'
                        ? 'cursor-not-allowed border border-white/10 bg-white/5 text-slate-500'
                        : 'bg-[#00D4FF] text-[#05080F] hover:bg-[#47E3FF] btn-glow-blue'
                    }`}
                  >
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {station.liveStatus === 'maintenance'
                        ? 'Temporarily Under Maintenance'
                        : 'Check Slots & Book'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

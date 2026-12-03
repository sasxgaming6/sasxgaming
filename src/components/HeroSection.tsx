import { ArrowDownRight, CalendarCheck, MapPin, Phone } from 'lucide-react';
import { BUSINESS_INFO, HERO_CONTENT } from '../data/businessContent';
import { SafeImage } from './SafeImage';

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative isolate overflow-hidden border-b border-white/10 bg-[#07090F]"
    >
      {/* Background Arena Image + Measured Contrast Scrim */}
      <div className="absolute inset-0 -z-10">
        <SafeImage
          src={HERO_CONTENT.heroImage}
          alt={HERO_CONTENT.heroImageAlt}
          fallbackTitle={BUSINESS_INFO.name}
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07090F] via-[#07090F]/88 to-[#07090F]/50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-transparent to-[#07090F]/65"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#00D4FF]/15 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-[#A855F7]/15 blur-[120px]"
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36">
        <div className="max-w-3xl">
          {/* Unboxed Regional & Brand Kicker */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-[#00D4FF]">
            <span>{BUSINESS_INFO.name}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300">{HERO_CONTENT.locationLine}</span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(2.25rem,4.6vw,4rem)] font-extrabold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
            {HERO_CONTENT.headline}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {HERO_CONTENT.subheadline}
          </p>

          {/* Primary & Secondary Action Buttons */}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a
              href="#booking"
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#00D4FF] px-6 py-3 text-sm font-bold text-[#05080F] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#47E3FF] btn-glow-blue whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>Book a Slot</span>
            </a>

            <a
              href={BUSINESS_INFO.telHref}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#10E88A]/50 bg-[#10E88A]/12 px-6 py-3 text-sm font-bold text-[#10E88A] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#10E88A] hover:bg-[#10E88A]/20 btn-glow-green whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10E88A]"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Call Now</span>
              <span aria-hidden="true" className="text-[#10E88A]/60">·</span>
              <span className="font-mono tabular-nums">{BUSINESS_INFO.phoneDisplay}</span>
            </a>

            <a
              href="#consoles"
              className="inline-flex min-h-[48px] items-center gap-1.5 px-2 py-3 text-sm font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] rounded-lg"
            >
              <span>Check Rates &amp; Availability</span>
              <ArrowDownRight className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Grounded Info Bar */}
      <div className="border-t border-white/10 bg-[#090D16]/80 backdrop-blur-sm">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-white/10 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="py-4 sm:pr-6">
            <p className="text-xs font-medium text-slate-400">Gaming Stations</p>
            <p className="mt-1 text-sm font-semibold text-white">Racing Simulator · PS4 · PS2</p>
          </div>
          <div className="py-4 sm:px-6">
            <p className="text-xs font-medium text-slate-400">Location</p>
            <a
              href="#location"
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#00D4FF]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden="true" />
              <span>{BUSINESS_INFO.location.fullLocation}</span>
            </a>
          </div>
          <div className="py-4 sm:pl-6">
            <p className="text-xs font-medium text-slate-400">Direct Phone &amp; WhatsApp</p>
            <a
              href={BUSINESS_INFO.telHref}
              className="mt-1 inline-block font-mono text-sm font-semibold tabular-nums text-[#10E88A] hover:underline"
            >
              {BUSINESS_INFO.phoneInternational}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

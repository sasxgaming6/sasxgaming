import { Clock, ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessContent';

export function LocationSection() {
  return (
    <section id="location" className="scroll-mt-20 border-b border-white/10 bg-[#07090F] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#00D4FF]">Location</p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
            Visit Sasx Gaming in Alanganallur, Madurai
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            Located in Alanganallur, Madurai, Tamil Nadu. Call ahead on{' '}
            <a
              href={BUSINESS_INFO.telHref}
              className="font-mono font-semibold text-[#10E88A] hover:underline"
            >
              {BUSINESS_INFO.phoneDisplay}
            </a>{' '}
            for exact street landmarks and current opening hours before visiting.
          </p>
        </div>

        <div className="mt-10 grid items-stretch gap-8 lg:grid-cols-12">
          {/* Address & Landmark Details Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D111A] p-6 sm:p-7 lg:col-span-5">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                  <MapPin className="h-4 w-4 text-[#00D4FF]" aria-hidden="true" />
                  <span>Confirmed Area</span>
                </div>
                <p className="mt-2 text-base font-semibold text-slate-100">
                  {BUSINESS_INFO.location.fullLocation}
                </p>
              </div>

              <div className="border-t border-white/10 pt-5">
                <p className="text-xs font-medium text-[#A855F7]">
                  Editable Address Placeholder
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {BUSINESS_INFO.location.streetPlaceholder}
                </p>
              </div>

              <div className="border-t border-white/10 pt-5">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-[#10E88A]" aria-hidden="true" />
                  <span>Operating Hours Placeholder</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {BUSINESS_INFO.location.hoursPlaceholder}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
              <a
                href={BUSINESS_INFO.location.googleMapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#05080F] transition-all duration-150 hover:bg-[#47E3FF] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>Open in Google Maps</span>
              </a>

              <a
                href={BUSINESS_INFO.telHref}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#10E88A]/60 hover:text-[#10E88A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10E88A]"
              >
                <Phone className="h-4 w-4 text-[#10E88A]" aria-hidden="true" />
                <span>Call for Landmark</span>
              </a>
            </div>
          </div>

          {/* Embedded Google Maps Location Placeholder */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div className="text-xs text-slate-300">
                <span className="font-semibold text-white">Google Maps Embed Placeholder</span>
                <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                <span>Centered on Alanganallur, Madurai</span>
              </div>
              <a
                href={BUSINESS_INFO.location.googleMapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#00D4FF] hover:underline"
              >
                <span>View Larger Map</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            <div className="relative min-h-[340px] flex-1 bg-[#0B101B]">
              <iframe
                title="Sasx Gaming — Alanganallur, Madurai, Tamil Nadu Map Placeholder"
                src={BUSINESS_INFO.location.googleMapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full min-h-[340px] w-full border-0 contrast-110 invert-[0.9] hue-rotate-180 saturate-90"
              />
            </div>

            <div className="border-t border-white/10 bg-[#0A0E17] px-5 py-3 text-xs text-slate-400">
              Replace the embed query URL in <span className="font-mono text-slate-300">src/data/businessContent.ts</span> once your exact Google Business Profile pin is published.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

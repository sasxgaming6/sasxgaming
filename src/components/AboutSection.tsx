import { PhoneCall } from 'lucide-react';
import { ABOUT_CONTENT, BUSINESS_INFO, buildWhatsAppUrl } from '../data/businessContent';
import { SafeImage } from './SafeImage';

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 border-b border-white/10 bg-[#07090F] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Narrative Column */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-semibold text-[#A855F7]">About Sasx Gaming</p>
              <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
                {ABOUT_CONTENT.heading}
              </h2>
              <p className="mt-4 text-base font-medium leading-relaxed text-slate-200 sm:text-lg">
                {ABOUT_CONTENT.lead}
              </p>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                {ABOUT_CONTENT.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            {/* Grounded Verified Facts Grid */}
            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
              {ABOUT_CONTENT.highlights.map((item) => (
                <div key={item.label} className="rounded-xl border border-white/10 bg-[#0D111A] p-4">
                  <p className="text-xs font-medium text-slate-400">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href={buildWhatsAppUrl('Hello Sasx Gaming, I would like to learn more about your gaming centre in Alanganallur.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:border-[#A855F7] hover:bg-[#A855F7]/25 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
              >
                <span>Message on WhatsApp</span>
              </a>
              <a
                href={BUSINESS_INFO.telHref}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-slate-300 transition-colors hover:text-[#00D4FF] whitespace-nowrap shrink-0"
              >
                <PhoneCall className="h-4 w-4 text-[#00D4FF]" aria-hidden="true" />
                <span className="font-mono tabular-nums">{BUSINESS_INFO.phoneDisplay}</span>
              </a>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A]">
              <div className="relative flex-1 overflow-hidden aspect-[16/10] lg:aspect-auto">
                <SafeImage
                  src={ABOUT_CONTENT.imageSrc}
                  alt={ABOUT_CONTENT.imageAlt}
                  fallbackTitle="Sasx Gaming Lounge"
                  className="h-full w-full object-cover object-center transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 text-xs text-slate-400">
                <span>Sasx Gaming · Venue Interior Preview</span>
                <span>Alanganallur, Madurai</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

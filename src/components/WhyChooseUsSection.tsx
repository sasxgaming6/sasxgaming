import { Gamepad2, Headphones, MapPin, Users } from 'lucide-react';
import { WHY_CHOOSE_US, type ExperiencePillar } from '../data/businessContent';

const PILLAR_ICONS = [Headphones, MapPin, Users, Gamepad2];

const PILLAR_ACCENTS: Record<ExperiencePillar['accent'], string> = {
  blue: 'text-[#00D4FF] border-[#00D4FF]/25 bg-[#00D4FF]/10',
  purple: 'text-[#A855F7] border-[#A855F7]/25 bg-[#A855F7]/10',
  green: 'text-[#10E88A] border-[#10E88A]/25 bg-[#10E88A]/10',
};

export function WhyChooseUsSection() {
  return (
    <section
      id="why-choose-us"
      className="scroll-mt-20 border-b border-white/10 bg-[#090C14] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Intro Column */}
          <div className="lg:col-span-4">
            <p className="text-sm font-semibold text-[#A855F7]">Why Choose Us</p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              Built Around Real Players &amp; Friendly Sessions
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              Great gaming centres are defined by comfort, focus, and community. Sasx Gaming prioritizes an approachable, energetic environment for every visitor in Alanganallur and Madurai.
            </p>
          </div>

          {/* Right 2x2 Pillars */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
            {WHY_CHOOSE_US.map((pillar, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              const accentClass = PILLAR_ACCENTS[pillar.accent];

              return (
                <div
                  key={pillar.index}
                  className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/20"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${accentClass}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-500">
                      {pillar.index}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-lg font-bold text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

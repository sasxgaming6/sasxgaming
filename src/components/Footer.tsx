import { MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { BUSINESS_INFO, buildWhatsAppUrl } from '../data/businessContent';

interface FooterProps {
  onOpenAdmin: () => void;
}

const FOOTER_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About Us', href: '#about' },
  { label: 'Consoles & Rates', href: '#consoles' },
  { label: 'Book a Slot', href: '#booking' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Location', href: '#location' },
  { label: 'Contact', href: '#contact' },
];

export function Footer({ onOpenAdmin }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#05070C] py-12 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <a href="#home" className="font-display text-xl font-bold tracking-tight text-white">
              Sasx <span className="text-[#00D4FF]">Gaming</span>
            </a>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              {BUSINESS_INFO.category} serving players and gaming communities in {BUSINESS_INFO.location.fullLocation}.
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A855F7] hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Owner Admin Page</span>
            </button>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-white">Navigation</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm md:grid-cols-1">
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-slate-400 transition-colors hover:text-[#00D4FF]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-white">Reach Us</p>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" aria-hidden="true" />
                <span>{BUSINESS_INFO.location.fullLocation}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#10E88A]" aria-hidden="true" />
                <a
                  href={BUSINESS_INFO.telHref}
                  className="font-mono font-semibold tabular-nums text-white hover:text-[#10E88A]"
                >
                  {BUSINESS_INFO.phoneInternational}
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-[#10E88A]" aria-hidden="true" />
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 transition-colors hover:text-[#10E88A]"
                >
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {currentYear} {BUSINESS_INFO.name}. All rights reserved.</p>
          <p>{BUSINESS_INFO.location.town}, {BUSINESS_INFO.location.district}, {BUSINESS_INFO.location.state}</p>
        </div>
      </div>
    </footer>
  );
}

import { useState, type FormEvent } from 'react';
import { Check, Copy, MessageCircle, Phone, Send } from 'lucide-react';
import { BUSINESS_INFO, buildWhatsAppUrl } from '../data/businessContent';

export function ContactSection() {
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState('Racing Simulator Session');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedPayload, setSubmittedPayload] = useState<{
    name: string;
    whatsappHref: string;
  } | null>(null);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(BUSINESS_INFO.phoneDisplay);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const digitsOnly = phone.replace(/\D/g, '');
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    if (digitsOnly.length < 10) {
      setError('Please enter a valid 10-digit contact number.');
      return;
    }

    setError(null);

    const formattedText = [
      `Hello Sasx Gaming!`,
      `Name: ${trimmedName}`,
      `Phone: ${phone.trim()}`,
      `Topic: ${interest}`,
      trimmedMessage ? `Message: ${trimmedMessage}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    setSubmittedPayload({
      name: trimmedName,
      whatsappHref: buildWhatsAppUrl(formattedText),
    });
  };

  return (
    <section id="contact" className="scroll-mt-20 border-b border-white/10 bg-[#090C14] gaming-grid-bg py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Direct Call & WhatsApp Column */}
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-[#10E88A]">Contact Sasx Gaming</p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              Call Directly or Connect on WhatsApp
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Have questions about available gaming stations, squad bookings, or directions in Alanganallur? Reach us directly on our official number.
            </p>

            {/* Primary Phone Card */}
            <div className="mt-7 rounded-2xl border border-white/10 bg-[#0D111A] p-6">
              <p className="text-xs font-medium text-slate-400">Official Phone Number</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={BUSINESS_INFO.telHref}
                  className="font-mono text-2xl font-bold tracking-tight tabular-nums text-white transition-colors hover:text-[#00D4FF] sm:text-3xl"
                >
                  {BUSINESS_INFO.phoneDisplay}
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#00D4FF]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10E88A]" aria-hidden="true" />
                      <span className="text-[#10E88A]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Number</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={BUSINESS_INFO.telHref}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#00D4FF] px-4 py-2.5 text-sm font-bold text-[#05080F] transition-all duration-150 hover:bg-[#47E3FF] btn-glow-blue whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Call Now</span>
                </a>

                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#10E88A]/50 bg-[#10E88A]/15 px-4 py-2.5 text-sm font-bold text-[#10E88A] transition-all duration-150 hover:border-[#10E88A] hover:bg-[#10E88A]/25 btn-glow-green whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10E88A]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp Us</span>
                </a>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-[#0D111A] p-5 text-sm text-slate-300">
              <p className="text-xs font-medium text-[#A855F7]">Additional Contact Details</p>
              <p className="mt-1.5">
                Location: <span className="font-medium text-white">{BUSINESS_INFO.location.fullLocation}</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Email / Social links placeholder — add official handles in <span className="font-mono text-slate-300">src/data/businessContent.ts</span> when ready.
              </p>
            </div>
          </div>

          {/* Right Inquiry Form Column */}
          <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 sm:p-8 lg:col-span-7">
            <h3 className="font-display text-xl font-bold text-white">
              Quick Visit &amp; Session Inquiry
            </h3>
            <p className="mt-1.5 text-sm text-slate-400">
              Prepare a quick message below and send it straight to Sasx Gaming via WhatsApp.
            </p>

            {submittedPayload ? (
              <div className="mt-6 rounded-xl border border-[#10E88A]/35 bg-[#10E88A]/10 p-6">
                <p className="font-display text-lg font-bold text-white">
                  Inquiry Ready for {submittedPayload.name}
                </p>
                <p className="mt-2 text-sm text-slate-200">
                  Your message has been formatted for Sasx Gaming on WhatsApp (+91 {BUSINESS_INFO.phoneDisplay}). Click below to open WhatsApp and send it, or call directly.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    href={submittedPayload.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#10E88A] px-5 py-2.5 text-sm font-bold text-[#05080F] transition-colors hover:bg-[#3DF0A3]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Send on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedPayload(null);
                      setName('');
                      setPhone('');
                      setMessage('');
                    }}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Write Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-300">
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      required
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#07090F] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none focus:ring-1 focus:ring-[#00D4FF]"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-300">
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#07090F] px-4 py-3 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none focus:ring-1 focus:ring-[#00D4FF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-interest" className="block text-xs font-semibold text-slate-300">
                    What Are You Looking For?
                  </label>
                  <select
                    id="contact-interest"
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/15 bg-[#07090F] px-4 py-3 text-sm text-white focus:border-[#00D4FF] focus:outline-none focus:ring-1 focus:ring-[#00D4FF]"
                  >
                    <option value="Racing Simulator Session">Racing Simulator Session</option>
                    <option value="PS4 Session Inquiry">PS4 Session Inquiry</option>
                    <option value="PS2 Classic Session">PS2 Classic Session</option>
                    <option value="Tournament / Group Booking">Tournament / Group Booking</option>
                    <option value="Visit & Landmark Directions">Visit &amp; Landmark Directions</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-300">
                    Message (Optional)
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about available stations, preferred time, or group size..."
                    className="mt-2 w-full rounded-xl border border-white/15 bg-[#07090F] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00D4FF] focus:outline-none focus:ring-1 focus:ring-[#00D4FF]"
                  />
                </div>

                {error && (
                  <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#A855F7] px-6 py-3 text-sm font-bold text-white transition-all duration-150 hover:bg-[#B975F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Prepare WhatsApp Inquiry</span>
                  </button>
                  <p className="text-xs text-slate-400">
                    Or call directly at{' '}
                    <a href={BUSINESS_INFO.telHref} className="font-mono text-[#00D4FF] hover:underline">
                      {BUSINESS_INFO.phoneDisplay}
                    </a>
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

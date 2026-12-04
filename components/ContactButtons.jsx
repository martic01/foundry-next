'use client';

import { Mail, MessageCircle } from 'lucide-react';

// A pointing hand (finger up) drawn here so it never depends on an icon pack version.
function PointingHand({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 14a8 8 0 0 1-8 8" />
      <path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
      <path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1" />
      <path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10" />
      <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </svg>
  );
}

// WhatsApp and email as large gold buttons, with a hand that pokes up at them to say "press here".
export default function ContactButtons({ email, whatsapp, whatsappUrl, subject = 'Enquiry', tabIndex }) {
  return (
    <div className="relative flex flex-col gap-2 pb-9 pt-1">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={tabIndex}
        className="contact-pulse flex items-center gap-3 rounded-xl bg-[#e8c36a] px-4 py-2.5 text-left text-black shadow-lg transition hover:brightness-110 active:scale-[0.98]"
      >
        <MessageCircle className="h-5 w-5 flex-shrink-0" />
        <span className="min-w-0 leading-tight">
          <span className="block text-sm font-extrabold">Chat on WhatsApp</span>
          <span className="block truncate text-xs font-semibold opacity-75">{whatsapp}</span>
        </span>
      </a>
      <a
        href={`mailto:${email}?subject=${encodeURIComponent(subject)}`}
        tabIndex={tabIndex}
        className="flex items-center gap-3 rounded-xl border-2 border-[#e8c36a] bg-black/40 px-4 py-2.5 text-left text-[#e8c36a] shadow-lg transition hover:bg-[#e8c36a]/15 active:scale-[0.98]"
      >
        <Mail className="h-5 w-5 flex-shrink-0" />
        <span className="min-w-0 leading-tight">
          <span className="block text-sm font-extrabold">Send an email</span>
          <span className="block truncate text-xs font-semibold opacity-80">{email}</span>
        </span>
      </a>
      <span className="contact-hand pointer-events-none absolute bottom-0 right-6 flex items-center gap-1.5 text-[#e8c36a] drop-shadow-[0_2px_6px_rgba(0,0,0,.7)]" aria-hidden="true">
        <span className="text-[0.65rem] font-bold uppercase tracking-widest">Tap here</span>
        <PointingHand className="h-9 w-9" />
      </span>
    </div>
  );
}

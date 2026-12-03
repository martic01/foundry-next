import { UserSearch, GraduationCap, ScrollText, Banknote, ClipboardCheck, Network, Mail, MessageCircle } from 'lucide-react';
import { whatsappLink } from '../lib/site-contacts';
import { COURSES } from '../lib/courses';
import HrTour from './HrTour';

const TOPICS = [
  { icon: UserSearch, title: 'Recruitment & staffing', text: 'Writing the job, sourcing candidates, shortlisting and following every applicant through to an offer.' },
  { icon: GraduationCap, title: 'HR training & certification', text: 'Live sessions on recruitment, onboarding and employee relations, with hands-on HR tools.' },
  { icon: ScrollText, title: 'Policies & handbooks', text: 'Employment contracts, staff handbooks and codes of conduct that everyone can follow.' },
  { icon: Banknote, title: 'Payroll & compliance', text: 'Payroll support, pension and tax guidance, and tidy staff and leave records.' },
  { icon: ClipboardCheck, title: 'Performance management', text: 'Appraisal systems and feedback routines that help people grow and stay.' },
  { icon: Network, title: 'Strategy & outsourced HR', text: 'HR audits, workforce planning and outsourced HR support for growing businesses.' }
];

export default function HrSection({ contacts }) {
  const whatsappUrl = whatsappLink(contacts.whatsapp);
  return (
    <HrTour contacts={contacts} whatsappUrl={whatsappUrl}>
      <StaticHr contacts={contacts} whatsappUrl={whatsappUrl} />
    </HrTour>
  );
}

// The plain version: shown while loading, with reduced motion, or without canvas.
function StaticHr({ contacts, whatsappUrl }) {
  const hr = COURSES.hr;
  return (
    <section id="hr" className="bg-surface py-16">
      <div className="mx-auto max-w-6xl px-6">
        <p className="eyebrow mb-3">HR</p>
        <h2 className="fluid-h2 mb-3 max-w-2xl font-display font-extrabold text-ink">{hr.tagline}</h2>
        <p className="mb-8 max-w-2xl text-sm text-inkdim">Everything a good HR team does, from hiring to people strategy.</p>
        <div className="grid gap-6 md:grid-cols-3">
          {TOPICS.map((t) => (
            <div key={t.title} className="card flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand"><t.icon className="h-5 w-5" strokeWidth={2} /></span>
                <h3 className="font-display font-extrabold text-ink">{t.title}</h3>
              </div>
              <p className="text-sm text-inkdim">{t.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-inkdim">
          <a href={`mailto:${contacts.email}?subject=${encodeURIComponent('HR services')}`} className="inline-flex items-center gap-1.5 hover:text-ink"><Mail className="h-3.5 w-3.5" /> {contacts.email}</a>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink"><MessageCircle className="h-3.5 w-3.5" /> {contacts.whatsapp}</a>
        </p>
      </div>
    </section>
  );
}

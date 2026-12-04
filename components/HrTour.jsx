'use client';

import { UserSearch, MessagesSquare, GraduationCap, ScrollText, Banknote, Network } from 'lucide-react';
import SceneTour from './SceneTour';
import ContactButtons from './ContactButtons';

const smooth = (t) => t * t * (3 - 2 * t);
const cl = (v) => Math.min(1, Math.max(0, v));

// Loaded lazily: the scene pulls in the baked 3D models.
const load = async () => {
  const m = await import('../lib/room3d/hr');
  return {
    build: m.buildHr,
    path: m.HR_PATH,
    opens: (p) => [0, smooth(cl((p - 0.02) / 0.1)) * 1.1, 0], // the entrance doors open as you arrive
    handsAlpha: (p) => 1 - smooth(cl((p - 0.06) / 0.1)),
    handsRise: (p) => 0.22 * (1 - smooth(cl(p / 0.03)))
  };
};

// A showcase of what HR does. Every stage carries the email and WhatsApp buttons.
export default function HrTour({ contacts, whatsappUrl, children }) {
  const stages = [
    { id: 'recruit', from: 0.16, to: 0.27, hold: 0.24, side: 'right', noCta: true, icon: UserSearch, title: 'Recruitment & staffing', text: 'Finding the right people: writing the job, sourcing candidates, shortlisting and tracking every applicant from first contact to offer.' },
    { id: 'interview', from: 0.29, to: 0.37, hold: 0.35, side: 'left', noCta: true, icon: MessagesSquare, title: 'Interviews & onboarding', text: 'Structured interviews, fair scoring and a warm start for new staff, so good hires stay and settle in quickly.' },
    { id: 'training', from: 0.4, to: 0.52, hold: 0.48, side: 'left', noCta: true, icon: GraduationCap, title: 'HR training & certification', text: 'Live sessions on recruitment, onboarding and employee relations, plus hands-on tools like an applicant tracking system, an HR information system and performance software.' },
    { id: 'policies', from: 0.55, to: 0.66, hold: 0.62, side: 'right', noCta: true, icon: ScrollText, title: 'Policies & handbooks', text: 'Clear employment contracts, staff handbooks and codes of conduct that protect the company and tell everyone what to expect.' },
    { id: 'payroll', from: 0.69, to: 0.8, hold: 0.76, side: 'left', noCta: true, icon: Banknote, title: 'Payroll & compliance', text: 'Accurate payroll support, pension and tax guidance, leave records and tidy staff files, so nothing is missed when the auditors come.' },
    {
      id: 'people', from: 0.84, to: 1.3, hold: 0.98, side: 'right', noCta: true, icon: Network, title: 'People. Strategy. Impact.',
      text: 'Performance and appraisal systems, HR audits, workforce planning and outsourced HR support for small and growing businesses.',
    }
  ].map((st) => ({ ...st, extra: <ContactButtons email={contacts.email} whatsapp={contacts.whatsapp} whatsappUrl={whatsappUrl} subject={`HR services: ${st.title}`} /> }));
  const intro = {
    eyebrow: 'HR', to: 0.14,
    title: 'Everything a good HR team does, from hiring to people strategy',
    body: <p className="text-sm text-white/85">Training and complete HR services for people and organisations. Scroll to walk through the office.</p>
  };
  return (
    <SceneTour id="hr" label="HR: recruitment, training, policies, payroll and people strategy" load={load} intro={intro} stages={stages} address="" links={null} height="520vh">
      {children}
    </SceneTour>
  );
}

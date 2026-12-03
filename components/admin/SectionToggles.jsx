'use client';

import { useState, useTransition } from 'react';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { setSiteSection } from '../../app/admin/actions';

const ITEMS = [
  { key: 'hr', title: 'HR showcase', text: 'A 3D walk through an HR office: recruitment, training, policies, payroll and people strategy.' },
  { key: 'workspace', title: 'Workspace', text: 'The 3D tour of the co-working floor, meeting room and virtual office, with its enquiry buttons.' },
  { key: 'event', title: 'Event center', text: 'The write-up and 3D tour of the open-air event space for birthdays, Valentine dinners and mini events.' }
];

export default function SectionToggles({ values }) {
  const [state, setState] = useState(values);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({ text: '', kind: '' });
  const [, startTransition] = useTransition();

  function flip(key) {
    const next = !state[key];
    setBusy(key);
    setMsg({ text: '', kind: '' });
    startTransition(async () => {
      try {
        const res = await setSiteSection(key, next);
        if (res?.error) setMsg({ text: res.error, kind: 'error' });
        else {
          setState(res.sections);
          setMsg({ text: `${ITEMS.find((i) => i.key === key).title} is now ${next ? 'shown' : 'hidden'}. The homepage updates within a minute.`, kind: 'ok' });
        }
      } catch {
        setMsg({ text: 'Couldn’t reach the server. Check your connection and try again.', kind: 'error' });
      }
      setBusy('');
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-inkdim">
        Choose which optional sections visitors see on the homepage. All three are <strong className="text-ink">hidden until you turn them on</strong>.
        Hiding a section only removes it from the page: its contact details and text are kept.
      </p>
      {ITEMS.map((it) => {
        const on = !!state[it.key];
        return (
          <div key={it.key} className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                {on ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-inkdim" />} {it.title}
                <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${on ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-surfaceMuted text-inkdim'}`}>{on ? 'Shown' : 'Hidden'}</span>
              </p>
              <p className="mt-1 text-xs text-inkdim">{it.text}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={`${on ? 'Hide' : 'Show'} ${it.title}`}
              disabled={busy === it.key}
              onClick={() => flip(it.key)}
              className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition disabled:opacity-60 ${on ? 'bg-emerald-500' : 'bg-line'}`}
            >
              {busy === it.key
                ? <Loader2 className="mx-auto h-4 w-4 animate-spin text-white" />
                : <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />}
            </button>
          </div>
        );
      })}
      {msg.text && <p className={`text-xs ${msg.kind === 'error' ? 'text-red-600' : 'text-emerald-600'}`} role="status">{msg.text}</p>}
    </div>
  );
}

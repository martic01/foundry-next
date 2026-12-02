'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, CheckCircle2, AlertTriangle, ShieldAlert, Loader2, Trash2 } from 'lucide-react';
import Tabs from '../Tabs';
import { saveCapacityLimits, refreshCapacity, freeUpSpace } from '../../app/capacity-actions';

const PLAN_PRESETS = { free: { dbMb: 500, storageMb: 1024, users: 50000 }, pro: { dbMb: 8192, storageMb: 102400, users: 100000 } };

function bytes(n) {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${Math.round(n / 1024 ** 2)} MB`;
  return `${Math.round(n / 1024)} KB`;
}
const val = (x, n) => (x.fmt === 'bytes' ? bytes(n) : Number(n).toLocaleString('en-GB'));
const tone = (pct, l) => (pct >= l.protectPct ? 'bg-red-500' : pct >= l.alertPct ? 'bg-amber-500' : 'bg-emerald-500');
const txt = (pct, l) => (pct >= l.protectPct ? 'text-red-600' : pct >= l.alertPct ? 'text-amber-600' : 'text-emerald-600');

function Bar({ x, limits }) {
  const pct = Math.min(100, x.pct);
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-ink">{x.label}</span>
        <span className="whitespace-nowrap text-xs text-inkdim">{val(x, x.now)} / {val(x, x.limit)} · <strong className={txt(x.pct, limits)}>{x.pct < 1 && x.now > 0 ? '<1' : Math.round(x.pct)}%</strong></span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-surfaceMuted">
        <div className={`h-full rounded-full transition-all ${tone(x.pct, limits)}`} style={{ width: `${Math.max(pct, x.now > 0 ? 1.5 : 0)}%` }} />
        <span className="absolute inset-y-0 w-0.5 bg-ink/50" style={{ left: `${limits.alertPct}%` }} title={`Alert at ${limits.alertPct}%`} />
        <span className="absolute inset-y-0 w-0.5 bg-ink/70" style={{ left: `${limits.protectPct}%` }} title={`Protect at ${limits.protectPct}%`} />
      </div>
    </div>
  );
}

function Tile({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-inkdim">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold text-ink">{value}</p>
      {sub && <p className="text-xs text-inkdim">{sub}</p>}
    </div>
  );
}

function Chart({ f, limits }) {
  const W = 560, H = 220, L = 40, R = 12, T = 12, B = 26;
  const maxY = Math.max(110, ...f.series.map((s) => s.pct));
  const x = (d) => L + (d / 90) * (W - L - R);
  const y = (p) => T + (1 - Math.min(p, maxY) / maxY) * (H - T - B);
  const path = f.series.map((s, i) => `${i ? 'L' : 'M'}${x(s.d).toFixed(1)} ${y(s.pct).toFixed(1)}`).join(' ');
  const lines = [[100, 'limit', '#ef4444'], [limits.protectPct, `protect ${limits.protectPct}%`, '#f97316'], [limits.alertPct, `alert ${limits.alertPct}%`, '#eab308']];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Projected ${f.label} for the next 90 days`}>
      {[0, 25, 50, 75, 100].map((p) => <g key={p}><line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke="currentColor" opacity="0.12" /><text x={L - 6} y={y(p) + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.6">{p}%</text></g>)}
      {lines.map(([p, name, c]) => <g key={name}><line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke={c} strokeDasharray="5 4" /><text x={W - R} y={y(p) - 3} textAnchor="end" fontSize="10" fill={c}>{name}</text></g>)}
      <path d={path} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinejoin="round" />
      {[['today', 0], ['+45d', 45], ['+90d', 90]].map(([t, d]) => <text key={t} x={x(d)} y={H - 6} textAnchor={d === 0 ? 'start' : d === 90 ? 'end' : 'middle'} fontSize="10" fill="currentColor" opacity="0.6">{t}</text>)}
    </svg>
  );
}

export default function CapacityPanel({ limits, list, level, top, counts, fc, firstProtect, updatedAt }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [pick, setPick] = useState(fc[0]?.key || 'db');
  const [form, setForm] = useState({ ...limits });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const run = (fn, ok) => start(async () => {
    setMsg({ kind: '', text: '' });
    const r = await fn();
    if (r?.error) setMsg({ kind: 'error', text: r.error });
    else { setMsg({ kind: 'ok', text: typeof ok === 'function' ? ok(r) : ok }); router.refresh(); }
  });

  const Message = () => msg.text ? <p role="alert" className={`mt-3 rounded-lg border px-3 py-2 text-sm ${msg.kind === 'error' ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300' : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>{msg.text}</p> : null;

  const banner = level === 'ok'
    ? { cls: 'border-emerald-400/60 bg-emerald-500/10', icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />, title: 'All healthy' }
    : level === 'alert'
      ? { cls: 'border-amber-500/60 bg-amber-500/10', icon: <AlertTriangle className="h-5 w-5 text-amber-600" />, title: 'Getting full' }
      : { cls: 'border-red-500/60 bg-red-500/10', icon: <ShieldAlert className="h-5 w-5 text-red-600" />, title: 'Protect level reached' };

  const status = (
    <div className="space-y-4">
      <div className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${banner.cls}`}>
        <div className="flex items-start gap-3">
          {banner.icon}
          <div>
            <p className="font-display text-lg font-extrabold text-ink">{banner.title}</p>
            <p className="text-xs text-inkdim">{top ? `Highest: ${top.label} at ${Math.round(top.pct)}%` : ''} · alert at {limits.alertPct}%, protect at {limits.protectPct}%</p>
          </div>
        </div>
        <button type="button" onClick={() => run(refreshCapacity, 'Measured again.')} disabled={pending} aria-label="Measure again" className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-line text-ink hover:bg-surfaceMuted">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </button>
      </div>
      <Message />
      {list.map((x) => <Bar key={x.key} x={x} limits={limits} />)}
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Registered students" value={counts.students.toLocaleString('en-GB')} />
        <Tile label="New this week" value={counts.newWeek.toLocaleString('en-GB')} />
        <Tile label="Writing exam now" value={counts.examLive} />
        <Tile label="Exams started, 24h" value={counts.attemptsToday} />
      </div>
      <p className="text-xs text-inkdim">Measured {updatedAt} (Lagos time). Database size, file storage and student counts are exact. Bandwidth and compute are not measured here: check them in the Supabase dashboard under Usage.</p>
    </div>
  );

  const cur = fc.find((f) => f.key === pick) || fc[0];
  const forecastTab = (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-extrabold text-brand">When will we hit the limits?</h2>
      {firstProtect ? (
        <div className="rounded-xl border border-red-500/50 bg-red-500/10 p-4">
          <p className="font-display text-base font-bold text-ink">First to reach protect level: {firstProtect.label}</p>
          <p className="text-sm text-inkdim">Around {firstProtect.date}, about {Math.round(firstProtect.days)} days from now, at today&apos;s pace.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-line bg-surface p-4 text-sm text-inkdim">{counts.samples < 3 ? 'Not enough history yet. A reading is saved about every 30 minutes, so a forecast appears after about a day.' : 'Nothing is growing fast enough to reach the protect level soon.'}</div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Sign-ups / day" value={counts.signupsPerDay} sub="average, last 7 days" />
        <Tile label="Usage samples" value={counts.samples} sub="saved every ~30 min" />
      </div>
      {cur && (
        <div className="rounded-xl border border-line bg-surface p-4">
          <h3 className="mb-3 font-display text-base font-bold text-brand">Projected usage, next 90 days</h3>
          <div className="mb-3 flex flex-wrap gap-2">
            {fc.map((f) => <button key={f.key} type="button" onClick={() => setPick(f.key)} className={`rounded-full border px-3 py-1.5 text-sm ${pick === f.key ? 'border-brand bg-brand text-white' : 'border-line text-ink'}`}>{f.label.split(' (')[0]}</button>)}
          </div>
          <div className="text-ink"><Chart f={cur} limits={limits} /></div>
          {!cur.enough && <p className="mt-2 text-xs text-inkdim">The line is flat until there is at least half a day of history.</p>}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[30rem] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-inkdim"><tr><th className="p-3">Resource</th><th className="p-3">Now</th><th className="p-3">Growth / day</th><th className="p-3">Alert</th><th className="p-3">Protect</th><th className="p-3">Limit</th></tr></thead>
          <tbody>
            {fc.map((f) => (
              <tr key={f.key} className="border-t border-line">
                <td className="p-3 font-medium text-ink">{f.label.split(' (')[0]}</td>
                <td className="p-3">{Math.round(f.pct)}%</td>
                <td className="p-3">{f.perDay == null ? 'n/a' : f.fmt === 'bytes' ? bytes(Math.max(0, f.perDay)) : Math.round(f.perDay * 10) / 10}</td>
                <td className="p-3">{f.alertDate || '-'}</td><td className="p-3">{f.protectDate || '-'}</td><td className="p-3">{f.limitDate || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const protection = (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-ink">
        <h2 className="mb-2 font-display text-lg font-extrabold">How protection works</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-inkdim">
          <li><strong className="text-ink">At {limits.alertPct}% (alert):</strong> every admin gets a notification, once a day for each resource, with a link to this page.</li>
          <li><strong className="text-ink">At {limits.protectPct}% (protect level):</strong> the same notification, and the normal clean-up runs by itself (old camera and voice files under your retention days, expired content, unfinished payment attempts). Nothing extra is deleted.</li>
          <li><strong className="text-ink">At 100%:</strong> the host starts refusing writes, so exams could fail. Do not let it get here: upgrade the plan or free space first.</li>
        </ul>
      </div>
      <div className="rounded-xl border border-line bg-surface p-4">
        <h3 className="mb-1 font-display text-base font-bold text-ink">Free up space now</h3>
        <p className="mb-3 text-sm text-inkdim">Runs the clean-up straight away. It follows your retention days (Admin, Exams) and only removes what the daily clean-up would remove.</p>
        <button type="button" disabled={pending} onClick={() => run(freeUpSpace, (r) => `Done. Removed ${r.messages || 0} expired announcements, ${r.links || 0} class links and ${r.videos || 0} videos, plus old exam files and unfinished payment attempts.`)} className="cta-btn">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Free up space
        </button>
        <Message />
      </div>
      <div className="rounded-xl border border-line bg-surface p-4 text-sm text-inkdim">
        <h3 className="mb-1 font-display text-base font-bold text-ink">Other ways to make room</h3>
        <ul className="list-disc space-y-1 pl-5"><li>Lower the days camera pictures are kept (Admin, Exams).</li><li>Delete old camera pictures you no longer need from an exam record.</li><li>Upgrade the Supabase plan before a big exam week.</li></ul>
      </div>
    </div>
  );

  const field = (k, label, hint) => (
    <label className="block text-xs font-medium uppercase tracking-wide text-inkdim">{label}
      <input type="number" inputMode="numeric" min="1" value={form[k]} onChange={(e) => { set(k, e.target.value); if (['dbMb', 'storageMb', 'users'].includes(k)) set('plan', 'custom'); }} className="field mt-1 normal-case" />
      {hint && <span className="mt-1 block text-[11px] normal-case text-inkdim">{hint}</span>}
    </label>
  );
  const limitsTab = (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-surface p-4">
        <h2 className="mb-2 font-display text-lg font-extrabold text-ink">Your plan</h2>
        <div className="mb-3 flex flex-wrap gap-2">
          {[['free', 'Supabase Free'], ['pro', 'Supabase Pro'], ['custom', 'Custom']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setForm((f) => ({ ...f, plan: k, ...(PLAN_PRESETS[k] || {}) }))} className={`rounded-full border px-3 py-1.5 text-sm ${form.plan === k ? 'border-brand bg-brand text-white' : 'border-line text-ink'}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {field('dbMb', 'Database size limit (MB)', 'Free: 500. Pro: 8,192.')}
          {field('storageMb', 'File storage limit (MB)', 'Free: 1,024. Pro: 102,400.')}
          {field('users', 'Student accounts limit', 'Monthly active users on your plan.')}
          {field('examLive', 'Students writing at once', 'Your own comfortable number. See the note on exam load.')}
          {field('alertPct', 'Alert at (%)', 'Admins are notified.')}
          {field('protectPct', 'Protect at (%)', 'Clean-up runs by itself.')}
        </div>
        <button type="button" disabled={pending} onClick={() => run(() => saveCapacityLimits(form), 'Saved.')} className="cta-btn mt-4">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save limits</button>
        <Message />
      </div>
    </div>
  );

  return (
    <Tabs defaultKey="status" tabs={[
      { key: 'status', label: 'Status', content: status },
      { key: 'forecast', label: 'Forecast', content: forecastTab },
      { key: 'protection', label: 'Protection', content: protection },
      { key: 'limits', label: 'Limits', content: limitsTab }
    ]} />
  );
}

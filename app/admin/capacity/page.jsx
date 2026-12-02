import { createAdminClient } from '../../../lib/supabase/admin';
import { getLimits, measure, resources, overall, forecast, getSamples, takeSample } from '../../../lib/capacity';
import CapacityPanel from '../../../components/admin/CapacityPanel';

export const metadata = { title: 'Capacity — The Foundry' };
export const dynamic = 'force-dynamic';

const fmtDate = (days) => (days == null ? null : new Date(Date.now() + days * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }));

export default async function AdminCapacity() {
  const db = createAdminClient(); // the admin layout has already checked this person is an admin
  const limits = await getLimits(db);
  let m;
  try { m = await measure(db); } catch { m = null; }
  if (!m) {
    return (
      <div>
        <p className="eyebrow mb-2">Capacity</p>
        <h1 className="mb-2 font-display text-2xl font-extrabold text-ink">Capacity</h1>
        <p className="rounded-lg border border-amber-500/60 bg-amber-100 p-4 text-sm font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-100">Run <code>supabase/19-capacity.sql</code> in the Supabase SQL editor first. Then this page shows how full your database and storage are.</p>
      </div>
    );
  }
  await takeSample(db); // keeps the history growing whenever an admin looks (throttled)
  const samples = await getSamples(db, 60);
  const list = resources(limits, m);
  const { level, top } = overall(list, limits);
  const fc = forecast(list, samples, limits).map((f) => ({ ...f, alertDate: fmtDate(f.alertIn), protectDate: fmtDate(f.protectIn), limitDate: fmtDate(f.limitIn) }));
  const firstProtect = [...fc].filter((f) => f.protectIn != null).sort((a, b) => a.protectIn - b.protectIn)[0] || null;
  const signupsPerDay = Math.round((m.newWeek / 7) * 10) / 10;
  return (
    <div>
      <p className="eyebrow mb-2">Capacity</p>
      <h1 className="mb-2 font-display text-2xl font-extrabold text-ink">Capacity</h1>
      <p className="mb-6 text-sm text-inkdim">How full your database, file storage and student limits are, and when they are likely to run out. Set your plan under Limits so the bars are measured against the right numbers.</p>
      <CapacityPanel
        limits={limits}
        list={list}
        level={level}
        top={top ? { label: top.label, pct: top.pct } : null}
        counts={{ students: m.students, newWeek: m.newWeek, examLive: m.exam_live, attemptsToday: m.attemptsToday, signupsPerDay, samples: samples.length }}
        fc={fc}
        firstProtect={firstProtect ? { label: firstProtect.label, days: firstProtect.protectIn, date: firstProtect.protectDate } : null}
        updatedAt={new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' })}
      />
    </div>
  );
}

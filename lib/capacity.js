// Capacity: how full the database, file storage and student limits are, and when they will be reached.
// Server-only: pass the service-role client. Nothing here throws; a missing table gives a clear message.
import { adminIds, notifyUsers } from './exam/notify';
import { purgeOldProof } from './exam/proof';

const MB = 1024 * 1024;
export const PLANS = {
  free: { label: 'Supabase Free', dbMb: 500, storageMb: 1024, users: 50000 },
  pro: { label: 'Supabase Pro', dbMb: 8192, storageMb: 102400, users: 100000 }
};
export const DEFAULT_LIMITS = { plan: 'free', dbMb: 500, storageMb: 1024, users: 50000, examLive: 50, alertPct: 70, protectPct: 90 };
const SAMPLE_EVERY_MS = 25 * 60 * 1000;

const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
export function cleanLimits(v = {}) {
  const alertPct = int(v.alertPct, 10, 95, DEFAULT_LIMITS.alertPct);
  return {
    plan: v.plan === 'pro' ? 'pro' : v.plan === 'custom' ? 'custom' : 'free',
    dbMb: int(v.dbMb, 10, 10_000_000, DEFAULT_LIMITS.dbMb),
    storageMb: int(v.storageMb, 10, 100_000_000, DEFAULT_LIMITS.storageMb),
    users: int(v.users, 10, 100_000_000, DEFAULT_LIMITS.users),
    examLive: int(v.examLive, 1, 1_000_000, DEFAULT_LIMITS.examLive),
    alertPct,
    protectPct: Math.max(alertPct + 1, int(v.protectPct, 20, 99, DEFAULT_LIMITS.protectPct))
  };
}

export async function getLimits(db) {
  try {
    const { data } = await db.from('site_settings').select('value').eq('key', 'capacity').maybeSingle();
    return cleanLimits(data?.value || {});
  } catch { return { ...DEFAULT_LIMITS }; }
}

async function count(q) { const { count: c } = await q; return c || 0; }

// Measures right now. db_bytes/storage_bytes need database file 19.
export async function measure(db) {
  const snap = await db.rpc('capacity_snapshot');
  if (snap.error) throw new Error('missing');
  const day = new Date(Date.now() - 864e5).toISOString();
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const [students, examLive, newWeek, attemptsToday] = await Promise.all([
    count(db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student')),
    count(db.from('exam_attempts').select('id', { count: 'exact', head: true }).eq('status', 'in_progress')),
    count(db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').gte('created_at', week)),
    count(db.from('exam_attempts').select('id', { count: 'exact', head: true }).gte('started_at', day))
  ]);
  return { db_bytes: Number(snap.data?.db_bytes || 0), storage_bytes: Number(snap.data?.storage_bytes || 0), students, exam_live: examLive, newWeek, attemptsToday };
}

export function resources(limits, m) {
  const r = [
    { key: 'db', label: 'Database size', now: m.db_bytes, limit: limits.dbMb * MB, fmt: 'bytes', grows: true },
    { key: 'storage', label: 'File storage (camera pictures, voice, uploads)', now: m.storage_bytes, limit: limits.storageMb * MB, fmt: 'bytes', grows: true },
    { key: 'students', label: 'Registered students', now: m.students, limit: limits.users, fmt: 'num', grows: true },
    { key: 'examLive', label: 'Students writing an exam now', now: m.exam_live, limit: limits.examLive, fmt: 'num', grows: false }
  ];
  return r.map((x) => ({ ...x, pct: x.limit ? (x.now / x.limit) * 100 : 0 }));
}

export function overall(list, limits) {
  const top = [...list].sort((a, b) => b.pct - a.pct)[0];
  const level = !top ? 'ok' : top.pct >= limits.protectPct ? 'protect' : top.pct >= limits.alertPct ? 'alert' : 'ok';
  return { level, top };
}

// Records a usage sample (at most one every ~25 minutes) and, when something is getting full, tells the admins
// once a day and (at the protect level) runs the normal clean-up. Returns { sample, measured } or { error }.
export async function takeSample(db, { force = false } = {}) {
  try {
    const { data: last } = await db.from('capacity_samples').select('at').order('at', { ascending: false }).limit(1).maybeSingle();
    if (!force && last && Date.now() - Date.parse(last.at) < SAMPLE_EVERY_MS) return { skipped: true };
    const m = await measure(db);
    await db.from('capacity_samples').insert({ db_bytes: m.db_bytes, storage_bytes: m.storage_bytes, students: m.students, exam_live: m.exam_live });
    await db.from('capacity_samples').delete().lt('at', new Date(Date.now() - 400 * 864e5).toISOString());
    const limits = await getLimits(db);
    const list = resources(limits, m);
    const { level } = overall(list, limits);
    if (level !== 'ok') {
      const full = list.filter((x) => x.pct >= limits.alertPct);
      const admins = await adminIds(db);
      for (const x of full) {
        const protect = x.pct >= limits.protectPct;
        const title = `${protect ? 'Capacity: protect level' : 'Capacity alert'}: ${x.label} at ${Math.round(x.pct)}%`;
        const { data: dup } = await db.from('notifications').select('id').eq('title', title).gte('created_at', new Date(Date.now() - 864e5).toISOString()).limit(1);
        if (!dup?.length) await notifyUsers(db, admins, { title, body: 'Open Admin, Capacity to see the forecast and free up space.', href: '/admin/capacity', kind: 'update' });
      }
      if (level === 'protect') await purgeOldProof(db); // normal retention rules, nothing extra is deleted
    }
    return { sample: true, measured: m };
  } catch (e) {
    return { error: e?.message === 'missing' ? 'missing' : 'failed' };
  }
}

export async function getSamples(db, days = 60) {
  const { data } = await db.from('capacity_samples').select('at, db_bytes, storage_bytes, students, exam_live').gte('at', new Date(Date.now() - days * 864e5).toISOString()).order('at');
  return data || [];
}

// Straight-line forecast per resource from the saved samples (last 14 days). days until alert / protect / limit.
const FIELD = { db: 'db_bytes', storage: 'storage_bytes', students: 'students' };
export function forecast(list, samples, limits) {
  const t0 = Date.now();
  return list.filter((x) => x.grows).map((x) => {
    const pts = samples.filter((s) => Date.parse(s.at) > t0 - 14 * 864e5).map((s) => [(Date.parse(s.at) - t0) / 864e5, Number(s[FIELD[x.key]])]);
    let slope = null;
    const spanDays = pts.length > 1 ? pts[pts.length - 1][0] - pts[0][0] : 0;
    if (pts.length >= 3 && spanDays >= 0.5) {
      const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0);
      const sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0);
      const den = n * sxx - sx * sx;
      slope = den ? (n * sxy - sx * sy) / den : 0; // units per day
    }
    const hit = (pct) => (slope && slope > 0 ? Math.max(0, ((x.limit * pct) / 100 - x.now) / slope) : null);
    const series = [];
    for (let d = 0; d <= 90; d += 5) series.push({ d, pct: slope == null ? x.pct : Math.max(0, ((x.now + slope * d) / x.limit) * 100) });
    return { key: x.key, label: x.label, fmt: x.fmt, now: x.now, limit: x.limit, pct: x.pct, perDay: slope, alertIn: hit(limits.alertPct), protectIn: hit(limits.protectPct), limitIn: hit(100), series, enough: slope != null };
  });
}

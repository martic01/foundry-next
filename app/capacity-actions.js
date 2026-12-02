'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '../lib/supabase/server';
import { createAdminClient } from '../lib/supabase/admin';
import { cleanLimits, takeSample, PLANS } from '../lib/capacity';
import { purgeExpiredContent } from '../lib/purge';

async function admin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (p?.role !== 'admin') return { error: 'Not authorized.' };
  return { user };
}

export async function saveCapacityLimits(input) {
  const a = await admin();
  if (a.error) return a;
  const v = cleanLimits(input);
  if (v.plan !== 'custom' && PLANS[v.plan]) { /* presets are only a starting point; numbers below are what count */ }
  const { error } = await createAdminClient().from('site_settings').upsert({ key: 'capacity', value: v, updated_at: new Date().toISOString() });
  if (error) return { error: 'Could not save. Has database file 19 been run?' };
  revalidatePath('/admin/capacity');
  return { ok: true };
}

export async function refreshCapacity() {
  const a = await admin();
  if (a.error) return a;
  const r = await takeSample(createAdminClient(), { force: true });
  if (r.error === 'missing') return { error: 'Run database file 19 first.' };
  if (r.error) return { error: 'Could not measure right now. Try again.' };
  revalidatePath('/admin/capacity');
  return { ok: true };
}

// Frees space by running the normal clean-up now: old camera/voice files (using your retention days), expired
// content and unfinished payment attempts. Nothing is deleted that the normal daily clean-up would keep.
export async function freeUpSpace() {
  const a = await admin();
  if (a.error) return a;
  const db = createAdminClient();
  const r = await purgeExpiredContent(db);
  await takeSample(db, { force: true });
  revalidatePath('/admin/capacity');
  return { ok: true, ...r };
}

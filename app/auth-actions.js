'use server';

import { headers } from 'next/headers';
import { createClient } from '../lib/supabase/server';
import { createAdminClient } from '../lib/supabase/admin';
import { finishSignIn } from '../lib/post-signin';
import { validateCertificateName } from '../lib/certificates';

// Sign in or register with an email address and a one-time code. Supabase generates, stores, expires and checks
// the code; the email is sent through Brevo (set up in Supabase, Authentication, SMTP). Whoever enters the right
// code has proved they own the address, which then counts as a verified email.
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const clean = (v) => String(v || '').trim().toLowerCase();

async function ip() {
  const h = await headers();
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
}
async function allowed(key, max, seconds) {
  try {
    const { data, error } = await createAdminClient().rpc('check_rate_limit', { p_key: key, p_max: max, p_window_seconds: seconds });
    return error ? true : data !== false; // if the limiter itself is down, do not lock everyone out
  } catch { return true; }
}

export async function sendEmailCode(rawEmail) {
  const email = clean(rawEmail);
  if (!EMAIL_RE.test(email) || email.length > 254) return { error: 'Please enter a valid email address.' };
  const where = await ip();
  if (!(await allowed(`otpsend-ip:${where}`, 12, 900)) || !(await allowed(`otpsend:${email}`, 5, 900))) {
    return { error: 'Too many code requests. Please wait a few minutes and try again.' };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    console.error('[email code] send failed:', error.status, error.message);
    if (error.status === 429) return { error: 'A code was sent a moment ago. Please wait a minute before asking for another.' };
    return { error: 'We could not send the code right now. Please try again in a minute.' };
  }
  return { ok: true, email };
}

export async function verifyEmailCode(rawEmail, rawCode) {
  const email = clean(rawEmail);
  const code = String(rawCode || '').replace(/\s+/g, '');
  if (!EMAIL_RE.test(email)) return { error: 'Please enter a valid email address.' };
  if (!/^\d{6,10}$/.test(code)) return { error: 'Enter the numbers from the email (6 digits).' };
  const where = await ip();
  if (!(await allowed(`otpcheck-ip:${where}`, 30, 900)) || !(await allowed(`otpcheck:${email}`, 8, 900))) {
    return { error: 'Too many wrong tries. Please wait a few minutes, then ask for a new code.' };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error || !data?.user) return { error: 'That code is wrong or has expired. Check the email, or ask for a new code.' };
  await finishSignIn(data.user, data.session);
  // People who use an emailed code have no Google name. If we still do not have a real name, the form asks for it.
  let needsName = false;
  try {
    const { data: p } = await createAdminClient().from('profiles').select('full_name').eq('id', data.user.id).maybeSingle();
    const n = String(p?.full_name || '').trim();
    needsName = !n || n.includes('@') || n.toLowerCase() === email;
  } catch { /* the registration form asks for the name again anyway */ }
  return { ok: true, needsName };
}

// Saves the name a person typed after signing in with a code (the one shown on lists, receipts and emails).
export async function saveMyName(raw) {
  const check = validateCertificateName(raw);
  if (!check.ok) return { error: check.error };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Please sign in again.' };
  const { error } = await createAdminClient().from('profiles').update({ full_name: check.name }).eq('id', user.id);
  if (error) return { error: 'Could not save your name. Please try again.' };
  return { ok: true };
}

'use server';

import { headers } from 'next/headers';
import { createClient } from '../lib/supabase/server';
import { createAdminClient } from '../lib/supabase/admin';
import { finishSignIn } from '../lib/post-signin';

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
  return { ok: true };
}

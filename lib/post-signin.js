import { createAdminClient } from './supabase/admin';
import { syncSignInProfile } from './profile-names';
import { absorbShellAccounts, claimTeacherShells } from './accounts';
import { sessionIdFromToken } from './session-id';

// Everything that must happen right after someone signs in, whichever way they did it (Google or an emailed
// code): record the profile, make this device the one active session, and attach any registration an admin
// made for this email before the person first signed in. Never throws; sign-in itself must not break.
export async function finishSignIn(user, session) {
  if (!user) return;
  const admin = createAdminClient();
  const { error: profileError } = await syncSignInProfile(admin, user);
  if (profileError) { console.error('profile upsert on sign-in failed:', profileError); return; }
  // This device is now THE session for the account (needs supabase/9-single-session.sql; a missing column is ignored).
  const sid = sessionIdFromToken(session?.access_token);
  if (sid) await admin.from('profiles').update({ active_session: sid }).eq('id', user.id).then(() => {}, () => {});
  // Only for a VERIFIED email: only the real owner of the address gets here.
  if (user.email_confirmed_at) {
    try { await absorbShellAccounts(admin, { id: user.id, email: user.email }); } catch (err) { console.error('claiming pre-registered account failed:', err); }
    try { await claimTeacherShells(admin, { id: user.id, email: user.email }); } catch (err) { console.error('claiming teacher account failed:', err); }
  }
}

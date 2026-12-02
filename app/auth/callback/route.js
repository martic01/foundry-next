import { NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { finishSignIn } from '../../../lib/post-signin';

// Google (via Supabase's built-in provider) redirects here with a `code`
// query param after the person signs in. Exchanging it for a session is
// what actually proves they control that Google account's email -- this
// is the real verification, not something checked in the browser.
// `next` must be a plain same-origin path -- rejects anything that could
// be interpreted as pointing off-site: a full URL (has a scheme), a
// protocol-relative URL (starts with //, which browsers treat as
// "same scheme, different host"), or a backslash (some legacy URL
// parsers normalize \ to /, which has been used to smuggle an
// off-origin host past checks like this one in the past). Falls back to
// the safe default rather than trying to "fix" a bad value.
function safeNextPath(value) {
  if (typeof value !== 'string') return '/register';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/register';
  try {
    // Resolving against a fixed dummy origin and checking it round-trips
    // to the same origin is a stronger guarantee than the string checks
    // above alone -- catches anything those miss.
    const resolved = new URL(value, 'https://dummy.internal');
    if (resolved.origin !== 'https://dummy.internal') return '/register';
  } catch {
    return '/register';
  }
  return value;
}

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Role assignment, single-session and claiming pre-made accounts all live in lib/post-signin.js (shared with the emailed-code sign-in).
      await finishSignIn(data?.user, data?.session);
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Missing/invalid code -- send them back to try again rather than
  // silently failing.
  return NextResponse.redirect(`${origin}/register?oauth_error=1`);
}

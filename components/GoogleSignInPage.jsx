'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { createClient } from '../lib/supabase/client';
import GoogleIcon from './icons/GoogleIcon';
import EmailCodeForm from './auth/EmailCodeForm';

// Two ways in, and no password in either: Google, or a one-time code emailed to the person
// (components/auth/EmailCodeForm.jsx). Both prove the person controls the email address.
export default function GoogleSignInPage({ title, subtitle, redirectTo, notice = '' }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGoogleSignIn() {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        skipBrowserRedirect: true
      }
    });
    if (signInError || !data?.url) {
      setLoading(false);
      setError(signInError?.message || 'Could not start sign-in. Please try again.');
      return;
    }
    // replace(), not a normal redirect: the login page and the Google pages do not stay in the back-button
    // history, so Back after signing in goes to the page you were on before, never into the sign-in flow.
    window.location.replace(data.url);
  }

  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <div className="card p-7 text-center">
        <h1 className="mb-1 font-display text-xl font-extrabold text-ink">{title}</h1>
        <p className="mb-6 text-sm text-inkdim">{subtitle}</p>

        {notice && <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-left text-sm text-amber-900" role="status">{notice}</p>}
        <button onClick={handleGoogleSignIn} disabled={loading} className="cta-btn w-full justify-center">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Redirecting to Google&hellip;
            </>
          ) : (
            <>
              <GoogleIcon className="h-4 w-4" /> Continue with Google
            </>
          )}
        </button>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-inkdim"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <EmailCodeForm onDone={() => window.location.replace(redirectTo)} />
      </div>
    </main>
  );
}

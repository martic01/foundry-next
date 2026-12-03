'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

// A dropped connection while a button is pressed (saving, paying, signing in) makes the browser throw
// "TypeError: network error" / "Failed to fetch". Without this, that shows up as an unhandled crash.
// This turns it into a calm one-line notice that fades by itself. Real bugs are left alone.
const NETWORK = /network ?error|failed to fetch|load failed|networkerror|network request failed|fetch failed/i;
const isNetwork = (r) => !!r && (r.name === 'TypeError' || r instanceof TypeError) && NETWORK.test(String(r.message || ''));

export default function NetworkGuard() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let timer = 0;
    const flash = () => { setShow(true); clearTimeout(timer); timer = setTimeout(() => setShow(false), 7000); };
    const onRejection = (e) => { if (isNetwork(e.reason)) { e.preventDefault(); flash(); } };
    const onError = (e) => { if (isNetwork(e.error)) { e.preventDefault(); flash(); } };
    const onOnline = () => setShow(false);
    window.addEventListener('unhandledrejection', onRejection);
    window.addEventListener('error', onError);
    window.addEventListener('online', onOnline);
    return () => { clearTimeout(timer); window.removeEventListener('unhandledrejection', onRejection); window.removeEventListener('error', onError); window.removeEventListener('online', onOnline); };
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-[300] mx-auto flex max-w-md items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <WifiOff className="h-4 w-4 flex-shrink-0" /> Your connection dropped. Check your internet, then try that again.
    </div>
  );
}

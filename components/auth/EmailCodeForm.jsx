'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Mail, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { sendEmailCode, verifyEmailCode, saveMyName } from '../../app/auth-actions';

// Two steps: type your email, then type the code we emailed. Used on the login page and in registration.
export default function EmailCodeForm({ onDone, compact = false }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [wait, setWait] = useState(0);
  const [name, setName] = useState('');
  const codeRef = useRef(null);

  useEffect(() => { if (wait <= 0) return undefined; const t = setTimeout(() => setWait((n) => n - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  async function send(e) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setInfo('');
    const r = await sendEmailCode(email);
    setBusy(false);
    if (r?.error) return setError(r.error);
    setStep('code'); setCode(''); setWait(60);
    setInfo(`We sent a code to ${r.email}. It can take a minute. Check your spam folder too.`);
  }
  async function verify(e) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    const r = await verifyEmailCode(email, code);
    if (r?.error) { setBusy(false); return setError(r.error); }
    if (r.needsName) { setBusy(false); setStep('name'); setInfo('Email verified.'); return; }
    setInfo('Verified. Signing you in…');
    onDone?.();
  }
  async function saveName(e) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    const r = await saveMyName(name);
    if (r?.error) { setBusy(false); return setError(r.error); }
    setInfo('Saved. Signing you in…');
    onDone?.();
  }

  const input = 'field w-full text-center sm:text-left';
  return (
    <div className="text-left">
      {step === 'name' ? (
        <form onSubmit={saveName} noValidate>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-inkdim" htmlFor="otp-name">Your full name</label>
          <p className="mb-2 text-xs text-inkdim">Enter your first and last name. This is the name we show on your profile and receipts.</p>
          <input id="otp-name" type="text" autoComplete="name" placeholder="e.g. Ada Okafor" value={name} onChange={(e) => setName(e.target.value)} className={input} autoFocus />
          <button type="submit" disabled={busy || name.trim().length < 5} className="cta-btn mt-2 w-full justify-center">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Save and continue
          </button>
        </form>
      ) : step === 'email' ? (
        <form onSubmit={send} noValidate>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-inkdim" htmlFor="otp-email">Or use your email address</label>
          <input id="otp-email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          <button type="submit" disabled={busy || !email.trim()} className={`cta-btn-outline mt-2 w-full justify-center ${compact ? '!py-2.5 text-sm' : ''}`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send me a code
          </button>
        </form>
      ) : (
        <form onSubmit={verify} noValidate>
          <button type="button" onClick={() => { setStep('email'); setError(''); setInfo(''); }} className="mb-2 inline-flex items-center gap-1 text-xs text-inkdim hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Use a different email</button>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-inkdim" htmlFor="otp-code">Enter the code from your email</label>
          <input id="otp-code" ref={codeRef} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className={`${input} !text-center font-mono text-xl tracking-[0.35em]`} />
          <button type="submit" disabled={busy || code.length < 6} className="cta-btn mt-2 w-full justify-center">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Verify and continue
          </button>
          <button type="button" onClick={send} disabled={busy || wait > 0} className="mt-2 w-full text-center text-xs text-inkdim underline disabled:no-underline disabled:opacity-60">{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
        </form>
      )}
      {info && <p className="mt-3 text-xs text-inkdim" role="status">{info}</p>}
      {error && <p role="alert" className="mt-3 flex items-start gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" /> {error}</p>}
    </div>
  );
}

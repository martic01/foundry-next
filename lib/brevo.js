// Sends the site's own emails (for example "a new student registered") through Brevo's web API.
// Needs these server-only environment variables (never put them in the browser or a zip):
//   BREVO_API_KEY       an API key from Brevo (SMTP & API, API keys)
//   BREVO_SENDER_EMAIL  a sender you have verified in Brevo (Senders, domains)
//   BREVO_SENDER_NAME   optional, shown as the sender name (default "The Foundry")
// The sign-in codes are not sent from here: they go out through Supabase using Brevo's SMTP (see SETUP-BREVO.md).
export async function sendMail({ to, subject, text, replyTo }) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.BREVO_SENDER_EMAIL;
  if (!key || !from) throw new Error('Brevo is not set up (BREVO_API_KEY / BREVO_SENDER_EMAIL missing).');
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean).map((email) => ({ email }));
  if (!recipients.length) throw new Error('No recipient.');
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: from, name: process.env.BREVO_SENDER_NAME || 'The Foundry' },
      to: recipients,
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      subject,
      textContent: text,
      htmlContent: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(text)}</div>`
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) throw new Error(`Brevo send failed (${res.status})`); // the response body can echo details, so it is not copied into the error
}

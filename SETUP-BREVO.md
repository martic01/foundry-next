# Email with Brevo: sign-in codes and site notices

Two kinds of email, both sent through Brevo:

1. **Sign-in codes** (the "Send me a code" box on the login and register pages). Supabase makes, stores, expires and checks the code; it sends the email through Brevo's SMTP.
2. **Site notices** (for example "a new student registered", sent to you). The site calls Brevo's web API.

Do the steps in order. Never paste a key into a chat, a ticket or a zip: keys only go into Brevo, Supabase and your host's environment variables.

## A. In Brevo
1. Create/open your Brevo account. Go to **Senders, Domains & Dedicated IPs** and add your sending address or (better) your domain. Verify it.
2. If you use a domain, add the DKIM and DMARC records Brevo shows you in your domain's DNS. Without them, codes land in spam.
3. Go to **SMTP & API**.
   - **SMTP** tab: note the *SMTP server* (smtp-relay.brevo.com), *Port* (587) and *Login*. Click *Generate a new SMTP key* and copy it once.
   - **API keys** tab: *Generate a new API key* (this one is for the site notices).

## B. In Supabase (Authentication)
1. **Sign In / Providers, Email**: turn it on. Keep *Confirm email* on. Keep Google on too.
2. **SMTP Settings**: enable *Custom SMTP* and fill in:
   - Sender email: the verified Brevo sender
   - Sender name: The Foundry
   - Host: `smtp-relay.brevo.com`, Port: `587`
   - Username: the Brevo SMTP *Login*
   - Password: the Brevo *SMTP key*
3. **Email Templates**: the code is sent with the *Confirm signup* template for new people and the *Magic Link* template for people who already have an account. Put the code in **both**:

   Subject: `Your Foundry code: {{ .Token }}`

   Body:
   ```html
   <h2>Your verification code</h2>
   <p>Enter this code on The Foundry to continue:</p>
   <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>It expires soon. If you did not ask for it, ignore this email.</p>
   ```
4. **Providers, Email**: set *Email OTP Expiration* to 600 seconds (10 minutes) and *Email OTP Length* to 6.
5. **Rate Limits**: with custom SMTP you can raise *emails sent per hour*. Start at 100 and raise it before a big registration day. The site also limits each email address and each internet address itself.

## C. In your host (Vercel/Netlify) environment variables
| Name | Value |
|---|---|
| `BREVO_API_KEY` | the Brevo API key from step A3 |
| `BREVO_SENDER_EMAIL` | the verified sender address |
| `BREVO_SENDER_NAME` | `The Foundry` |
| `ADMIN_NOTIFY_EMAIL` | where you want registration notices |

Then redeploy. You can delete the old `NEXT_PUBLIC_EMAILJS_*` and `EMAILJS_PRIVATE_KEY` variables.

## D. Test
1. Open the login page in a private window, type an email, tap **Send me a code**. The email should arrive within a minute (check spam the first time).
2. Enter the code. You should land on your dashboard (or the register page, if you started there).
3. Make a test registration and confirm the notice reaches `ADMIN_NOTIFY_EMAIL`.

## Notes
- Brevo's free plan has a daily send limit (300 a day at the time of writing); a paid plan lifts it. Each sign-in code is one email.
- Anyone can now register with any email address they can read. The code proves they own it. Google sign-in still works as before.
- A person who signs in with Google and later with a code using the same email lands on the same account.
- If codes never arrive: check Brevo, Logs, Transactional; check the Supabase Auth logs; confirm the sender is verified and the SMTP key (not the API key) is used in Supabase.
- Update your Privacy Notice copy if you saved your own: the default now names Brevo as the email provider.

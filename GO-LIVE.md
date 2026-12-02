# Go-live checklist: Esylivo JobHunt

Work through these in order. Each step says where to click and what to paste. Steps 1–4 are required; the app works without 5 and 6, but with fewer features.

## 1. Database (MongoDB Atlas)

- [ ] **Network Access** → Add IP Address → **Allow access from anywhere** (`0.0.0.0/0`). Vercel has no fixed IPs.
- [ ] **Database Access** → change the password of `esylivo_db_user` (the old one was shared in chat).
- [ ] Connection string, with the database name `esylivoreach`:
      `mongodb+srv://esylivo_db_user:<NEW_PASSWORD>@cluster0.v3pk27o.mongodb.net/esylivoreach?retryWrites=true&w=majority`
- [ ] The collections and indexes are already created. After any change to `prisma/schema.prisma`, run `npx prisma db push` once.

## 2. Google sign-in + Gmail sending

In [Google Cloud Console](https://console.cloud.google.com):

- [ ] Create a project (e.g. "Esylivo JobHunt").
- [ ] **APIs & Services → Library** → enable **Gmail API**.
- [ ] **OAuth consent screen** → External. App name, support email `esylivo@gmail.com`, logo, and links to your privacy policy and terms.
      Scopes: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/gmail.send`.
- [ ] **Credentials → Create credentials → OAuth client ID → Web application**.
      Authorized redirect URIs:
      - `https://<your-domain>/api/auth/google/callback`
      - `http://localhost:3000/api/auth/google/callback` (for local testing)
- [ ] Copy the Client ID and Client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- [ ] **Publish the app and verify it.** `gmail.send` is a *sensitive* scope:
  - **While the app is in "Testing":** only the test users you add (up to 100) can sign in.
  - **After you click "Publish app":** anyone can sign in, but they see an "unverified app" warning until Google verifies it.
  - **For verification:** submit it from the consent screen. Google asks for a privacy policy that explains the Gmail use, a short demo video, and proof that you own the domain. It usually takes a few days to a few weeks.
  - Password sign-up and SMTP keep working meanwhile.

## 3. Vercel

- [ ] Import the repo into Vercel (Framework: Next.js; the build runs `prisma generate` automatically).
- [ ] **Settings → Environment Variables**: add each one below for **Production** (copy real values, not the placeholders in `.env.example`).

| Variable | Value |
|---|---|
| `DATABASE_URL` | Atlas string from step 1 |
| `SESSION_SECRET` | 64-char random hex: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. **Never change it later**: it also decrypts saved Gmail tokens. |
| `APP_URL` | `https://<your-domain>` (no trailing slash) |
| `CRON_SECRET` | another random hex string |
| `APIFY_TOKENS` | from Apify → Settings → Integrations; several accounts comma-separated (`tok1,tok2,tok3`) and they fail over in order |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from step 2 |
| `ADMIN_EMAILS` | `esylivo@gmail.com` |
| `SKIP_PAYMENT_GATEWAY` | `false` |
| `DODO_ENVIRONMENT`, `DODO_API_KEY`, `DODO_TOPUP_PRODUCT_ID`, `DODO_WEBHOOK_SECRET` | from step 5 |
| `CREDIT_MARKUP`, `FREE_CREDIT_USD` | `2`, `2` (or your prices) |
| `REFERRAL_REWARD_USD`, `REFERRAL_FRIEND_BONUS_USD` | `10`, `0` |
| `SEARCH_CACHE_HOURS`, `CACHED_SEARCH_CHARGE_PCT` | `12`, `100` |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | optional, for AI-written emails and summaries |

- [ ] **Domains**: add your domain (e.g. `jobhunt.esylivo.com`) and set the DNS record Vercel shows.
- [ ] Redeploy after adding variables.
- [ ] **Cron**: `vercel.json` runs `/api/cron/run` once a day (the Hobby plan limit). On Pro, change the schedule to `0 */6 * * *`.

## 4. Apify

- [ ] Top up each account and set a **monthly usage limit** (Billing → Limits) so a bug can't run up a bill. When one account hits its limit or runs out of credit, searches move to the next token in `APIFY_TOKENS`. The admin portal shows every account's usage against its limit.

## 5. Payments (Dodo Payments)

Do this first in **Test mode** (toggle top-right in the Dodo dashboard), then repeat in **Live mode**.

- [ ] **Products → Create product**: name "Esylivo JobHunt credit", Pricing Type **One Time**, currency **USD**, turn on **Pay What You Want** with **Minimum Price** $1 (leave Suggested Price empty or $10). Users can then pay any amount from $1 up, with no maximum, like $1 or $370, and get exactly that much credit. Copy the product ID (`pdt_...`) → `DODO_TOPUP_PRODUCT_ID`. (The old monthly Pro subscription product, `DODO_PRODUCT_ID`, is only needed while someone is still subscribed to it.)
- [ ] **Developer → API Keys** → create a key → `DODO_API_KEY`. Set `DODO_ENVIRONMENT` to `test_mode` or `live_mode` to match the key.
- [ ] **Developer → Webhooks → Add endpoint**: `https://<your-domain>/api/billing/webhook`, events **payment.succeeded** and all **subscription.*** events. Copy the signing secret (`whsec_...`) → `DODO_WEBHOOK_SECRET`.
- [ ] **Business settings**: add your business details, the support email, and the Privacy/Terms links. Live mode needs Dodo's business verification (KYC) to be approved.
- [ ] Set `SKIP_PAYMENT_GATEWAY="false"` and redeploy.
- [ ] Test purchase in test mode (Dodo's test card is shown on their checkout page): on **Wallet & credits**, add $1 (custom amount) and then $50; each amount appears in the wallet and the credit history once, and for a referred account the referrer gets their reward on the first top-up. Then switch to live keys.

## 6. Admin access

- [ ] Sign in at `https://<your-domain>/login` with **Continue with Google** using `esylivo@gmail.com`. An **Admin portal** link appears in the sidebar.
      (Admin needs Google sign-in on purpose: it proves you own the address.)

## 7. Before announcing

- [ ] Sign up a fresh Google account → profile → keywords → first search runs → open a job → **Send application** → check it arrives with the PDF.
- [ ] Open an invite link `/r/<code>` in a private window → sign up → see the friend on **Refer & earn**.
- [ ] Add **Privacy policy** and **Terms** pages. Google verification and Dodo Payments both require them. Say that you only *send* email via Gmail and never read it.
- [ ] Delete or rename the demo account if you don't want it public (`demo@esylivo.com / demo1234`).

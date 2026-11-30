# Turn on the backend — setup checklist

Follow these steps on your phone. Nothing here costs money (Supabase free
tier + Vercel free Hobby plan). The static site keeps working the whole time
— these steps only switch the login/account/admin features on.

## 1. Create the Supabase project

- [ ] Open **https://supabase.com** and tap **Start your project** (sign in
      with GitHub if it asks — use the same GitHub account as the repo).
- [ ] Tap **New project**.
- [ ] Name: `pickup-trucks-usa`
- [ ] Database password: make one up and **save it somewhere safe** (password
      manager or a note). You will not need it again for this setup.
- [ ] Region: pick the closest US region (e.g. US East).
- [ ] Tap **Create new project** and wait a minute or two for it to finish.

## 2. Create the database tables

- [ ] In Supabase, open the **SQL Editor** (left sidebar, `</>` icon).
- [ ] Tap **New query**.
- [ ] Open this file in GitHub and copy it all:
      `https://github.com/palmyflask/Pickup-Trucks-USA/blob/main/backend/schema.sql`
      (tap the file, then the copy icon — or open Raw and select all).
- [ ] Paste it into the SQL Editor and tap **Run**.
- [ ] It should say success. This creates all the tables and loads the 11
      manufacturers and 26 trucks already on the site.

## 3. Copy the API keys

- [ ] In Supabase, open **Settings** (gear icon) → **API**.
- [ ] Copy the **Project URL** — it looks like
      `https://abcdefghijklm.supabase.co`.
- [ ] Copy the **anon `public`** key (long string starting with `eyJ`).
- [ ] Copy the **service_role `secret`** key (also starts with `eyJ`).
      Keep this one private — it is the master key for the database.

## 4. Add the keys to Vercel

- [ ] Open **https://vercel.com** → project **pickup-trucks-usa** →
      **Settings** → **Environment Variables**.
- [ ] Add these three (name → value):
  - `SUPABASE_URL` → the Project URL from step 3
  - `SUPABASE_ANON_KEY` → the anon public key from step 3
  - `SUPABASE_SERVICE_ROLE_KEY` → the service_role secret key from step 3
    (tick **Sensitive** when adding this one)
- [ ] Leave the environment as **Production** (and Preview/Development if
      offered — same values are fine).
- [ ] Go to **Deployments**, tap the latest deployment's **⋯** menu →
      **Redeploy** so the new variables take effect.

## 5. Make yourself the admin

- [ ] Back in Supabase, open the **SQL Editor** → **New query**.
- [ ] Run this, with your own email in place of the example:
      `update public.profiles set is_admin = true where email = 'you@example.com';`
- [ ] Note: your profile row only appears **after** you sign up on the site
      once, so do step 6 first if the update says "0 rows".

## 6. Test it

- [ ] Open **https://pickup-trucks-usa.vercel.app/pages/signup.html** and
      create an account with your email.
- [ ] If Supabase asks for email confirmation, open the email it sends and
      click the link, then log in at `/pages/login.html`.
      (To skip confirmation while testing: Supabase → Authentication →
      Providers → Email → turn off **Confirm email**.)
- [ ] Open **My Account** — it should show your email and empty saved lists.
- [ ] Open **https://pickup-trucks-usa.vercel.app/admin/** — after step 5,
      it should list the trucks, manufacturers and other tables.
- [ ] Open **https://pickup-trucks-usa.vercel.app/api/health** — it should
      show `"configured": true`.
- [ ] Open the site and tap **Help desk** → **Ask AI**. Before the next
      step it will say the AI help desk is not turned on yet — that is
      honest, not an error.

## 7. Turn on the AI help desk (free Gemini key)

The AI help desk only works on the Vercel address, never on GitHub Pages.

- [ ] Open **https://aistudio.google.com/app/apikey** on your phone and
      sign in with Google.
- [ ] Tap **Create API key** and copy the key it shows.
- [ ] In Vercel, open project **pickup-trucks-usa** → **Settings** →
      **Environment Variables** and add:
  - `GEMINI_API_KEY` → the key you just copied (tick **Sensitive**)
- [ ] Go to **Deployments**, tap the latest deployment's **⋯** menu →
      **Redeploy**.
- [ ] Open the site and tap **Help desk** → **Ask AI** and ask a question
      about a truck — you should get an answer grounded in the site's
      real truck data. If it says the AI is not turned on yet, the
      redeploy in the step above did not happen.

## 8. Turn on Tidio live chat (optional, free)

The built-in AI help desk above is the main help desk. Tidio is an extra
bubble for live human support. Skip this step if you do not want it — the
site works fine without it.

- [ ] Open **https://www.tidio.com** and create a free account.
- [ ] In Tidio, open **Settings** → **Channels** → **Live Chat** (or
      **Settings** → **Installation**) and copy your **public key** — the
      string in the widget code, e.g. the `xxxxxx` in
      `//code.tidiochat.com/xxxxxx.js`.
- [ ] In the GitHub repo, open `js/chat.js` and paste the key into
      `TIDIO_PUBLIC_KEY` (replace the empty `''`).
- [ ] Commit/push the change and let Vercel redeploy.
- [ ] The Tidio bubble then appears **bottom-left** on the site, while the
      built-in community chat and AI help desk buttons stay bottom-right.
      If the key is not set, Tidio stays hidden — nothing breaks.

## 9. Turn on "Sign in with Telegram" (free)

Telegram sign-in lives on the login and sign-up pages. It needs a Telegram
bot — the button stays disabled with a "coming soon" note until the bot is
connected, so it never pretends to work.

- [ ] On your phone, open **Telegram** and search for **@BotFather**.
      The bot is already created and named **Pickup Trucks USA**, with the
      @username **@pickuptrucksusa_bot**. If you ever need to create a new
      one, send `/newbot` and follow the prompts (name `Pickup Trucks
      USA`, and a username ending in `bot`). BotFather replies with a
      **token** — a long string like `123456:ABC-DEF...`. **Keep the token
      private** — it is the bot's password.
- [ ] Still in @BotFather, send `/setdomain`, pick your bot, and set the
      domain to `pickup-trucks-usa.vercel.app` (Telegram only shows the
      button on domains you register here).
- [ ] In the GitHub repo, open `js/telegram.js` — the bot username is
      already there: `pickuptrucksusa_bot`. If the bot ever changes,
      update that one line, push, and let Vercel redeploy.
- [ ] In Vercel, open project **pickup-trucks-usa** → **Settings** →
      **Environment Variables** and add:
  - `TELEGRAM_BOT_TOKEN` → the token BotFather gave you (tick **Sensitive**)
- [ ] If you already ran `backend/schema.sql` before Telegram sign-in was
      added, run this one extra query in the Supabase SQL Editor (fresh
      installs already have it from `schema.sql`):
  - Open `backend/migrations/001-telegram-id.sql` in GitHub, copy it,
      paste it into a **New query** and tap **Run**.
- [ ] Go to **Deployments**, tap the latest deployment's **⋯** menu →
      **Redeploy**.
- [ ] Open **https://pickup-trucks-usa.vercel.app/pages/login.html** — the
      Telegram button should now be the real Telegram button (blue, with
      the Telegram logo). Tap it, sign in with Telegram, and you should
      land on **My Account**. The first Telegram sign-in creates the
      account; later ones sign into the same account.

## 10. Turn on "Sign in with WhatsApp" (code sign-in)

WhatsApp has no "Sign in with WhatsApp" button like Telegram, so sign-in
is a 6-digit code: the visitor types their phone number, the site sends
them a code in WhatsApp, and they type the code back to sign in. The
login and sign-up pages (and the sign-in gate on the full-site pages)
have a green **Sign in with WhatsApp** button for this. Until the
WhatsApp Business details below are added, the button says plainly that
WhatsApp sign-in is not turned on yet — it never pretends to send a code.

The codes are sent from your WhatsApp Business number **+1 850-716-5099**.
That is the sender — the Phone Number ID you copy below must belong to
that number, so the codes arrive from the business number you already use.

- [ ] On your phone or computer, open **Meta Business Suite** (or
      **Meta for Developers** → **My Apps**) and open the WhatsApp
      Business setup for the business that owns **+1 850-716-5099**.
      (If the number is not registered in the WhatsApp Business Cloud
      API yet, register it there first — Meta walks through phone
      verification for that number.)
- [ ] In the WhatsApp Business settings, copy the **Phone Number ID** for
      **+1 850-716-5099** (a number like `123456789012345` — this is an ID,
      not the phone number itself).
- [ ] Create a **permanent access token** for the app (Meta for Developers
      → your app → **WhatsApp** → **API Setup**, or a System User token
      in Business Settings). Copy the token. **Keep it private** — it is
      the password that lets the site send WhatsApp messages.
- [ ] In Vercel, open project **pickup-trucks-usa** → **Settings** →
      **Environment Variables** and add:
  - `WHATSAPP_PHONE_NUMBER_ID` → the Phone Number ID from above
  - `WHATSAPP_ACCESS_TOKEN` → the permanent access token (tick **Sensitive**)
- [ ] If you already ran `backend/schema.sql` before WhatsApp sign-in was
      added, run these two extra queries in the Supabase SQL Editor
      (fresh installs already have them from `schema.sql`):
  - Open `backend/migrations/002-phone.sql` in GitHub, copy it, paste
    it into a **New query** and tap **Run**.
  - Open `backend/migrations/003-whatsapp-codes.sql` in GitHub, copy
    it, paste it into a **New query** and tap **Run**.
- [ ] Go to **Deployments**, tap the latest deployment's **⋯** menu →
      **Redeploy**.
- [ ] Open **https://pickup-trucks-usa.vercel.app/pages/login.html** — tap
      **Sign in with WhatsApp**, type a phone number, tap **Send code
      via WhatsApp**, and the code should arrive in WhatsApp. Type it in
      and you should land on **My Account**. The first WhatsApp sign-in
      creates the account; later ones sign into the same account.
- [ ] If the code never arrives: Meta only lets a business send a plain
      text message to someone who has messaged the business in the last
      24 hours. To reach anyone, create a pre-approved **utility**
      template in WhatsApp Manager with one `{{1}}` in the body (for the
      code), then add one more Vercel env var,
      `WHATSAPP_TEMPLATE_NAME` → the template's name, and redeploy. The
      site then sends the code through that template instead of a plain
      text message.

## If something does not work

- Login page says "not turned on yet" → the Vercel env vars are missing or
  the redeploy in step 4 did not happen.
- "Wrong email or password" on a brand-new account → check your inbox for
  the confirmation email (or turn confirmation off as in step 6).
- Admin page says "Not authorized" → run step 5 with the exact email you
  signed up with.
- The GitHub Pages address (`palmyflask.github.io/...`) never has the
  backend — the login/account/admin features only work on the Vercel address.
- Community chat or help desk says "not turned on yet" → the Supabase env
  vars in step 4 are missing, or the redeploy did not happen.
- AI help desk says "not turned on yet" → `GEMINI_API_KEY` from step 7 is
  missing, or the redeploy after adding it did not happen.
- Tidio bubble does not appear → no real public key in `TIDIO_PUBLIC_KEY`
  in `js/chat.js` (step 8). That is normal — the built-in AI help desk is
  what visitors use until then.
- Telegram button says "coming soon" → no bot username in
  `TELEGRAM_BOT_USERNAME` in `js/telegram.js` (step 9).
- Telegram button says the login system is not connected → the Supabase
  env vars in step 4 are missing, or the redeploy did not happen.
- Telegram button shows "Bot domain invalid" → the domain was not set
  with @BotFather (`/setdomain` → `pickup-trucks-usa.vercel.app`, step 9).
  The button only works on the Vercel address, never on GitHub Pages or
  `localhost`.
- Telegram sign-in says "not turned on yet" after tapping the button →
  `TELEGRAM_BOT_TOKEN` from step 9 is missing in Vercel, or the redeploy
  after adding it did not happen.
- WhatsApp button says "not turned on yet" → `WHATSAPP_PHONE_NUMBER_ID`
  or `WHATSAPP_ACCESS_TOKEN` from step 10 is missing in Vercel, or the
  redeploy after adding them did not happen. The button never fakes a
  sent code.
- WhatsApp code never arrives → the number may not be on WhatsApp, or
  Meta blocked the plain text message (see the template note at the end
  of step 10). Check the number, and use a pre-approved template if the
  person has never messaged the business.
- WhatsApp code says "wrong or has expired" → codes live 10 minutes and
  are single-use; tap **Send a new code** for a fresh one. Five wrong
  guesses lock that code — ask for a new one.

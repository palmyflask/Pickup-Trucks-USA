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

## If something does not work

- Login page says "not turned on yet" → the Vercel env vars are missing or
  the redeploy in step 4 did not happen.
- "Wrong email or password" on a brand-new account → check your inbox for
  the confirmation email (or turn confirmation off as in step 6).
- Admin page says "Not authorized" → run step 5 with the exact email you
  signed up with.
- The GitHub Pages address (`palmyflask.github.io/...`) never has the
  backend — the login/account/admin features only work on the Vercel address.

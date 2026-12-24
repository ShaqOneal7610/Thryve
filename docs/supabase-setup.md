# Supabase sign-in setup

Thryve works fully without an account (guest mode). To turn on sign-in, do the steps below
once. Keys live only in `.env`, which git ignores.

## 1. Keys

1. Copy `.env.example` to `.env`.
2. In the Supabase dashboard open **Project Settings → API** and copy:
   - **Project URL** → `EXPO_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `EXPO_PUBLIC_SUPABASE_ANON_KEY`
     (never the `service_role` / secret key: the app ships to phones)
3. Restart `npx expo start` so the new values are picked up.

## 2. Redirect URLs

**Authentication → URL Configuration → Redirect URLs**, add:

- `thryve://auth/callback` (development and store builds)
- `exp://127.0.0.1:8081/--/auth/callback` (Expo Go on the Android emulator)
- `exp://**` (optional: other Expo Go addresses, e.g. a phone on your Wi-Fi)

## 3. Email (code + magic link)

**Authentication → Sign In / Providers → Email**: keep **Email** enabled.

**Authentication → Emails → Templates → Magic Link**: the app asks for the code, so put the
code in the email. For example:

```html
<h2>Your Thryve sign-in code</h2>
<p>Type this code in the app: <strong>{{ .Token }}</strong></p>
<p>Or tap to sign in on this phone: <a href="{{ .ConfirmationURL }}">Sign in</a></p>
```

Do the same in the **Confirm signup** template (first sign-in of a new email uses it).
Supabase's built-in email sender is rate-limited and meant for testing; add your own SMTP
under **Authentication → Emails → SMTP Settings** before launch.

## 4. Google

In **Google Cloud console** (console.cloud.google.com):

1. Create or pick a project. **APIs & Services → OAuth consent screen**: choose External,
   fill in the app name, support email and developer email, add the scopes `openid`,
   `.../auth/userinfo.email` and `.../auth/userinfo.profile`, and add yourself as a test user
   while the app is in Testing.
2. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type
   **Web application**.
   - **Authorized redirect URIs**: `https://<your-project-ref>.supabase.co/auth/v1/callback`
     (Supabase shows the exact URL on the Google provider page).
3. Copy the **Client ID** and **Client secret**.

In **Supabase → Authentication → Sign In / Providers → Google**: enable it and paste the
Client ID and Client secret. Save.

The app opens Google in the browser and Supabase sends it back to the redirect URL above,
so this works in Expo Go. (Native one-tap Google sign-in would need an Android/iOS client ID
and a development build; it isn't used.)

## 5. Apple (iOS development build only)

Sign in with Apple doesn't run in Expo Go or on Android; the button only appears on iOS
when it's available. For an iOS dev build:

1. Set `expo.ios.bundleIdentifier` in `app.json` (e.g. `com.yourname.thryve`).
2. In the **Apple Developer** account, enable **Sign in with Apple** for that App ID
   (EAS can do this when it builds).
3. **Supabase → Authentication → Sign In / Providers → Apple**: enable it and add the bundle
   identifier under **Client IDs**. (A secret key is only needed for web sign-in.)

## 6. Database: sync table and account deletion

Open **SQL Editor**, paste this and run it once:

```sql
-- One row per person holding their synced habits and check-ins.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

create policy "Read own data" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own data" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own data" on public.user_data
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lets a signed-in person delete their own account from inside the app
-- (Apple requires in-app deletion). Their user_data row goes with it (on delete cascade).
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
```

## How the app uses it

- **Guest**: everything is stored on the phone (AsyncStorage). No network.
- **Session**: stored in the device keychain/keystore with expo-secure-store.
- **Signing in later as a guest**: the app asks "Bring your habits with you?". Syncing
  merges phone and account data; nothing on the phone is ever removed.
- **Sign out**: the session is cleared; habits stay on the phone.
- **Delete account**: asks once, calls `delete_own_account()`, then signs out. Habits stay
  on the phone.

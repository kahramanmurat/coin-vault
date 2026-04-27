# CoinVault — Production Deploy Runbook (Week 1)

This deploys the backend to Vercel and produces installable iOS/Android dev builds via EAS.
After this you can install the app on real phones (no Expo Go) and the Anthropic key never
leaves your Vercel project.

## Prerequisites

- Vercel account: https://vercel.com/signup (free tier OK)
- Expo account: https://expo.dev/signup (free tier OK)
- Apple Developer account ($99/yr) only when you want TestFlight. For dev installs on your
  own iPhone, your free Apple ID works (but builds expire in 7 days).
- Google Developer account ($25 one-time) only for Play Store. Sideloading APK works without it.

## Step 1 — Push to GitHub

Vercel deploys cleanest from a Git remote. Create a new private repo on github.com,
then in your terminal in this project:

```
! git add .
! git commit -m "Initial coin-vault scaffold"
! gh repo create coin-vault --private --source=. --remote=origin --push
```

If you don't have `gh` installed, do it manually: create the repo on github.com,
then `git remote add origin <url> && git push -u origin main`.

## Step 2 — Deploy backend to Vercel

```
! npm i -g vercel@latest
! vercel login
! vercel link --yes
! vercel deploy --prod
```

Notes:
- Pick "create new project" when `vercel link` asks. Accept defaults.
- The first `vercel deploy --prod` takes ~3 min (cold install + bundle).
- It prints a URL like `https://coin-vault-abc123.vercel.app`. Copy it.

Then set your Anthropic key in the Vercel project's env:

```
! vercel env add ANTHROPIC_API_KEY production
# paste the key when prompted
! vercel env add ANTHROPIC_MODEL production
# enter: claude-sonnet-4-6
! vercel deploy --prod
```

Verify the route works in production:

```
! curl -X POST https://YOUR-URL.vercel.app/api/identify -H 'Content-Type: application/json' -d '{}'
```

You should get `{"error":"imageBase64 is required"}` (HTTP 400) — that means the key is
loaded and the route is alive.

## Step 3 — Point the mobile build at production

Open `eas.json` and replace `https://coin-vault.vercel.app` with your actual Vercel URL
in all three `env.EXPO_PUBLIC_API_BASE_URL` entries.

## Step 4 — Configure EAS

```
! npm i -g eas-cli
! eas login
! eas init
```

`eas init` creates a project on expo.dev and adds `extra.eas.projectId` to your `app.json`.
Commit that.

## Step 5 — Build a dev client for your phone

iOS (your own iPhone, no Apple Developer account needed):

```
! eas build --platform ios --profile development
```

EAS will ask:
- **Apple ID** — your normal Apple ID. Free accounts work; the build expires in 7 days.
- **Provisioning profile** — let EAS create one (recommended).
- **Distribution certificate** — let EAS create one.

Build runs on EAS servers (~10–20 min). When done, EAS prints an install URL. Open it on
your iPhone (Safari) → tap Install. The app appears on your home screen.

Android (sideload APK, no Google Play account needed):

```
! eas build --platform android --profile development
```

Same flow. EAS gives you an APK download link. Sideload onto your Android phone.

## Step 6 — Run Metro pointing at the dev client

The dev client is like Expo Go but bundled with YOUR native code (camera, etc.). To load
JS into it, run Metro:

```
! npx expo start --dev-client
```

Then on the phone, open the installed CoinVault app and scan the QR code that appears in
the terminal. JS reloads from your Mac just like Expo Go did, but the dev client supports
all the native modules expo-camera needs.

For testing the production backend without your Mac running Metro: install the `preview`
profile build instead (`--profile preview`) — it bundles JS in the app and points at your
Vercel URL. No Mac required to run.

## Common gotchas

| Symptom | Fix |
|---|---|
| `vercel deploy` fails with "framework not detected" | OK — `vercel.json` handles it. If it still complains, run with `--build-env SKIP_FRAMEWORK_DETECTION=1`. |
| `/api/identify` returns 500 in prod | Check `vercel env ls production` shows `ANTHROPIC_API_KEY`. Redeploy after adding env vars: `vercel deploy --prod`. |
| EAS build fails on iOS with "no devices registered" | Add your iPhone's UDID via `eas device:create`, then rebuild. |
| App on phone gets "Network request failed" | `eas.json` `EXPO_PUBLIC_API_BASE_URL` doesn't match your Vercel URL. Update + rebuild. |
| Camera black on Android dev build | Verify `app.json` has the `expo-camera` plugin (it does). Reinstall the app after rebuild. |

## What you'll have at the end of Week 1

- ✅ Backend on Vercel (auto-deploys on every `git push`)
- ✅ Anthropic key off your laptop, in Vercel project secrets
- ✅ iOS dev build installed on your iPhone (no Expo Go)
- ✅ Android APK ready to share
- ✅ A `preview` profile build you can hand to a friend for testing

## What's next (Week 2 preview)

- Auth: `npx expo install @clerk/clerk-expo` + Clerk dashboard setup
- DB: Supabase project for users + collections
- Rate limit: Upstash Redis + 50 scans/day default cap

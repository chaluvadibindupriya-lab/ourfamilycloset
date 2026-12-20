# Our Family Closet

Live at: https://chaluvadibindupriya-lab.github.io/ourfamilycloset/

Show clothes to your phone camera and each piece is added to the place where it is kept (type, colour, gender detected on-device; brand and size read from labels). Sign in on any device to see the same wardrobe — make up one username and password and share it with your family so everyone's devices see the same thing. Fully free: identification runs on-device (nothing to pay for, no API key), and Supabase's free tier covers the sync.

## Files
- `index.html` the whole app (no build step)
- `config.js` your Supabase URL and anon key — already filled in for a live project
- `supabase/setup.sql` database tables, photo bucket and security rules — already applied to that project
- `supabase/functions/identify/` an unused leftover from a Claude-vision experiment that needed a paid API key; the app doesn't call it. Safe to ignore or delete from the Supabase dashboard (Edge Functions > identify > Delete).

## Setup
Your Supabase project is already created and `config.js` points at it, so what's left:
1. Host this project's folder on any https static host (Netlify, GitHub Pages). The camera only works over https.
2. Open the site, tap "Create account", pick any username and password (no real email needed — see "One shared family login" below), then use the exact same username and password on every family member's device.

(If you ever need to redo this from scratch: create a free project at supabase.com, SQL Editor > New query > paste `supabase/setup.sql` > Run, then Project Settings > API > copy the Project URL and `anon` key into `config.js`. Also Authentication > Providers > Email > turn off "Confirm email" — this project already has that set, but a fresh one won't.)

## One shared family login
The "Username" field isn't a real account name Supabase checks against anything external — typing `smiths` turns into `smiths@wardrobe.app` behind the scenes, purely so Supabase's auth system (which wants an email-shaped identifier) has something to store. Nothing is ever sent to that address. Pick any username, share it and the password with your family, and have everyone sign in with that exact same pair on their own phone — all their devices then read and write the identical wardrobe, since Supabase has no idea it's more than one person using it. There's no concept of individual family members in the data; everyone shares one identity.

## Notes
- Works offline; changes upload when you are back online (it syncs when the app is opened or refocused).
- Conflicts resolve by newest edit.
- Signing in as a different user on the same browser clears the local copy first, so wardrobes never mix.
- Vision models (CLIP, Tesseract) download from jsdelivr/Hugging Face on first use, roughly 90 MB, then are cached. This is the trade-off for being free: accuracy is noticeably rougher than Claude vision, especially for brand/size/fabric text on labels and for folded or overlapping items — treat every result as a draft to check, not a final answer.

## Put it on GitHub
Website: github.com > New repository > "uploading an existing file" > drag in the files and folder > Commit.
Command line:
```
git init && git add . && git commit -m "Our Family Closet app"
git branch -M main && git remote add origin https://github.com/YOURNAME/ourfamilycloset.git && git push -u origin main
```

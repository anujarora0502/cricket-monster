# Originality audit: Cricket Monster demo vs the reviewer's redesign

**Verdict: Clear with low-risk similarities**, within the scope that could be checked (2026-11-29).

## Checked source registry

| Reference | Role | What it can prove |
|---|---|---|
| https://cricket-monster-redesign.vercel.app/sign-in | the only public page; every other route redirects to it | copy, layout, media, motion |
| `/scripts/session.js` (895 B), `/scripts/app.js` (60 KB), `/scripts/hero3d.js` (33 KB), `/styles/app.css` (99 KB), `/assets/ball.svg` (787 B) | fetched into `.studio/checkpoint-5/ref/` | code and asset overlap |
| `/assets/3d/sweep-17ddc082.glb`, Three.js 0.160 (CDN), Inter (Google Fonts) | seen in network log | model, renderer and fonts used |
| Screens at 1440 and 390 | `.studio/checkpoint-5/ref-signin-*.png` | composition and motion stills |

## Red flags

| Severity | Ours | Theirs | Overlap | Differs | Fix |
|---|---|---|---|---|---|
| Low (fixed) | `scripts/session.js` stored the demo session under `cm-session` | `/scripts/session.js` uses `localStorage 'cm-session'` | the same storage key name | everything else: their file gates every page; ours is an open session helper with no shared lines | Renamed ours to `cmonster:demo-session` |
| Low (idea, requested) | A ball leaves the shot and lands as a letter (sign-in wordmark, feed heading) | Their sign-in batter drives the ball onto the page (`hero3d.js`) | the idea of a ball leaving the hero scene to land in the brand | Ours: real licensed footage (not a 3D GLB), our own Blender ball render (not their red SVG), and a ball that breaks a real O. Different type (Barlow, not Inter), different copy and layout | Keep; Rachit asked for the idea only |

## Category pass list

| Category | Result |
|---|---|
| Text | Clear. There is no 6-word run in common on sign-in. Their "Pad up." / "Username or email" / "Log in" vs our "Take guard." / "Email" / "Sign in with email". |
| Brands | Clear. Our wordmark is CRICKET M●NSTER with our rendered ball. Theirs is plain text with a red SVG ball. |
| Numbers | Clear. The shared sample data (leaderboards, MI v KKR results) is from our own pre-redesign code, see History. |
| Images | Clear. Our footage is licensed Pexels (Agha Bycric). Our ball is our own Blender render. There is no file in common (they ship no raster media on sign-in). |
| Assets | Clear. No GLB, no Three.js, no Inter and no SVG ball in our shipped files or in git history. |
| Video | Clear. They use a real-time 3D scene; we use our MP4 played once and held. |
| Structure and motion | Low: the ball-to-wordmark idea only (above). |
| Code | Clear. 53 lines of their `app.js` and 9 of their `app.css` match ours, and **all 62 were already in our repo before this redesign started** (checked against `99f2570`, 2026-11-24). They come from our original demo, which their build forked. The one other match is the standard `matchMedia('(prefers-reduced-motion: reduce)')` idiom. |
| History | Clear. `git log --all -S` finds no "Pad up", "Username or email", "redesign.vercel", "Continue with email only" or `.glb` in any commit. |

## Access gaps

- Their home, feed, Daily, Match and Profile pages are behind their sign-in, so only their sign-in page could be compared visually. Their `app.js` and `app.css`, which carry those pages' logic and styles, were compared line by line.
- I did not download their GLB (it is a 3D batter we no longer use in any form). We ship no 3D.

## Fixes applied

1. Renamed the session storage key.

# Cricket Monster: frontend demo

Static HTML, CSS and JavaScript with no build step. Live at https://cricket-monster.vercel.app (Vercel deploys `main`).

| Page | What it shows |
|---|---|
| `/` | **Home is the feed.** Today's Daily Monster, Match Monster and your leaderboard rank on top, then the composer, filters and posts; on desktop a rail with the leaderboard and popular posts. `/feed` redirects here. |
| `/daily-monster/` | Intro with closing countdown, 90-second quiz with ball-dot progress, result with over summary and shareable score, podium leaderboard |
| `/match-monster/` | Fixture cards, one-question-at-a-time picks with a team sheet, locked state, results breakdown, leaderboard |
| `/sign-in/` | Log in (username or email + password, or email only) and sign up. The 3D batter's sweep sits beside the form; the ball flies to the logo, knocks the wordmark and settles beside it (straight on desktop, curving on phones). |
| `/profile/`, `/admin/` | Account and admin tools |

There's no backend: posts, picks and scores are sample data and browser storage only.

**Sign-in (for now):** every page needs you signed in (`scripts/session.js` runs in `<head>` and sends you to `/sign-in/?next=…`, then back). Any email, or any username with any password, is accepted and kept in this browser (`localStorage` key `cm-session`). Log out is on the profile page. Replace this with the real account API before launch.

## Run locally

```bash
python -m http.server 8000     # or: npx serve .
```

Open http://localhost:8000/. Use a server rather than opening the HTML files directly, because pages load files with root paths like `/styles/v3.css`.

States for review:

- Feed error: `/feed/?state=error`
- Feed empty: `/feed/?state=empty`
- Feed signed out: `/feed/?guest`
- Daily Monster leaderboard: `/daily-monster/?view=leaderboard`
- Match picks (open): `/match-monster/?view=match&m=brc`
- Match picks (locked): `/match-monster/?view=match&m=ind`
- Match results: `/match-monster/?view=results`
- Match leaderboard: `/match-monster/?view=leaderboard`
- Sign-in link expired: `/sign-in/?state=expired`
- Sign-in link invalid: `/sign-in/?state=invalid`

## What's on the site

Four things, nothing else: **Daily Monster** (the daily quiz), **Match Monster** (match picks), the **feed** (the home page) and the **Leaderboard**. Tabs: Home, Daily Monster, Match Monster, Leaderboard, Profile; icon-only on phones.

## Design

Mobile first: designed at 375px, with layouts added at 600px and 900px. A bottom tab bar on phones, top navigation on desktop. Touch targets are at least 44px, with visible focus outlines, light/dark themes and reduced-motion support.

- **Brand (from the Cricket Monster docs):** the red ball mark (`assets/ball.svg`) and **Inter**.
- **Colours:** neutral white/black like Instagram. The ball red is for main actions, live and wrong answers; blue is for links, your selections and right answers. Tokens are at the top of `styles/app.css`.
- **Hero:** a realistic 3D batter in a royal-blue kit, built in Blender, goes down on one knee and sweeps; the ball flies out at you, never leaves the frame, then lands on the logo of the sign-in page (`scripts/hero3d.js`, `assets/3d/`; other shots via `?shot=pull|leg_six|lofted_straight|straight_drive|cover_drive|on_drive|cut`; pipeline in `tools/`).
- **One ball everywhere:** `assets/ball.svg` is the logo, favicon, points chip and empty-state mark; the hero draws the same ball.
- **Quiz UX:** immersive full-screen mode, 3-2-1 start, answers in the thumb zone, auto-advance with haptics, A–D keyboard shortcuts, review-and-submit step, shareable over (🟢🔴), podium leaderboards with your real rank.
- **Match picks:** one question per screen, team-coloured choices, auto-advance to the next unpicked question, team-sheet summary.

| File | What |
|---|---|
| `styles/app.css` | Design tokens and every component |
| `scripts/app.js` | Theme, sheets, feed, Daily Monster, Match Monster, auth, profile, admin |
| `scripts/hero3d.js` | Home hero animation and the scroll-linked ball journey |

## Deploy

Vercel builds from GitHub. Pushing to `main` deploys to production; Headers and clean URLs are in `vercel.json`.

One system: a 16px edge everything starts on, 8px corners, controls at 32/40/44px, Inter at 13/14/15/20/24. Posts are flat rows with the avatar in its own column. Layout is checked with `tools`-style audits for overlapping text, edges and tap targets.

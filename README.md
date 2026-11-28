# Cricket Monster: frontend demo

Static HTML, CSS and JavaScript with no build step. Live at https://cricket-monster.vercel.app (Vercel deploys `main`).

| Page | What it shows |
|---|---|
| `/` | The batter's sweep, then a scoreboard strip (Daily Monster, Match Monster, your leaderboard rank), then the fan feed; on desktop a rail with the leaderboard and most-discussed posts |
| `/feed/` | **Fan Feed**: today's matches strip, composer, filters, posts with applause, replies, share and report |
| `/daily-monster/` | Intro with closing countdown, 90-second quiz with ball-dot progress, result with over summary and shareable score, podium leaderboard |
| `/match-monster/` | Fixture cards, one-question-at-a-time picks with a team sheet, locked state, results breakdown, leaderboard |
| `/profile/`, `/sign-in/`, `/admin/` | Account, email sign-in states, admin tools |

There's no backend: posts, picks and scores are sample data and browser storage only.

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

Four things, nothing else: **Daily Monster** (the daily quiz), **Match Monster** (match picks), the **Fan Feed** and the **Leaderboard**. On phones the tab bar is icon-only (labels stay for screen readers).

## Design: "Scorecard"

Mobile first: designed at 375px, with layouts added at 600px and 900px. A bottom tab bar on phones, top navigation on desktop. Touch targets are at least 44px, with visible focus outlines, light/dark themes and reduced-motion support.

- **Brand (from the Cricket Monster docs):** the red ball mark (`assets/ball-mark.svg`), **Archivo** for everything (condensed for scores and titles). The docs specify Inter and JetBrains Mono; this design departs from them on purpose, so the brand reads as cricket rather than a default web app.
- **Colours ("Scorecard"):** scorecard paper and ink, ball red as the one brand colour, broadcast yellow for the right answer and for you. Dark mode is near-black. No gradients. Tokens are at the top of `styles/app.css`.
- **Hero:** a realistic 3D batter in a royal-blue kit, built in Blender, goes down on one knee and sweeps; the ball flies out at you, never leaves the frame, then lands on Daily Monster in today's scoreboard strip (`scripts/hero3d.js`, `assets/3d/`; other shots via `?shot=pull|leg_six|lofted_straight|straight_drive|cover_drive|on_drive|cut`; pipeline in `tools/`).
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

Type is Archivo: condensed for scores and titles (scoreboard-style), regular for text. Feeds are flat ruled rows, not floating cards. Today's strip on the home page is styled like a stadium scoreboard.

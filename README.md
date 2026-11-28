# Cricket Monster: frontend demo

Static HTML, CSS and JavaScript with no build step. Live at https://cricket-monster.vercel.app (Vercel deploys `main`).

| Page | What it shows |
|---|---|
| `/` | Batter-and-ball hero, today's Daily Monster and Match Monster cards, then the endless **Monster Feed** (below) with a sticky desktop rail |
| `/feed/` | **Fan Feed**: today's matches strip, posts with cricket type labels, applause, replies, share, report, with playable cards woven between posts |
| `/daily-monster/` | Intro with closing countdown, 90-second quiz with ball-dot progress, result with over summary and shareable score (then straight into three feed cards), podium leaderboard |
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

## The Monster Feed (`scripts/engage.js`)

Quiz and feed first, built to keep people playing:

- **Playable cards:** quick-fire questions on a 15-second clock that starts when the card is on screen (+5 for answering inside 5 seconds), fan polls, hot takes (agree or disagree), "guess the player" from clues (fewer clues, more points), Match Monster picks, challenges and a "points to pass" table nudge, woven between fan posts.
- **Instant social proof:** every answer shows how fans split ("Only 38% of fans knew this").
- **Rewards:** points fly to your score as the red ball; answer streaks, levels (Net Bowler to Legend), a day streak and five daily tasks with a +50 bonus. A sticky run bar shows all of it.
- **Momentum:** the feed loads more as you scroll, "new takes" arrive while you read, a live ticker, and a "that's stumps" ending that points to tomorrow's drop.
- Names: **Daily Monster**, **Match Monster**, **Fan Feed**. On phones the tab bar is icon-only (labels stay for screen readers).

## Design: "Floodlights"

Mobile first: designed at 375px, with layouts added at 600px and 900px. A bottom tab bar on phones, top navigation on desktop. Touch targets are at least 44px, with visible focus outlines, light/dark themes and reduced-motion support.

- **Brand (from the Cricket Monster docs):** the red ball mark (`assets/ball-mark.svg`), **Inter** for text and **JetBrains Mono** for numbers, scores, timers and labels.
- **Colours ("Floodlights"):** cool floodlit white with midnight-navy ink in light mode; deep navy in dark mode. Royal blue (the batter's kit) is the accent and marks correct answers; ball red is the main call to action, live labels and wrong answers; amber is for streaks and rewards. Tokens are at the top of `styles/app.css`.
- **Hero:** a realistic 3D batter in a royal-blue kit, built in Blender, goes down on one knee and sweeps; the ball flies out at you, never leaves the frame, then lands on the page and travels down to the Monster Feed (`scripts/hero3d.js`, `assets/3d/`; other shots via `?shot=pull|leg_six|lofted_straight|straight_drive|cover_drive|on_drive|cut`; pipeline in `tools/`).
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

Components are filled with soft 12px corners (buttons, chips, answers, inputs, picks). Type follows Instagram and X on phones: 14px post text, 12.5px meta, sentence-case labels, mono only for numbers.

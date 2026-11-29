# Brief: Cricket Monster, open home feed and the batter at sign-in

Checkpoint 1 · 2026-11-29 · owner: **impeccable** (existing project with its own tokens; this is a restructure, not a new look). The 3D batter is built with the threejs-* skills and Blender; critique still runs on all of it.

```
Subject:      a free cricket fan game: five match picks, a 90-second daily quiz, a fan feed
For:          Indian cricket fans on phones, often mid-match; they know the game cold
Job:          get a visitor reading the feed and tapping into today's game within one screen,
              and make signing in feel like walking out to bat, not a wall
Mode:         Operate (home, quiz, picks, feed) · Experience only on /sign-in/
Material:     real: our Pexels night-ground and swing footage, Barlow, our copy, the product
              rules from TeamShiksha's design docs · pictures: stadium.webp · absent: real
              fixtures, real scores, real users (all sample data, labelled as such)
Hype level:   2 for the app; 3 for the one sign-in moment. Rachit's rule: polished, not overhyped
Concept:      Match night in your pocket (below)
Signature:    on /sign-in/ our batter plays today's shot under the floodlights and the ball
              drops into the wordmark as its dot
Not doing:    no confetti, no ball flying through the whole site, no glass, glows or gradients,
              no autoplay sound, no invented numbers, no dead buttons, no surprise redirects
Insider tells: white ball under lights for T20 (never red); a right-hander's front shoulder points
              at the bowler and the front elbow stays high on drives; crease geometry and stump
              sizes are real (popping crease 1.22 m in front of the stumps, stumps 71.1 cm tall)
```

## Research notes (subject, not websites)

- The real app's rules (TeamShiksha docs): **reading the feed is public**; posting, applause, replies and reports need a session. Root `/` already redirects to `/feed` there, so "home is the feed" matches the product.
- Sign-in is **email magic link only**: link valid 15 min, works once, session 2 days. No passwords, no Google. (The reviewer's demo shows username + password; we don't.)
- Daily Monster: 5 questions, 90 s, 10 pts each, one per IST day, closes 23:59 IST. Match Monster: 5 questions published at T-48h, lock at the first ball, 10 pts each.
- Boards: daily, weekly, monthly, all-time; weeks run Monday to Sunday IST.
- Match night rhythm: fixtures are announced, picks lock at the first ball, the game runs live, results land. The header shows exactly where tonight sits in that rhythm.
- Fans read scorecards and score bugs daily; those patterns are earned. Use them, don't decorate them.

## Concept

**Match night in your pocket.** The app behaves like the ground at night: floodlit, the score bug always in view, the over (six balls) as the rhythm of progress, and one batter at the crease for the moment you walk in.

The other candidate, *"a living scorebook"* (dots, ticks and the scorecard grid as the visual language), lost because it fits a news or stats site better than a game you play tonight, and it would fight the floodlit footage we already own.

## Direction (unchanged identity, restated so every new piece checks against it)

- **Type:** Barlow Condensed 700/800 display (`--font-display`), Barlow 400–700 UI and body, Barlow Semi Condensed 500–700 with `tabular-nums` for every number: countdowns, points, ranks, scores, counts. Scale `--step--1` to `--step-5` as in `styles/v3.css`.
- **Colour roles:** `--bg #0f1113` ground, `--surface*` cards, `--text #f5f1e8` floodlight white, `--muted` secondary, **`--red #c8102e` only for the main action on a screen and live labels**, `--tan` pitch accent sparingly, `--gold` rank only, `--success` / `--wrong` for answers.
- **Grid:** 4 px spacing scale; phone 16 px gutters; desktop 1200 px max, main column + 320 px rail.
- **Radius and borders:** 6/8/12 px, 1 px `--line` borders, no shadows on cards (the sheet gets one soft shadow because it floats).
- **Motion tokens (new, added to v3.css):** `--ease-out: cubic-bezier(.2,.7,.2,1)`, `--ease-in-out: cubic-bezier(.6,0,.3,1)`; `--dur-1: 120ms` (press, toggle), `--dur-2: 200ms` (pick confirm, chip), `--dur-3: 300ms` (sheet in), `--dur-4: 240ms` (sheet out). Reduced motion: opacity only, ≤120 ms.
- **What moves and why:** the sheet (it comes from the action you tapped), pick confirm (<200 ms, you need to know it saved), countdown digits (tabular, no animation, they just tick), the batter (once, on /sign-in/). Nothing else.

## Flow: open to view, sign in to interact

### The new home `/` (top to bottom)

| # | Block | Came from | Guest | Signed in |
|---|---|---|---|---|
| 1 | **Match-night header** | old hero (line, video, score bug) + old feed's match chips | The line *Call the match. Beat the quiz. Own the debate.* over a short dimmed band of `hero-shot` (poster first, lazy video), then tonight's fixture strip: BRC v CSK 7:30 PM with *Picks lock in 01:12:36*, IND v SA Live, MI v KKR Result. Phone: ~180 px tall in total | Slimmer: no video band. *Arjun K. · 320 pts · #17 this week* in tabular figures, then the same fixture strip |
| 2 | **Game cards** (3) | old "Three ways to play" | Match Monster: next fixture, Q1 *Who will win?* with both teams as options. Daily Monster: today's quiz, *Closes in 08:42:10*, button **Sign in to play**. Leaderboard: top 5 this week, then *Sign in to see your rank* | Same cards; Q1 shows your saved pick; Daily: **Play today's five** (or your score if played); Leaderboard: top 5 + your row at your real rank (#17) |
| 3 | **Composer** | old feed | Shows the prompt; tapping it or **Sign in to post** opens the sheet, then the composer | Opens the composer |
| 4 | **Filters** | old feed | All, Discussion, Performance, Opinion, Meme + Newest/Top sort | same |
| 5 | **Posts** | old feed / old "From the stands" | Readable in full. Applause, reply and report are visible; each opens the sheet, then completes | Act directly |
| 6 | **Join prompt** (guest only, once) | old "Join free" band | After the 3rd post: one compact card, *Match day is better with company. Join free with your email.* + email field inline (it *is* the quick sign-in) | Not shown |
| 7 | **How scoring works** | old "How it works" section | A small text link under the game cards, opens a sheet with the three rules (10 pts, locks at the first ball, four boards) | same |
| — | Desktop rail | old feed rail | *Popular this week* (3 threads), community standards, *How scoring works* | same |

On a 390×844 phone: nav 56 + header ~180 + game cards as a horizontal snap row ~168 → the composer starts at ~420 px, filters and the first post are on the first screen. At 768 the cards sit 3-up; at 1024+ the rail appears.

**Cut from the old landing, and where it went:**
- Hero lead paragraph and its two buttons → the game cards do that job.
- "Tonight on Cricket Monster / Three ways to play" heading → cards stand without a section title.
- Daily Monster warm-up question on the home card → cut (answering is an action; the card now leads straight to the real quiz).
- "How it works" section → *How scoring works* sheet.
- "From the stands / What fans are saying" section and *Open the feed* link → home **is** the feed.
- "Join free" band and its stadium video → one guest card in the feed; the stadium night footage moves to the /sign-in/ backdrop.
- Old /feed/ rail card "Today's quiz" → duplicate of the Daily card, cut.
- Kept as is: footer with Pexels credits, report dialog, community standards, sample posts.

### Route map

| Route | Guest | Signed in |
|---|---|---|
| `/` | Everything readable; act → quick sheet → completes the action | Full |
| `/feed/` | **Redirects to `/`** (Vercel redirect keeps `?state=` etc.; a tiny JS fallback for local servers) | same |
| `/daily-monster/` | Intro with closing countdown and rules; **Sign in to play** → sheet → quiz starts. Leaderboard view open | Play, result, share, podium |
| `/daily-monster/?view=leaderboard` | Open; no "You" row, a *Sign in to see your rank* row instead | Your row at its real rank |
| `/match-monster/` | Fixtures open; each question and its options readable; tapping an option → sheet → that exact pick is saved | Picks save instantly, changeable until the first ball |
| `/match-monster/?view=match&m=ind` (locked) | Read-only, *Picks locked at the first ball* | Your locked picks |
| `/match-monster/?view=results` | Correct answers visible; *Sign in to see how your picks did* | Your breakdown, +points |
| `/match-monster/?view=leaderboard` | As Daily leaderboard | As Daily leaderboard |
| `/profile/` | No redirect: a calm *Your profile lives here* panel with **Sign in** (sheet) | Profile, username, sign out |
| `/admin/` | *Admins only* with **Sign in** | Admin tools (demo session is an admin) |
| `/sign-in/` | Full page with the batter; `?next=/path` returns there after sign-in | Already signed in → *You're in* with a link back |
| `/sign-in/?state=expired` / `invalid` | Kept | Kept |

**Nav.** Desktop top nav: brand · Home · Daily Monster · Match Monster · right side **Sign in** button (guest) or avatar + points (signed in). Phone bottom tabs: Home · Daily · Match · **Sign in** (guest) / Profile (signed in). Sign in in the nav goes to the full page; nothing else does.

**Review switches** (kept from the README and extended): `?guest` forces guest view, `?as=member` forces the demo session, plus every existing `?state=` / `?view=`. A *Sample data* label sits by every number cluster that looks real (leaderboard, counts on the fixture strip) and in the footer.

### The two sign-in forms

**a. Quick sheet** (any guest action). Bottom sheet on phones (drag handle, swipe down or Esc to close), centred 440 px dialog at ≥768. No 3D, no video. Content: a one-line reason that names the action (*Sign in to save your pick: Bengaluru to win*), email field, **Continue**, and *Demo: any email works. The real app emails you a one-time link.* On submit the sheet closes and the pending action runs: the pick saves, the quiz starts, the applause counts, the composer or reply box opens, the report dialog opens. Focus returns to the control that was tapped. Esc or close cancels and nothing happens.

**b. Full page `/sign-in/`** (the nav button). Desktop 1440: left 58 % is the floodlit scene; right column holds the wordmark *cricket.monster* (its dot is where the ball lands) and the form. Phone 390: the scene is a 44 vh band on top, wordmark and form below it, the form fully visible without scrolling on an 844 px screen. The form is server-rendered HTML, focusable and submittable before any script loads; the 3D never takes focus. After sign-in, return to `?next` (default `/`).

Session: `localStorage['cmonster:demo-session'] = { email, name, since }`, expires after 2 days like the product.

## The batter (the one signature moment)

**What it is:** our own right-handed batter at the crease under one floodlight, playing today's shot once when you arrive, then breathing at the crease while you type. It earns its place because it is the welcome *to the ground*, and it lands in the wordmark, so it ends on our name, not on a toy.

**Build in Blender 5.3** (blender MCP):
1. **Body:** a realistic adult build (≈1.80 m, athletic, not heroic) from MPFB/MakeHuman (CC0 output) if the add-on is available, otherwise a hand-modelled base mesh; rigged with its game-engine skeleton (~60 bones, no face rig). Skin texture neutral and low-detail at this distance.
2. **Kit in our palette:** shirt and trousers in a deep floodlit green-black (`#171a1d` family) with a pitch-tan (`#d9c89e`) shoulder panel and a ball-red number on the back only; white pads with three straps and buckles; white gloves with tan finger rolls; helmet navy-black shell, steel grille with visible bars and a neck guard; spikes.
3. **Bat:** willow blade with grain (procedural, baked to a 512 px texture), splice, cane handle with a ribbed rubber grip in tan.
4. **Ball:** white, slightly scuffed, with a raised stitched seam (normal map), 7.1 cm.
5. **Ground:** a 3 m wide slice of the pitch strip (worn tan-green, baked AO), white crease lines at real distances, three stumps with two bails behind him, outfield grass falling off into darkness under a pool of floodlight. No void, no floor plane edge in frame.
6. **Lighting:** one high cool key (5600 K, 50° up, from the off side behind camera), a warm rim from behind-leg (3200 K, low), dim sky fill from an HDRI; contact shadows from the key baked into the ground texture plus a soft real-time shadow for the moving body. Bloom only on the floodlit helmet grille and ball highlight (threshold ≈ 0.9).
7. **Camera:** square of the wicket on the off side, slightly in front, at hip height (1.1 m), ~11 m out, **85 mm on full frame** (vertical FOV ≈ 16°). Long enough to flatten him like broadcast, wide enough to keep the bat and stumps in frame. Batter faces right, so drives travel toward the form column; on phones the same camera, cropped taller.

**Motion:** keyframed by hand on the rig, timed against our own licensed swing footage (`tools/hero-motion/public/footage/net-swing-source.mp4` and `sky-swing-source.mp4`, studied frame by frame for weight transfer and timing only). Never the reviewer's animation.
- Clips: `idle` (4 s loop: breathing, two bat taps, weight shifting between feet) and six shots, one per IST day: straight drive, cover drive, pull, cut, sweep, lofted six (day 7 repeats the six).
- Each shot: trigger movement → backlift → stride → downswing → **contact held 2 frames, ball squashed ~12 % along the hit axis** → follow-through held ~0.4 s → settle back toward the idle.
- Timeline on arrival (≤ 2.5 s total): idle 0.5 s → shot 1.3 s → the ball leaves the 3D scene and a page-level ball finishes the arc **above and outside the form**, landing as the wordmark's dot in 0.5 s, with one small settle. The arc is computed from the form's rect, so it can never cross it.
- Same-day return (`cm-batter-seen = IST date`): idle 0.4 s → straight to the finished pose, dot already in place.

**Budgets and fallbacks:**
- Poster still (WebP, ≤ 120 KB, same camera, finished pose) is the first paint and the LCP image.
- Three.js (pinned, ES module from a CDN) loads with dynamic `import()` after the form is interactive and the page is idle.
- GLB after `gltf-transform` (meshopt, WebP textures, resampled animation) **< 2 MB**; target ~1.4 MB for body + kit + bat + ball + seven clips. Ground is baked into a small separate texture.
- `setPixelRatio(min(dpr, 2))`; loop stops when the tab is hidden or the scene is off screen.
- `prefers-reduced-motion` → still only. No WebGL or weak device (`deviceMemory ≤ 4`, `hardwareConcurrency ≤ 4`, Save-Data) → today's shot as a pre-rendered loop: poster + muted MP4 < 3 MB.
- Sound: a real bat-on-ball recording (licensed, credited), **off by default**, with a mute toggle in the scene's corner; plays only at contact.
- Backdrop: the night-ground footage (`stadium-hero.mp4`, dimmed to ~35 %, blurred, poster first) behind the scene. If the critique shows it fights the batter, you get both versions to choose from.

## Decisions (Rachit, 2026-11-29)

- Brief approved.
- MPFB may be installed for the body base.
- Weak-phone video: render from Blender, encode with ffmpeg; it must look at least as good as the current hero video (same grade, sharpness and bitrate discipline), or modify the current one.
- Quick sheet signs in immediately on Continue.

## Questions asked at checkpoint 1 (answered above)

1. **Blender connection:** Blender 5.3 is open but the MCP add-on isn't connected (port 9876). Please press *3D Viewport sidebar → MCP for Blender → Connect to MCP server* before checkpoint 2. If MPFB isn't installed, may I install it (free, from the Blender extensions site) for the body base?
2. **Weak-phone video:** you named Remotion or HyperFrames. Since the clip is just the Blender shot with no overlay, I'd render it straight from Blender (same model, lights and camera, so it is exactly the same shot) and encode with ffmpeg. OK, or do you want it routed through HyperFrames anyway?
3. **Quick sheet submit:** the demo signs in immediately on *Continue* (with the line *the real app emails you a one-time link*), rather than showing a fake "check your inbox" step first. OK?

## State (2026-11-29, compact summary for the next session)

**Decided by Rachit**
- No 3D model anywhere: the Blender batter looked unnatural (twisted hands, stiff motion). The Remotion composite (cut-out batter on a Blender plate) also read as two things glued together. Both were dropped.
- `/sign-in/` uses the original landing-page footage as it was (`assets/hero-shot.mp4` desktop silhouette, `assets/hero-shot-mobile.mp4` phone), played once and held on the follow-through. At the moment of contact a ball leaves the real bat and lands as the full stop in *cricket.monster* (idea from the reviewer's demo; nothing of theirs copied).
- Push only after each checkpoint is approved.

**Built (sign-in, checkpoint 3)**
- `sign-in/index.html`, `scripts/signin-shot.js` (contact times and points measured per clip: desktop 1.87 s at 650,372 heading up-left, hold 2.5 s; phone 2.93 s at 300,900 heading up-right, hold 5.2 s), `scripts/signin.js` (demo sign-in, `?next=`, `?state=expired|invalid`), `scripts/session.js` (demo session, 2 days, `?guest`, `?as=member`), styles at the end of `styles/v3.css`.
- Desktop: form left, footage right, so the ball flies toward the wordmark. Phone: footage band on top.
- Reduced motion and same-day return: held finish poster (`assets/hero-shot-end.webp`, `hero-shot-mobile-end.webp`), dot already set.
- Optional bat sound `assets/bat-hit.mp3` (6.7 KB, built by earshot from public-domain wood and ball recordings, not yet listened to), off by default.

**Still to do**: checkpoint 4 (open home feed, quick sign-in sheet, guest states on every page, /feed/ redirect), checkpoint 5 (critique, polish, originality audit), then push and verify live.

### Update 2026-11-29 (take 3)
- Ball: a white T20 ball with a dark stitched seam, rendered in Blender (ball only; tools/ball/make_ball.py, pack.py). Assets: ball-spin.webp (24-frame backspin strip, 46 KB), ball.webp (still, 8 KB), ball-32/64/180.png.
- Logo: the wordmark cricket●monster with the rendered ball as the full stop, in every header; favicon and apple-touch icon are the ball alone. ball-mark.svg is deleted. The OG image still shows the old mark (to redo at checkpoint 5).
- Sign-in flight: the same spinning ball in both clips, on a screen-space projectile (x constant speed, y gravity) from the measured contact point to the wordmark slot. The arc rises at least 150 px above the start, the wordmark and the form; per-cut light (desktop 0.45, phone 0.9) and swing (phone 40 px); the spin ends on the still's face, then a 2-hop settle with a contact shadow.
- Sign-in look: the header brand is hidden (the big wordmark is the logo), a 42% eased feather on desktop, faint grain, a left-aligned panel, the phone crop at 42% 62%.
- Take 4: the dusk clip plays at every width (the nets clip is no longer used on sign-in). Phones and tablets put the wordmark above the footage; the ball leaves the bat up-left, rises behind the letters and drops into the gap. Copy: "Take guard." / "One email, no password…" / button "Sign in with email" / honest demo note.
- Take 5: wordmark is CRICKET / M●NSTER (stacked) on sign-in and CRICKET M●NSTER (one line) in headers; the ball is the O. Ball assets brightened to sit with the cream letters; no contact shadow.
- Take 6: MONSTER shows a normal O until the ball hits; the O breaks into 9 wedge shards drawn on one canvas (720 ms, burst then fall), the slot widens from .45em to .7em and the ball settles in. Reduced motion and replays show the ball with no break.
- Checkpoint 5: Match hero only on the Matches tab; phone feed footage 32svh; sample tags sized to text; plain profile header; designed 404; ::selection and anchor offsets; 116 dead CSS rules removed (76 KB to 65 KB); new share image (1200x630, 130 KB) and og/twitter tags on every page; session key renamed to cmonster:demo-session after the originality audit (see .studio/originality-audit.md).

## Update 29 Nov: Anuj's feedback ("no animation after sign-in", "too serious and sad, add colour")
- Signed-in members get the home hero held, with the ball already in the O (`data-guest-only` on the feed shot). Guests and the sign-in page keep the shot.
- Colour: floodlit and vivid. Night base `#10131a`. Each part of the game has its own colour: feed = ball red `#e01e3c`, Match = turf `#22d36b`, Daily = sunshine `#ffc531`, points/ranks = gold `#ffb020`, info = sky `#3fb8ff`. The page's colour (`--accent`) drives its primary button, selected chip, nav underline and hero label. Home footage takes a golden-hour sky (luminosity blend over a blue→amber gradient); sign-in keeps the original footage. One accent per page: avatars and post-type tags stay quiet.

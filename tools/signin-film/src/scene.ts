// Timing and placement for the sign-in shot. Source = graded cut-outs from our licensed
// Pexels clip "Net Swing" (Gokuldham Nar), 29.97 fps, frames numbered 1..120 from 1.6 s.

export const FPS = 30;
export const SIZE = 1080;

// Film frame -> source frame. Real time, a 2-frame hold at contact, then real time.
export const SRC_START = 38; // bat at the top of the backlift
export const SRC_CONTACT = 60;
export const CONTACT_HOLD = 2;
export const SRC_END = 98; // follow-through settled
export const FILM_CONTACT = SRC_CONTACT - SRC_START;
export const DURATION = SRC_END - SRC_START + CONTACT_HOLD + 1;

export const srcFrameFor = (f: number): number => {
  if (f <= FILM_CONTACT) return SRC_START + f;
  if (f <= FILM_CONTACT + CONTACT_HOLD) return SRC_CONTACT;
  return Math.min(SRC_END, SRC_CONTACT + (f - FILM_CONTACT - CONTACT_HOLD));
};

// Cut-out placement on the ground plate (cut-out frames are the source cropped to y 380..1920).
export const CUT_W = 1080;
export const CUT_H = 1540;
export const BATTER = {scale: 0.51, x: 209, y: 175};

// Ball in film pixels. Comes in from the bowler's end (left), meets the blade, leaves up-right.
export const BALL_R = 12;
export const CONTACT = {x: 352, y: 800};
export const BALL_IN = {x: -60, y: 700}; // three frames before contact
export const BALL_OUT_VEL = {x: 78, y: -64}; // px per frame after the hold

import React from "react";
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from "remotion";
import {
  BALL_IN,
  BALL_OUT_VEL,
  BALL_R,
  BATTER,
  CONTACT,
  CONTACT_HOLD,
  CUT_H,
  CUT_W,
  FILM_CONTACT,
  srcFrameFor,
} from "./scene";

const FEET_Y = 1532 / CUT_H; // shoes sit this far down the cut-out

const pad = (n: number) => String(n).padStart(4, "0");

// Ball position for a film frame, or null when it is off screen.
const ballAt = (f: number) => {
  const tIn = FILM_CONTACT - 3;
  if (f < tIn) return null;
  if (f <= FILM_CONTACT) {
    const t = (f - tIn) / 3;
    return {
      x: interpolate(t, [0, 1], [BALL_IN.x, CONTACT.x]),
      y: interpolate(t, [0, 1], [BALL_IN.y, CONTACT.y]),
      squash: 1,
      vx: (CONTACT.x - BALL_IN.x) / 3,
      vy: (CONTACT.y - BALL_IN.y) / 3,
    };
  }
  if (f <= FILM_CONTACT + CONTACT_HOLD) {
    return {x: CONTACT.x + 4, y: CONTACT.y, squash: 0.84, vx: 0, vy: 0};
  }
  const k = f - FILM_CONTACT - CONTACT_HOLD;
  const x = CONTACT.x + BALL_OUT_VEL.x * k;
  const y = CONTACT.y + BALL_OUT_VEL.y * k + 1.2 * k * k; // a little gravity
  if (x > 1200 || y < -60) return null;
  return {x, y, squash: 1, vx: BALL_OUT_VEL.x, vy: BALL_OUT_VEL.y + 2.4 * k};
};

const Ball: React.FC<{f: number}> = ({f}) => {
  const b = ballAt(f);
  if (!b) return null;
  const speed = Math.hypot(b.vx, b.vy);
  const angle = (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
  // shutter-style streak: the ball stretched along its path, length ~ half a frame of travel
  const streak = Math.min(speed * 0.5, 70);
  return (
    <svg
      width={1080}
      height={1080}
      style={{position: "absolute", inset: 0, overflow: "visible"}}
    >
      <defs>
        <radialGradient id="leather" cx="38%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e9e6df" />
          <stop offset="100%" stopColor="#9c988f" />
        </radialGradient>
        <linearGradient id="trail" x1="0" x2="1">
          <stop offset="0%" stopColor="#f5f1e8" stopOpacity="0" />
          <stop offset="100%" stopColor="#f5f1e8" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <g transform={`translate(${b.x} ${b.y}) rotate(${angle})`}>
        {streak > 4 && (
          <rect
            x={-streak}
            y={-BALL_R * 0.8}
            width={streak}
            height={BALL_R * 1.6}
            rx={BALL_R * 0.8}
            fill="url(#trail)"
          />
        )}
        <g transform={`scale(${b.squash} ${1 / Math.sqrt(b.squash)})`}>
          <circle r={BALL_R} fill="url(#leather)" />
          {/* stitched seam, slightly tilted */}
          <path
            d={`M ${-BALL_R * 0.3} ${-BALL_R * 0.95} Q ${BALL_R * 0.25} 0 ${-BALL_R * 0.3} ${BALL_R * 0.95}`}
            stroke="#b9b3a6"
            strokeWidth={1.6}
            fill="none"
            strokeDasharray="1.4 1.6"
          />
        </g>
      </g>
    </svg>
  );
};

export const SigninShot: React.FC = () => {
  const f = useCurrentFrame();
  const src = staticFile(`batter/b_${pad(srcFrameFor(f))}.png`);
  const w = CUT_W * BATTER.scale;
  const h = CUT_H * BATTER.scale;
  const batterBox: React.CSSProperties = {
    position: "absolute",
    left: BATTER.x,
    top: BATTER.y,
    width: w,
    height: h,
  };
  return (
    <AbsoluteFill style={{backgroundColor: "#0b0d0e"}}>
      {/* distant ground: our night-stadium footage, defocused like a long lens would */}
      <AbsoluteFill
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 70%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 40%, transparent 70%)",
        }}
      >
        <Img
          src={staticFile("stadium.webp")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "blur(26px) brightness(0.36) saturate(0.6) hue-rotate(-8deg)",
            transform: "scale(1.15)",
          }}
        />
      </AbsoluteFill>
      <Img
        src={staticFile("ground-plate.png")}
        style={{
          position: "absolute",
          inset: 0,
          width: 1080,
          height: 1080,
          // the far turf melts into the distant ground instead of ending on a line
          maskImage: "linear-gradient(to bottom, transparent 30%, black 62%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 30%, black 62%)",
        }}
      />
      {/* contact shadow cast away from the floodlight */}
      <Img
        src={src}
        style={{
          ...batterBox,
          filter: "brightness(0) blur(7px)",
          opacity: 0.5,
          transformOrigin: `50% ${FEET_Y * 100}%`,
          transform: "scaleY(-0.2) skewX(48deg)",
        }}
      />
      <Img src={src} style={batterBox} />
      <Ball f={f} />
      {/* lens falloff, kept under 10% */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 45% 55%, transparent 55%, rgba(0,0,0,0.35) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

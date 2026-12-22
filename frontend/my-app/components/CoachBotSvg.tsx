"use client";

import { motion, type MotionValue } from "framer-motion";

export function CoachBotSvg({
  stage,
  eyeOffsetY,
  gauge,
  hovered,
  blink,
  waving,
}: {
  stage: "idle" | "auth" | "guide";
  eyeOffsetY: number | MotionValue<number>;
  gauge: number | MotionValue<number>;
  hovered: boolean;
  blink: boolean;
  waving: boolean;
}) {
  const light = stage === "auth" ? "#ffb668" : "#86f9ff";
  return (
    <svg viewBox="0 0 320 340" width="100%" aria-hidden="true" className="overflow-visible">
      <defs>
        <radialGradient id="shell" cx=".35" cy=".22" r=".78">
          <stop stopColor="white"/><stop offset=".56" stopColor="#f2f7ff"/>
          <stop offset=".88" stopColor="#bac6ec"/><stop offset="1" stopColor="#8595ca"/>
        </radialGradient>
        <radialGradient id="blue" cx=".32" cy=".18" r=".8">
          <stop stopColor="#9abaff"/><stop offset=".45" stopColor="#4064ff"/>
          <stop offset="1" stopColor="#1828a5"/>
        </radialGradient>
        <linearGradient id="glass" x2=".35" y2="1">
          <stop stopColor="#485783"/><stop offset=".5" stopColor="#101632"/>
          <stop offset="1" stopColor="#1c2456"/>
        </linearGradient>
      </defs>
      <ellipse cx="159" cy="329" rx="58" ry="6" fill="#293575" opacity=".15"/>
      <g transform="rotate(7 160 230)">
        <path d="M99 211 Q160 176 221 211 Q243 299 164 311 Q88 312 99 211" fill="url(#shell)"/>
        <path d="M134 281 Q160 300 190 278 Q163 327 134 281" fill="url(#blue)"/>
        <rect x="128" y="232" width="64" height="32" rx="16" fill="url(#glass)"/>
        <motion.rect x="138" y="244" width={gauge} height="8" rx="4" fill={light}/>
        <ellipse cx="66" cy="246" rx="22" ry="42" transform="rotate(26 66 246)" fill="url(#blue)"/>
        {/* Keep the waving arm in shoulder-local coordinates at every SVG scale. */}
        <g transform="translate(222 214)">
          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "0px 0px" }}
            animate={{ rotate: waving ? [0, -36, 12, -32, 8, 0] : hovered ? [0, -20, 10, -17, 0] : stage === "auth" ? 105 : [0, 9, 0] }}
            transition={{ duration: waving || hovered ? .85 : stage === "idle" ? 2.4 : .65, repeat: stage === "idle" ? Infinity : 0 }}
          >
            <ellipse cx="34" cy="-20" rx="22" ry="42" transform="rotate(55 34 -20)" fill="url(#blue)"/>
            <path d="M51 -41 q10 -2 12 7" stroke="white" opacity=".65" strokeWidth="5" strokeLinecap="round"/>
          </motion.g>
        </g>
      </g>
      <g transform="rotate(-8 155 130)">
        <path d="M156 62 V22" stroke="#26378e" strokeWidth="8"/>
        <circle cx="156" cy="22" r="15" fill="#ff743e"/>
        <circle cx="151" cy="17" r="5" fill="#ffc19e"/>
        <rect x="24" y="100" width="266" height="74" rx="32" fill="url(#blue)"/>
        <rect x="42" y="46" width="230" height="172" rx="78" fill="url(#shell)" stroke="#ffffff" strokeWidth="2"/>
        <rect x="55" y="69" width="193" height="129" rx="59" fill="url(#glass)" stroke="#8594be" strokeWidth="4"/>
        <path d="M75 105 Q89 79 120 80 H151" fill="none" stroke="white" strokeWidth="6" opacity=".22" strokeLinecap="round"/>
        <motion.g style={{ y: eyeOffsetY }} fill={light}>
          {[112,185].map(x => <rect key={x} x={x-11} y={blink ? 131 : 108} width="22" height={blink ? 4 : 39} rx="11" />)}
          <path d="M136 157 Q148 172 162 157" fill="none" stroke={light} strokeWidth="6" strokeLinecap="round"/>
        </motion.g>
      </g>
    </svg>
  );
}


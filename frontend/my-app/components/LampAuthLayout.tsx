"use client";

import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { AuthPlaceholder } from "./AuthSkeleton";
import { CoachBotSvg } from "./CoachBotSvg";
import { LampHeader } from "./LampHeader";
import styles from "./LampAuthLayout.module.css";

function Lamp({ on, toggle }: { on: boolean; toggle: () => void }) {
  const reduced = useReducedMotion();
  const distance = useMotionValue(0);
  const pull = useSpring(distance, { stiffness: 480, damping: 19 });
  const start = useRef<number | null>(null);

  return (
    <div className={styles.scene}>
      <div className={styles.beam} />
      <div className={styles.robot}>
        <CoachBotSvg stage="auth" eyeOffsetY={on ? 0 : 6} gauge={on ? 44 : 9}
          blink={!on} hovered={false} waving={on && !reduced} />
      </div>
      <div className={styles.track}>
        <motion.button
          className={styles.cord}
          style={{ y: reduced ? distance : pull }}
          type="button"
          aria-label={on ? "Turn off lamp and hide form" : "Pull the blinking rope to show form"}
          aria-expanded={on}
          aria-controls="account-fields"
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = event.clientY;
            distance.set(8);
          }}
          onPointerMove={(event) => {
            if (start.current === null || !event.isPrimary) return;
            distance.set(Math.min(66, Math.max(0, event.clientY - start.current)));
          }}
          onLostPointerCapture={() => {
            start.current = null;
            distance.set(0);
          }}
          onPointerUp={(event) => {
            if (event.isPrimary && start.current !== null) toggle();
          }}
          onClick={(event) => {
            // Pointer release handles drags even when touch suppresses click.
            if (event.detail === 0) toggle();
          }}
        >
          <span />
        </motion.button>
      </div>
      <svg className={styles.lamp} viewBox="0 0 240 128" aria-hidden="true">
        <defs>
          <linearGradient id="shade" x2="1" y2=".2">
            <stop stopColor="#273695"/><stop offset=".24" stopColor="#799aff"/>
            <stop offset=".59" stopColor="#4263ff"/><stop offset="1" stopColor="#15257a"/>
          </linearGradient>
          <linearGradient id="brass">
            <stop stopColor="#bd6c31"/><stop offset=".4" stopColor="#ffe09b"/>
            <stop offset="1" stopColor="#bc6428"/>
          </linearGradient>
        </defs>
        <rect x="101" y="1" width="38" height="34" rx="9" fill="url(#brass)" />
        <path d="M8 101C27 89 32 19 120 19S213 89 232 101Z" fill="url(#shade)" />
        <ellipse cx="120" cy="103" rx="112" ry="17" fill={on ? "#ffe696" : "#222955"} stroke="url(#brass)" strokeWidth="5"/>
        <ellipse cx="120" cy="106" rx="35" ry="17" fill={on ? "#fffcea" : "#77809f"}/>
      </svg>
    </div>
  );
}

export function LampAuthLayout({ title, subtitle, tapLabel, children, footer }: {
  title: string;
  subtitle: string;
  tapLabel: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const [on, setOn] = useState(false);
  const fields = useRef<HTMLDivElement>(null);
  function toggle() {
    setOn(!on);
    if (!on) requestAnimationFrame(() => fields.current?.querySelector("input")?.focus());
  }

  return (
    <main className={styles.page} data-lit={on}>
      <LampHeader />
      <div className={styles.content}>
        <Lamp on={on} toggle={toggle} />
        <section className={styles.panel}>
          <h1 className="font-display text-4xl tracking-tight">{title}</h1>
          {on ? (
            <p className="mt-2 text-muted">{subtitle}</p>
          ) : (
            <div className={styles.pullHint}>
              <p>
                <svg aria-hidden="true" width="26" height="30" viewBox="0 0 26 30" fill="none">
                  <path d="M7 1v14M19 8v14m-5-5 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M7 12c-2 0-5 6-5 10a5 5 0 0 0 10 0c0-4-3-10-5-10Z" fill="#ffbd53" />
                  <ellipse cx="6" cy="20" rx="1.4" ry="2.6" fill="#fff2ca" />
                </svg>
                Pull the blinking rope
              </p>
              <button type="button" onClick={toggle} aria-controls="account-fields">
                {tapLabel}
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          )}
          <div id="account-fields" ref={fields} hidden={!on} className="mt-6 animate-rise">{children}</div>
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </section>
        <AuthPlaceholder entering />
      </div>
    </main>
  );
}

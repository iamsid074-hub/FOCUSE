"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const LAUNCH_SPLASH_KEY = "focus_os_launch_seen";

export function AppLaunchSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<"showing" | "exiting" | "done">("showing");

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(LAUNCH_SPLASH_KEY) === "1" || prefersReducedMotion) {
        const quickDone = window.setTimeout(() => setPhase("done"), 0);
        return () => window.clearTimeout(quickDone);
      }
      window.sessionStorage.setItem(LAUNCH_SPLASH_KEY, "1");
    } catch {
      // Ignore sessionStorage restrictions
    }

    const exitTimer = window.setTimeout(() => setPhase("exiting"), 1050);
    const doneTimer = window.setTimeout(() => setPhase("done"), 1550);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [prefersReducedMotion]);

  if (phase === "done") return null;

  return (
    <AnimatePresence>
      <motion.div
        key="app-launch-splash"
        aria-hidden="true"
        initial={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        animate={
          phase === "exiting"
            ? { opacity: 0, scale: 1.05, filter: "blur(8px)" }
            : { opacity: 1, scale: 1, filter: "blur(0px)" }
        }
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070709] text-zinc-100 select-none ${
          phase === "exiting" ? "pointer-events-none" : ""
        }`}
      >
        {/* Ambient radial halo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 0.55, scale: 1.08 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute h-64 w-64 rounded-full bg-white/[0.06] blur-3xl"
        />

        {/* Main Focus Ring + Center Dot SVG matching app icon */}
        <motion.div
          initial={{ scale: 0.86, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="relative flex items-center justify-center"
        >
          <svg
            width="96"
            height="96"
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="-rotate-90"
          >
            {/* Outer subtle track ring */}
            <motion.circle
              cx="48"
              cy="48"
              r="31"
              stroke="rgba(245, 245, 247, 0.18)"
              strokeWidth="7.5"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
            {/* Precision active focus arc drawing smoothly */}
            <motion.circle
              cx="48"
              cy="48"
              r="31"
              stroke="#f5f5f7"
              strokeWidth="7.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 0.71, opacity: 1 }}
              transition={{ duration: 0.82, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            />
            {/* Precision center dot */}
            <motion.circle
              cx="48"
              cy="48"
              r="7.5"
              fill="#f5f5f7"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 22,
                delay: 0.06,
              }}
            />
          </svg>
        </motion.div>

        {/* Subtle Wordmark */}
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 0.85, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 text-[11px] font-semibold tracking-[0.28em] text-zinc-200"
        >
          FOCUS OS
        </motion.span>
      </motion.div>
    </AnimatePresence>
  );
}

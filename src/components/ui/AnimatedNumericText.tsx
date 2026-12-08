"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

interface AnimatedNumericTextProps {
  value: string;
  /** "down" for countdown timers (default), "up" for count-up stopwatches */
  direction?: "up" | "down";
  className?: string;
}

const NUMERIC_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 36,
  mass: 0.75,
};

/**
 * Renders numeric strings (e.g. "25:00" or "01:12:09") with Apple-style
 * `.contentTransition(.numericText)` glide animation: only digits that change
 * transition smoothly while unchanged digits and separators stay rock-solid.
 */
export function AnimatedNumericText({
  value,
  direction = "down",
  className,
}: AnimatedNumericTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const chars = Array.from(value);
  const enterOffset = direction === "down" ? "-0.34em" : "0.34em";
  const exitOffset = direction === "down" ? "0.34em" : "-0.34em";

  return (
    <span
      aria-label={value}
      className={cn("inline-flex items-baseline tabular-nums", className)}
    >
      {chars.map((char, idx) => {
        // Key right-to-left so decimal columns stay aligned even across hour transitions (01:00:00 -> 59:59)
        const slotKey = `slot-${chars.length - 1 - idx}`;
        const isDigit = char >= "0" && char <= "9";

        if (!isDigit || prefersReducedMotion) {
          return (
            <span key={slotKey} aria-hidden="true" className="inline-block">
              {char}
            </span>
          );
        }

        return (
          <span
            key={slotKey}
            aria-hidden="true"
            className="relative inline-grid place-items-center overflow-hidden py-[0.06em] -my-[0.06em]"
          >
            {/* Invisible stabilizer keeps exact tabular-nums column width and height */}
            <span className="invisible col-start-1 row-start-1 select-none">
              {char}
            </span>

            <AnimatePresence initial={false}>
              <motion.span
                key={char}
                initial={{
                  y: enterOffset,
                  opacity: 0,
                  scale: 0.92,
                  filter: "blur(3px)",
                }}
                animate={{
                  y: "0%",
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                }}
                exit={{
                  y: exitOffset,
                  opacity: 0,
                  scale: 0.92,
                  filter: "blur(3px)",
                }}
                transition={NUMERIC_SPRING}
                className="col-start-1 row-start-1 inline-block will-change-transform"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

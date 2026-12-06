"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export interface LiquidSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface LiquidSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: LiquidSelectOption<T>[];
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
  menuClassName?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  align?: "left" | "right";
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function LiquidSelect<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "Select...",
  className,
  menuClassName,
  size = "md",
  fullWidth = false,
  align = "left",
}: LiquidSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const instanceId = useId();

  const updateCoords = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(260, options.length * 38 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const menuWidth = fullWidth ? rect.width : Math.max(rect.width, 190);
    const rawLeft = align === "right" ? rect.right - menuWidth : rect.left;
    const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - menuWidth - 12));

    setCoords({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left: clampedLeft,
      width: menuWidth,
      openUpward,
    });
  }, [align, fullWidth, options.length]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onViewportChange = () => updateCoords();

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, updateCoords]);

  const toggle = () => {
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const selected = options.find((o) => o.value === value);

  return (
    <div className={cn("relative inline-block", fullWidth && "w-full", className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex items-center justify-between gap-2.5 rounded-full border border-border-subtle bg-elevated/85 text-text-primary transition-all duration-150 hover:bg-hover/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-strong cursor-pointer",
          size === "sm" && "h-9 px-3.5 text-xs font-medium",
          size === "md" && "h-10 px-4 text-sm font-medium",
          fullWidth ? "w-full" : "min-w-[130px]"
        )}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-text-tertiary transition-transform duration-200",
            open && "rotate-180 text-text-primary"
          )}
        />
      </button>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open && coords ? (
                <motion.div
                  ref={menuRef}
                  role="listbox"
                  aria-label={ariaLabel}
                  initial={{
                    opacity: 0,
                    scale: 0.9,
                    y: coords.openUpward ? 8 : -8,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.93,
                    y: coords.openUpward ? 6 : -6,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 460,
                    damping: 30,
                    mass: 0.78,
                  }}
                  style={{
                    position: "fixed",
                    top: coords.openUpward ? undefined : coords.top,
                    bottom: coords.openUpward ? window.innerHeight - coords.top : undefined,
                    left: coords.left,
                    width: coords.width,
                    transformOrigin: coords.openUpward ? "bottom center" : "top center",
                  }}
                  className={cn(
                    "liquid-glass z-[70] max-h-64 overflow-y-auto no-scrollbar rounded-[24px] p-1.5",
                    menuClassName
                  )}
                >
                  <div className="space-y-0.5">
                    {options.map((opt) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className={cn(
                            "relative flex w-full items-center justify-between gap-2 rounded-full px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
                            isSelected
                              ? "text-accent-solid-fg"
                              : "text-text-primary hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
                          )}
                        >
                          {isSelected ? (
                            <motion.span
                              layoutId={`liquid-pill-${instanceId}`}
                              transition={{ type: "spring", stiffness: 500, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-accent-solid shadow-sm"
                            />
                          ) : null}
                          <span className="relative z-10 truncate">{opt.label}</span>
                          {isSelected ? (
                            <Check className="relative z-10 h-3.5 w-3.5 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body
          )
        : null}
    </div>
  );
}

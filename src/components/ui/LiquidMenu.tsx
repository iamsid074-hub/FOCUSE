"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu } from "lucide-react";
import { cn } from "@/lib/cn";

export interface LiquidMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  tone?: "default" | "danger";
  detached?: boolean;
  onClick: () => void;
}

export function LiquidMenu({
  items,
  ariaLabel = "More options",
  triggerClassName,
  align = "right",
  inline = false,
}: {
  items: LiquidMenuItem[];
  ariaLabel?: string;
  triggerClassName?: string;
  align?: "left" | "right";
  inline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUpward: boolean } | null>(
    null
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const hasDetached = items.some((i) => i.detached);

  const updateCoords = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el || inline) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 216;
    const estimatedHeight = items.length * 42 + 16 + (hasDetached ? 16 : 0);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const rawLeft = align === "right" ? rect.right - menuWidth : rect.left;
    const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - menuWidth - 12));

    setCoords({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left: clampedLeft,
      openUpward,
    });
  }, [align, hasDetached, inline, items.length]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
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

  const mainItems = items.filter((item) => !item.detached);
  const detachedItems = items.filter((item) => item.detached);

  const renderMenuItem = (item: LiquidMenuItem) => (
    <button
      key={item.id}
      type="button"
      role="menuitem"
      onClick={() => {
        item.onClick();
        setOpen(false);
      }}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-full px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer",
        item.tone === "danger"
          ? "text-rose-400 hover:bg-rose-500/12"
          : item.active
          ? "bg-accent-solid text-accent-solid-fg"
          : "text-text-primary hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
      )}
    >
      {item.icon ? <span className="shrink-0 opacity-85">{item.icon}</span> : null}
      <span className="truncate">{item.label}</span>
    </button>
  );

  const menuContent = (
    <AnimatePresence>
      {open && (inline || coords) ? (
        <motion.div
          ref={menuRef}
          role="menu"
          aria-label={ariaLabel}
          initial={{
            opacity: 0,
            scale: 0.9,
            y: !inline && coords?.openUpward ? 8 : -8,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            scale: 0.93,
            y: !inline && coords?.openUpward ? 6 : -6,
          }}
          transition={{
            type: "spring",
            stiffness: 460,
            damping: 30,
            mass: 0.78,
          }}
          style={
            inline
              ? {
                  position: "absolute",
                  top: "100%",
                  marginTop: 8,
                  right: align === "right" ? 0 : undefined,
                  left: align === "left" ? 0 : undefined,
                  width: 216,
                  transformOrigin: align === "right" ? "top right" : "top left",
                }
              : {
                  position: "fixed",
                  top: coords!.openUpward ? undefined : coords!.top,
                  bottom: coords!.openUpward ? window.innerHeight - coords!.top : undefined,
                  left: coords!.left,
                  width: 216,
                  transformOrigin: coords!.openUpward ? "bottom right" : "top right",
                }
          }
          className={cn(
            "z-[80]",
            detachedItems.length > 0 ? "flex flex-col gap-2" : "liquid-glass rounded-[24px] p-1.5"
          )}
        >
          {detachedItems.length > 0 ? (
            <>
              {mainItems.length > 0 ? (
                <div className="liquid-glass rounded-[24px] p-1.5 space-y-0.5">
                  {mainItems.map(renderMenuItem)}
                </div>
              ) : null}
              <div className="liquid-glass rounded-[22px] p-1.5 space-y-0.5">
                {detachedItems.map(renderMenuItem)}
              </div>
            </>
          ) : (
            <div className="space-y-0.5">{mainItems.map(renderMenuItem)}</div>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-elevated/85 text-text-primary transition active:scale-[0.96] cursor-pointer",
          triggerClassName
        )}
      >
        <Menu className="h-4 w-4" />
      </button>

      {inline
        ? menuContent
        : typeof document !== "undefined"
        ? createPortal(menuContent, document.body)
        : null}
    </div>
  );
}

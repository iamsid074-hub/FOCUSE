"use client";

import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-strong disabled:pointer-events-none disabled:opacity-45 active:scale-[0.97] cursor-pointer whitespace-nowrap",
        variant === "primary" &&
          "bg-accent-solid text-accent-solid-fg shadow-sm hover:opacity-90",
        variant === "secondary" &&
          "bg-elevated/90 text-text-primary border border-border-subtle hover:bg-hover",
        variant === "ghost" &&
          "text-text-secondary hover:text-text-primary hover:bg-elevated/80",
        variant === "danger" &&
          "bg-rose-500/12 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20",
        size === "sm" && "h-9 px-3.5 text-xs",
        size === "md" && "h-10 px-5 text-sm",
        size === "lg" && "h-12 px-7 text-sm font-semibold",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Surface({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "apple-surface rounded-[28px] bg-surface border border-border-subtle",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  tone = "neutral",
  children,
}: {
  className?: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-medium tracking-tight",
        tone === "neutral" && "bg-elevated text-text-secondary",
        tone === "success" && "bg-emerald-500/12 text-emerald-500",
        tone === "warning" && "bg-amber-500/12 text-amber-500",
        tone === "danger" && "bg-rose-500/12 text-rose-500",
        tone === "info" && "bg-sky-500/12 text-sky-400",
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[26px] border border-dashed border-border-subtle px-5 py-10 text-center sm:px-6 sm:py-12">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-elevated text-text-secondary">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-text-secondary">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-2.5 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          "apple-surface w-full max-h-[90vh] overflow-y-auto rounded-[30px] border border-border-subtle bg-surface p-5 shadow-2xl sm:p-6",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-text-primary">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-text-secondary">{subtitle}</p> : null}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full bg-elevated p-2 text-text-tertiary hover:bg-hover hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-[28px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-xs sm:text-sm text-text-secondary">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

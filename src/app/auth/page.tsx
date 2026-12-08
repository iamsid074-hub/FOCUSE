"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Lock, Mail, User } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Button, PageHeader, Surface } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

type AuthMode = "login" | "signup" | "reset";

export default function AuthPage() {
  const router = useRouter();
  const {
    user,
    supabaseConfigured,
    pendingLocalImport,
    importLocalToCloud,
    dismissLocalImport,
    signIn,
    signUp,
    sendPasswordReset,
    signOut,
  } = useAppData();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === "login") {
        const res = await signIn(email.trim(), password);
        if (res.error) setError(res.error);
        else router.push("/");
      } else if (mode === "signup") {
        if (password.length < 6) {
          setError("Password must be at least 6 characters.");
          setLoading(false);
          return;
        }
        const res = await signUp(email.trim(), password, fullName.trim() || "Focused Learner");
        if (res.error) setError(res.error);
        else if (res.message) setMessage(res.message);
        else router.push("/");
      } else {
        const res = await sendPasswordReset(email.trim());
        if (res.error) setError(res.error);
        else if (res.message) setMessage(res.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-4">
      <PageHeader
        title="Account & Cloud Sync"
        subtitle="Sign in to sync tasks, focus history, notes, and settings via Supabase."
      />

      {!supabaseConfigured ? (
        <Surface className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-400">
            <KeyRound className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Supabase Not Configured</h2>
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            FOCUS OS is currently running in <strong>Local Workspace mode</strong>—all tasks, sessions, notes, and settings persist automatically in your browser.
          </p>
          <div className="rounded-xl bg-elevated p-3.5 text-xs text-text-secondary space-y-1.5">
            <p className="font-medium text-text-primary">To enable cloud authentication & PostgreSQL sync:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>Create a Supabase project and run <code className="font-mono">supabase/schema.sql</code>.</li>
              <li>Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env.local</code>.</li>
              <li>Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</li>
            </ol>
          </div>
          <Link href="/">
            <Button className="w-full">Continue in Local Workspace</Button>
          </Link>
        </Surface>
      ) : user ? (
        <Surface className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Signed In</h2>
          </div>
          <p className="text-xs text-text-secondary">
            Connected as <span className="font-medium text-text-primary">{user.email}</span>. Your workspace syncs automatically.
          </p>
          {pendingLocalImport ? (
            <div className="rounded-2xl border border-border-subtle bg-elevated/70 p-3.5 space-y-2.5">
              <p className="text-xs font-medium text-text-primary">
                Local data found ({pendingLocalImport.tasks} tasks, {pendingLocalImport.sessions} sessions, {pendingLocalImport.notes} notes)
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await importLocalToCloud();
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                >
                  {loading ? "Importing..." : "Import to Account"}
                </Button>
                <Button size="sm" variant="ghost" onClick={dismissLocalImport}>
                  Skip
                </Button>
              </div>
            </div>
          ) : null}
          <div className="flex gap-2">
            <Link href="/settings/profile" className="flex-1">
              <Button variant="secondary" className="w-full">
                Profile Settings
              </Button>
            </Link>
            <Button variant="danger" onClick={() => void signOut()}>
              Sign Out
            </Button>
          </div>
        </Surface>
      ) : (
        <Surface className="p-6 space-y-5">
          <div className="grid grid-cols-3 rounded-full bg-elevated p-1">
            {(
              [
                { id: "login", label: "Login" },
                { id: "signup", label: "Sign Up" },
                { id: "reset", label: "Reset" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                  setMessage(null);
                }}
                className={cn(
                  "rounded-full py-1.5 text-xs font-medium transition cursor-pointer",
                  mode === tab.id
                    ? "bg-surface text-text-primary shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" ? (
              <div>
                <label className="block text-xs font-medium text-text-secondary">Full Name</label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="h-11 w-full rounded-full border border-border-subtle bg-elevated pl-10 pr-4 text-sm text-text-primary focus:border-border-strong focus:outline-none"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-medium text-text-secondary">Email</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-full border border-border-subtle bg-elevated pl-10 pr-4 text-sm text-text-primary focus:border-border-strong focus:outline-none"
                />
              </div>
            </div>

            {mode !== "reset" ? (
              <div>
                <label className="block text-xs font-medium text-text-secondary">Password</label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="h-11 w-full rounded-full border border-border-subtle bg-elevated pl-10 pr-4 text-sm text-text-primary focus:border-border-strong focus:outline-none"
                  />
                </div>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs text-rose-400">{error}</p>
            ) : null}

            {message ? (
              <p className="rounded-xl bg-emerald-500/12 px-3 py-2 text-xs text-emerald-400">
                {message}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
            </Button>
          </form>
        </Surface>
      )}
    </div>
  );
}

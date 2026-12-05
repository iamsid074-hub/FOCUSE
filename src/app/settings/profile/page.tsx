"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Download, LogOut, ShieldCheck, Trash2, User } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Badge, Button, Modal, PageHeader, Surface } from "@/components/ui/primitives";
import type { UserProfile } from "@/lib/types";

function ProfileDetailsForm({
  profile,
  onSave,
}: {
  profile: UserProfile;
  onSave: (patch: { fullName: string; studyField: string; bio: string }) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [studyField, setStudyField] = useState(profile.studyField);
  const [bio, setBio] = useState(profile.bio);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      fullName: fullName.trim() || "Focused Learner",
      studyField: studyField.trim(),
      bio: bio.trim(),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <form onSubmit={handleSave} className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-text-secondary">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary focus:border-border-strong focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary">
            Field of Study / Focus
          </label>
          <input
            type="text"
            value={studyField}
            onChange={(e) => setStudyField(e.target.value)}
            placeholder="e.g., Computer Science, Medicine, Law"
            className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary focus:border-border-strong focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-text-secondary">Bio / Motto</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={2}
          placeholder="A brief note on your current learning goals..."
          className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-3 text-sm text-text-primary focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="flex items-center justify-end gap-3">
        {saved ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            Saved
          </span>
        ) : null}
        <Button type="submit">Save Profile</Button>
      </div>
    </form>
  );
}

export default function ProfileSettingsPage() {
  const {
    workspace,
    user,
    supabaseConfigured,
    updateProfile,
    exportPersonalData,
    loadDemoData,
    clearWorkspaceData,
    signOut,
  } = useAppData();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Profile & Account"
        subtitle="Manage your personal identity, data exports, and workspace storage."
      />

      {/* Account Status */}
      <Surface className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-elevated text-text-primary">
            <User className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{workspace.profile.fullName}</p>
              <Badge tone={user ? "success" : "neutral"}>
                {user ? "Cloud Synced" : "Local Mode"}
              </Badge>
            </div>
            <p className="text-xs text-text-secondary">
              {user
                ? user.email
                : supabaseConfigured
                ? "Not signed in — storing data locally in this browser."
                : "Running locally in browser storage (Supabase optional)."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {user ? (
            <Button variant="secondary" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          ) : (
            <Link href="/auth">
              <Button size="sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                {supabaseConfigured ? "Sign In / Sign Up" : "Setup Cloud Auth"}
              </Button>
            </Link>
          )}
        </div>
      </Surface>

      {/* Profile Form */}
      <Surface className="p-6">
        <h2 className="text-sm font-semibold tracking-tight">Personal Details</h2>
        <ProfileDetailsForm
          key={`${workspace.profile.id}-${workspace.profile.updatedAt}`}
          profile={workspace.profile}
          onSave={updateProfile}
        />
      </Surface>

      {/* Data Portability & Danger Zone */}
      <Surface className="p-6 space-y-4">
        <h2 className="text-sm font-semibold tracking-tight">Data & Workspace</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-elevated/60 p-4">
          <div>
            <p className="text-xs font-medium text-text-primary">Export Personal Data</p>
            <p className="text-xs text-text-secondary">
              Download all tasks, focus sessions, notes, goals, and settings as JSON.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={exportPersonalData}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-elevated/60 p-4">
          <div>
            <p className="text-xs font-medium text-text-primary">Demo Preview Workspace</p>
            <p className="text-xs text-text-secondary">
              Populate explicitly labeled sample records to explore Analytics and Calendar.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={loadDemoData}>
            Load Demo Data
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
          <div>
            <p className="text-xs font-medium text-rose-400">Reset / Delete Workspace Data</p>
            <p className="text-xs text-text-secondary">
              Permanently erase all tasks, sessions, notes, and progress from your workspace.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setConfirmResetOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete Data
          </Button>
        </div>
      </Surface>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Confirm Data Deletion"
        subtitle="This permanently deletes all local and synced workspace records."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await clearWorkspaceData();
              setConfirmResetOpen(false);
            }}
          >
            Yes, Erase All Data
          </Button>
        </div>
      </Modal>
    </div>
  );
}

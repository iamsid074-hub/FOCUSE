"use client";

import React, { useState } from "react";
import { Sparkles, Play } from "lucide-react";
import { useTimer } from "@/components/providers/TimerProvider";
import { Button, Modal } from "@/components/ui/primitives";
import type { DistractionReason } from "@/lib/types";

const REASONS: Array<{ id: DistractionReason; label: string }> = [
  { id: "phone", label: "Phone distraction" },
  { id: "social_media", label: "Social media" },
  { id: "random_thoughts", label: "Random thoughts" },
  { id: "tiredness", label: "Tiredness" },
  { id: "interruption", label: "External interruption" },
  { id: "other", label: "Other" },
];

export function DistractionRecoveryModal() {
  const {
    recoveryPromptOpen,
    setRecoveryPromptOpen,
    recordDistractionInSession,
    switchToRecovery15Min,
    resume,
  } = useTimer();

  const [selectedReason, setSelectedReason] = useState<DistractionReason>("random_thoughts");
  const [note, setNote] = useState("");
  const [logged, setLogged] = useState(false);

  const handleLogAndResume = () => {
    recordDistractionInSession(selectedReason, note.trim());
    setNote("");
    setLogged(false);
    setRecoveryPromptOpen(false);
    resume();
  };

  return (
    <Modal
      open={recoveryPromptOpen}
      onClose={() => setRecoveryPromptOpen(false)}
      title="Gentle Focus Recovery"
      subtitle="Having trouble focusing? Try a shorter 15-minute session."
    >
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-text-secondary">
          Pausing is completely normal. You can log what pulled your attention away so you notice patterns over time, or reset into a lighter 15-minute sprint.
        </p>

        <div>
          <label className="block text-xs font-medium text-text-secondary">
            What pulled your attention? (optional)
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedReason(r.id);
                  setLogged(true);
                }}
                className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                  selectedReason === r.id
                    ? "border-border-strong bg-elevated font-medium text-text-primary"
                    : "border-border-subtle bg-transparent text-text-secondary hover:bg-elevated/60"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g., email ping, noisy room)"
          className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
        />

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (logged || note.trim()) {
                recordDistractionInSession(selectedReason, note.trim());
              }
              switchToRecovery15Min();
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Switch to 15m Sprint
          </Button>
          <Button type="button" onClick={handleLogAndResume}>
            <Play className="h-3.5 w-3.5" />
            Log & Resume
          </Button>
        </div>
      </div>
    </Modal>
  );
}

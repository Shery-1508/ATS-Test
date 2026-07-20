"use client";

import React, { useEffect, useState } from "react";
import Modal from "./Modal";
import Field, { inputClass } from "./Field";
import type { Candidate } from "@/lib/types";
import type { InterviewFields } from "@/lib/store";

interface Props {
  open: boolean;
  candidate: Candidate | null;
  onClose: () => void;
  onSave: (id: string, fields: InterviewFields) => Promise<void>;
}

// Common work-authorization values offered as suggestions; the input remains
// free-text so recruiters can type anything ("select/text" per the brief).
const WORK_AUTH_OPTIONS = [
  "US Citizen",
  "Green Card",
  "H-1B",
  "L-1",
  "TN Visa",
  "OPT / CPT",
  "Requires Sponsorship",
  "Citizen / Local",
];

export default function InterviewModal({
  open,
  candidate,
  onClose,
  onSave,
}: Props) {
  const [interviewDate, setInterviewDate] = useState("");
  const [notes, setNotes] = useState("");
  const [workAuth, setWorkAuth] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [saving, setSaving] = useState(false);

  // Pre-fill from the candidate whenever the modal opens (supports editing).
  useEffect(() => {
    if (open && candidate) {
      setInterviewDate(candidate.interviewDate ?? "");
      setNotes(candidate.technicalAssessmentNotes ?? "");
      setWorkAuth(candidate.workAuthorization ?? "");
      setNextSteps(candidate.clientNextSteps ?? "");
      setSaving(false);
    }
  }, [open, candidate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!candidate || saving) return;
    setSaving(true);
    await onSave(candidate.id, {
      interviewDate: interviewDate || undefined,
      technicalAssessmentNotes: notes.trim() || undefined,
      workAuthorization: workAuth.trim() || undefined,
      clientNextSteps: nextSteps.trim() || undefined,
    });
    setSaving(false);
    onClose();
  }

  return (
    <Modal
      open={open}
      size="lg"
      title={
        candidate
          ? `Interview Details — ${candidate.name}`
          : "Interview Details"
      }
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="interview-form"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save Details"}
          </button>
        </>
      }
    >
      <form id="interview-form" onSubmit={handleSave} className="space-y-4">
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          This candidate moved into <strong>Teams Interview</strong>. Capture
          the details below. Cancelling keeps the card in this stage — you can
          add details later.
        </p>

        <Field label="Interview Date" htmlFor="interviewDate">
          <input
            id="interviewDate"
            type="date"
            className={inputClass}
            value={interviewDate}
            onChange={(e) => setInterviewDate(e.target.value)}
          />
        </Field>

        <Field label="Technical Assessment Notes" htmlFor="notes">
          <textarea
            id="notes"
            rows={3}
            className={`${inputClass} resize-y`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Strengths, gaps, coding exercise outcome…"
          />
        </Field>

        <Field
          label="Work Authorization"
          htmlFor="workAuth"
          hint="Choose a suggestion or type your own."
        >
          <input
            id="workAuth"
            list="work-auth-options"
            className={inputClass}
            value={workAuth}
            onChange={(e) => setWorkAuth(e.target.value)}
            placeholder="e.g. US Citizen, H-1B, Requires Sponsorship"
          />
          <datalist id="work-auth-options">
            {WORK_AUTH_OPTIONS.map((opt) => (
              <option key={opt} value={opt} />
            ))}
          </datalist>
        </Field>

        <Field label="Client Next Steps" htmlFor="nextSteps">
          <textarea
            id="nextSteps"
            rows={3}
            className={`${inputClass} resize-y`}
            value={nextSteps}
            onChange={(e) => setNextSteps(e.target.value)}
            placeholder="e.g. Schedule panel, send feedback to client…"
          />
        </Field>
      </form>
    </Modal>
  );
}

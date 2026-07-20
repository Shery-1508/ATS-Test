"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Candidate } from "@/lib/types";
import { flagEmoji, formatSalary, getCountryConfig } from "@/lib/currency";

function hasInterviewData(c: Candidate): boolean {
  return Boolean(
    (c.interviewDate && c.interviewDate.trim()) ||
    (c.technicalAssessmentNotes && c.technicalAssessmentNotes.trim()) ||
    (c.workAuthorization && c.workAuthorization.trim()) ||
    (c.clientNextSteps && c.clientNextSteps.trim()),
  );
}

interface CardViewProps {
  candidate: Candidate;
  dragging?: boolean;
  onDelete?: (id: string) => void;
}

// Presentational card. Reused for both the sortable item and the drag overlay.
// Renders safely even when all optional interview fields are undefined.
export function CandidateCardView({
  candidate,
  dragging = false,
  onDelete,
}: CardViewProps) {
  const config = getCountryConfig(candidate.country);
  const flag = flagEmoji(candidate.country);
  const salary = formatSalary({
    amount: candidate.expectedSalary,
    country: candidate.country,
    salaryModel: candidate.salaryModel,
  });
  const interviewed = hasInterviewData(candidate);

  return (
    <div
      className={`group relative rounded-xl border bg-white p-3.5 shadow-sm transition ${
        dragging
          ? "rotate-[1deg] border-slate-300 shadow-lg ring-2 ring-slate-900/10"
          : "border-slate-200 hover:border-slate-300 hover:shadow"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {candidate.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {candidate.jobTitle}
          </p>
        </div>
        {onDelete && (
          <button
            type="button"
            aria-label={`Delete ${candidate.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(candidate.id);
            }}
            className="shrink-0 rounded-md p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 focus:opacity-100 focus:outline-none group-hover:opacity-100"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {salary}
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          {flag && <span aria-hidden="true">{flag}</span>}
          <span>{config ? config.iso : candidate.country}</span>
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <span className="text-xs text-slate-400">
          Notice: {candidate.noticePeriod || "—"}
        </span>
        {interviewed && (
          <span
            title="Interview details captured"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            Interview
          </span>
        )}
      </div>
    </div>
  );
}

interface SortableCardProps {
  candidate: Candidate;
  onDelete: (id: string) => void;
}

// Draggable/sortable wrapper around the presentational card.
export default function CandidateCard({
  candidate,
  onDelete,
}: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: candidate.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab touch-none active:cursor-grabbing"
    >
      <CandidateCardView candidate={candidate} onDelete={onDelete} />
    </div>
  );
}

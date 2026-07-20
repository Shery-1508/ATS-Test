"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Candidate, Stage } from "@/lib/types";
import CandidateCard from "./CandidateCard";

const STAGE_ACCENT: Record<Stage, string> = {
  initial_call: "bg-sky-500",
  screened: "bg-violet-500",
  teams_interview: "bg-amber-500",
  offer_reject: "bg-emerald-500",
};

interface ColumnProps {
  stage: Stage;
  label: string;
  candidates: Candidate[];
  onDelete: (id: string) => void;
}

export default function Column({
  stage,
  label,
  candidates,
  onDelete,
}: ColumnProps) {
  // Droppable target for the whole column (enables dropping into empty columns).
  const { setNodeRef, isOver } = useDroppable({ id: `col:${stage}` });

  return (
    <div className="flex w-80 flex-shrink-0 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${STAGE_ACCENT[stage]}`}
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-slate-700">{label}</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
          {candidates.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`flex min-h-[140px] flex-1 flex-col gap-3 rounded-2xl border p-3 transition ${
          isOver
            ? "border-slate-400 bg-slate-100"
            : "border-slate-200/70 bg-slate-50/60"
        }`}
      >
        <SortableContext
          items={candidates.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {candidates.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-xs text-slate-400">
              Drop candidates here
            </div>
          ) : (
            candidates.map((c) => (
              <CandidateCard key={c.id} candidate={c} onDelete={onDelete} />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}

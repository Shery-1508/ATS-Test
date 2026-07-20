"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useStore } from "@/lib/store";
import { STAGES, type Candidate, type Stage } from "@/lib/types";
import Column from "./Column";
import { CandidateCardView } from "./CandidateCard";
import NewCandidateModal from "./NewCandidateModal";
import InterviewModal from "./InterviewModal";
import FilterBar from "./FilterBar";
import ErrorBoundary from "./ErrorBoundary";

function findLastIndex<T>(arr: T[], pred: (v: T) => boolean): number {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (pred(arr[i])) return i;
  }
  return -1;
}

function BoardInner() {
  const candidates = useStore((s) => s.candidates);
  const hydrated = useStore((s) => s.hydrated);
  const hydrate = useStore((s) => s.hydrate);
  const addCandidate = useStore((s) => s.addCandidate);
  const updateInterview = useStore((s) => s.updateInterview);
  const deleteCandidate = useStore((s) => s.deleteCandidate);
  const commitReorder = useStore((s) => s.commitReorder);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const jobTitles = useMemo(
    () =>
      Array.from(
        new Set(candidates.map((c) => c.jobTitle).filter(Boolean)),
      ).sort(),
    [candidates],
  );

  const visible = useMemo(
    () =>
      filter === "all"
        ? candidates
        : candidates.filter((c) => c.jobTitle === filter),
    [candidates, filter],
  );

  const byStage = useMemo(() => {
    const map: Record<Stage, Candidate[]> = {
      initial_call: [],
      screened: [],
      teams_interview: [],
      offer_reject: [],
    };
    for (const c of visible) map[c.stage].push(c);
    return map;
  }, [visible]);

  const activeCandidate = activeId
    ? (candidates.find((c) => c.id === activeId) ?? null)
    : null;
  const interviewCandidate = interviewId
    ? (candidates.find((c) => c.id === interviewId) ?? null)
    : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);
    if (activeIdStr === overIdStr) return;

    const current = useStore.getState().candidates;
    const activeC = current.find((c) => c.id === activeIdStr);
    if (!activeC) return;

    // Resolve the target stage: dropping over a column vs. over another card.
    let targetStage: Stage;
    let overCandidateId: string | null = null;
    if (overIdStr.startsWith("col:")) {
      targetStage = overIdStr.slice(4) as Stage;
    } else {
      const overC = current.find((c) => c.id === overIdStr);
      if (!overC) return;
      targetStage = overC.stage;
      overCandidateId = overIdStr;
    }

    const oldStage = activeC.stage;

    // Rebuild the flat, ordered list with the active card repositioned.
    const list = current.filter((c) => c.id !== activeIdStr);
    const moved: Candidate = {
      ...activeC,
      stage: targetStage,
      updatedAt: new Date().toISOString(),
    };

    let insertIndex: number;
    if (overCandidateId) {
      const idx = list.findIndex((c) => c.id === overCandidateId);
      insertIndex = idx === -1 ? list.length : idx;
    } else {
      const lastIdx = findLastIndex(list, (c) => c.stage === targetStage);
      insertIndex = lastIdx === -1 ? list.length : lastIdx + 1;
    }
    list.splice(insertIndex, 0, moved);

    commitReorder(list, activeIdStr);

    // Stage-entry trigger: only when entering Teams Interview from another stage.
    if (targetStage === "teams_interview" && oldStage !== "teams_interview") {
      setInterviewId(activeIdStr);
    }
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          Loading board…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Applicant Tracking
            </h1>
            <p className="text-xs text-slate-500">
              Drag candidates through your hiring pipeline
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Candidate Call
          </button>
        </div>
        <div className="px-6 pb-4">
          <FilterBar
            jobTitles={jobTitles}
            value={filter}
            onChange={setFilter}
            total={candidates.length}
            showing={visible.length}
          />
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="board-scroll flex gap-5 overflow-x-auto px-6 py-6">
          {STAGES.map((s) => (
            <Column
              key={s.id}
              stage={s.id}
              label={s.label}
              candidates={byStage[s.id]}
              onDelete={deleteCandidate}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeCandidate ? (
            <div className="w-80">
              <CandidateCardView candidate={activeCandidate} dragging />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <NewCandidateModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={addCandidate}
      />
      <InterviewModal
        open={interviewId !== null}
        candidate={interviewCandidate}
        onClose={() => setInterviewId(null)}
        onSave={updateInterview}
      />
    </div>
  );
}

export default function Board() {
  return (
    <ErrorBoundary>
      <BoardInner />
    </ErrorBoundary>
  );
}

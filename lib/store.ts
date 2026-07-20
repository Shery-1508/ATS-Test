"use client";

// Client state + API calls.
//
// Architecture: the client store (persisted to localStorage) is the DURABLE
// source of truth during a testing session. The Route Handlers under
// /app/api/candidates simulate a real backend contract and are called
// best-effort so the app can later be pointed at a real DB with no UI changes.

import { create } from "zustand";
import type { Candidate, SalaryModel } from "./types";
import { deriveSalaryUnit } from "./currency";
import { seedCandidates } from "@/data/seed";

const STORAGE_KEY = "ats:candidates:v1";

export interface NewCandidateInput {
  name: string;
  jobTitle: string;
  country: string;
  salaryModel?: SalaryModel;
  currentSalary: number;
  expectedSalary: number;
  noticePeriod: string;
}

export interface InterviewFields {
  interviewDate?: string;
  technicalAssessmentNotes?: string;
  workAuthorization?: string;
  clientNextSteps?: string;
}

function loadFromStorage(): Candidate[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as Candidate[];
  } catch {
    return null;
  }
}

function saveToStorage(candidates: Candidate[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidates));
  } catch {
    // Ignore quota / private-mode errors — in-memory state still works.
  }
}

function genId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `c_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

// --- Best-effort API calls (never block the durable local update) ---

async function apiCreate(candidate: Candidate): Promise<void> {
  try {
    await fetch("/api/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(candidate),
    });
  } catch {
    // Ignore — local store is durable.
  }
}

async function apiPatch(
  id: string,
  patch: Partial<Candidate>,
): Promise<Response | null> {
  try {
    return await fetch(`/api/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  } catch {
    return null;
  }
}

async function apiDelete(id: string): Promise<void> {
  try {
    await fetch(`/api/candidates/${id}`, { method: "DELETE" });
  } catch {
    // Ignore — local store is durable.
  }
}

interface StoreState {
  candidates: Candidate[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addCandidate: (input: NewCandidateInput) => Promise<void>;
  updateInterview: (id: string, fields: InterviewFields) => Promise<void>;
  deleteCandidate: (id: string) => Promise<void>;
  /** Commit a reordered/re-staged list. Persists locally + PATCHes the moved row. */
  commitReorder: (next: Candidate[], movedId: string | null) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  candidates: [],
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;

    // 1) Prefer the durable localStorage layer if present.
    const local = loadFromStorage();
    if (local) {
      set({ candidates: local, hydrated: true });
      return;
    }

    // 2) Otherwise fetch the seed from the mock backend.
    let data: Candidate[] | null = null;
    try {
      const res = await fetch("/api/candidates");
      if (res.ok) {
        const json: unknown = await res.json();
        if (Array.isArray(json)) data = json as Candidate[];
      }
    } catch {
      data = null;
    }

    // 3) Final fallback: local seed module (guarantees non-empty first render).
    const initial = data ?? seedCandidates.map((c) => ({ ...c }));
    saveToStorage(initial);
    set({ candidates: initial, hydrated: true });
  },

  addCandidate: async (input) => {
    const now = new Date().toISOString();
    const salaryModel = input.country === "IN" ? input.salaryModel : undefined;
    const candidate: Candidate = {
      id: genId(),
      name: input.name.trim(),
      jobTitle: input.jobTitle.trim(),
      country: input.country,
      salaryModel,
      currentSalary: input.currentSalary,
      expectedSalary: input.expectedSalary,
      salaryUnit: deriveSalaryUnit(input.country, salaryModel),
      noticePeriod: input.noticePeriod.trim(),
      stage: "initial_call",
      createdAt: now,
      updatedAt: now,
    };
    const next = [...get().candidates, candidate];
    set({ candidates: next });
    saveToStorage(next);
    await apiCreate(candidate);
  },

  updateInterview: async (id, fields) => {
    const next = get().candidates.map((c) =>
      c.id === id
        ? { ...c, ...fields, updatedAt: new Date().toISOString() }
        : c,
    );
    set({ candidates: next });
    saveToStorage(next);
    await apiPatch(id, fields);
  },

  deleteCandidate: async (id) => {
    const next = get().candidates.filter((c) => c.id !== id);
    set({ candidates: next });
    saveToStorage(next);
    await apiDelete(id);
  },

  commitReorder: (next, movedId) => {
    const prev = get().candidates;
    // Optimistic update (durable via localStorage).
    set({ candidates: next });
    saveToStorage(next);

    if (!movedId) return;
    const moved = next.find((c) => c.id === movedId);
    if (!moved) return;

    // Persist the stage change to the mock backend. Only roll back on a genuine
    // server error (>= 500). A 404 is expected for client-created rows after a
    // serverless cold start, and must NOT discard the durable local move.
    apiPatch(movedId, { stage: moved.stage })
      .then((res) => {
        if (res && res.status >= 500) {
          set({ candidates: prev });
          saveToStorage(prev);
        }
      })
      .catch(() => {
        // Network error — keep the durable local state.
      });
  },
}));

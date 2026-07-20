// Mock backend data layer.
//
// This is a single, swappable seam: to move to Vercel KV / Postgres later,
// re-implement these functions against your real store and nothing else changes.
//
// NOTE: In-memory state is per-serverless-instance and resets on cold starts.
// That is expected — the client localStorage layer (see lib/store.ts) is the
// durable source of truth during a testing session. These routes exist to
// simulate a real backend contract.

import type { Candidate } from "./types";
import { seedCandidates } from "@/data/seed";

let store: Candidate[] | null = null;

function ensure(): Candidate[] {
  if (store === null) {
    store = seedCandidates.map((c) => ({ ...c }));
  }
  return store;
}

export const db = {
  list(): Candidate[] {
    return ensure().map((c) => ({ ...c }));
  },

  get(id: string): Candidate | undefined {
    const found = ensure().find((c) => c.id === id);
    return found ? { ...found } : undefined;
  },

  create(candidate: Candidate): Candidate {
    ensure().push({ ...candidate });
    return { ...candidate };
  },

  update(id: string, patch: Partial<Candidate>): Candidate | undefined {
    const list = ensure();
    const idx = list.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    const existing = list[idx];
    list[idx] = {
      ...existing,
      ...patch,
      id: existing.id, // never allow id to be overwritten
      updatedAt: new Date().toISOString(),
    };
    return { ...list[idx] };
  },

  remove(id: string): boolean {
    const list = ensure();
    const idx = list.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    return true;
  },
};

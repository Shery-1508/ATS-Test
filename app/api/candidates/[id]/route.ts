import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Candidate } from "@/lib/types";

export const dynamic = "force-dynamic";

// In Next.js 15 App Router, route context params are async.
type RouteContext = { params: Promise<{ id: string }> };

// GET /api/candidates/[id]
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const candidate = db.get(id);
  if (!candidate) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }
  return NextResponse.json(candidate);
}

// PATCH /api/candidates/[id] — partial update (stage moves, interview fields, etc.)
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  let patch: Partial<Candidate>;
  try {
    patch = (await req.json()) as Partial<Candidate>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const updated = db.update(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}

// DELETE /api/candidates/[id]
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const ok = db.remove(id);
  if (!ok) {
    return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

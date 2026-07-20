import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { Candidate } from "@/lib/types";

// Always run dynamically so the mock store is exercised on every request.
export const dynamic = "force-dynamic";

// GET /api/candidates — list all candidates.
export async function GET() {
  return NextResponse.json(db.list());
}

// POST /api/candidates — create a candidate.
export async function POST(req: NextRequest) {
  let body: Partial<Candidate>;
  try {
    body = (await req.json()) as Partial<Candidate>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.name || !body.jobTitle || !body.country) {
    return NextResponse.json(
      { error: "Missing required fields: name, jobTitle, country" },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const candidate: Candidate = {
    id: body.id ?? crypto.randomUUID(),
    name: body.name,
    jobTitle: body.jobTitle,
    country: body.country,
    salaryModel: body.country === "IN" ? body.salaryModel : undefined,
    currentSalary:
      typeof body.currentSalary === "number" ? body.currentSalary : 0,
    expectedSalary:
      typeof body.expectedSalary === "number" ? body.expectedSalary : 0,
    salaryUnit: body.salaryUnit ?? "annual",
    noticePeriod: body.noticePeriod ?? "",
    stage: body.stage ?? "initial_call",
    interviewDate: body.interviewDate,
    technicalAssessmentNotes: body.technicalAssessmentNotes,
    workAuthorization: body.workAuthorization,
    clientNextSteps: body.clientNextSteps,
    createdAt: body.createdAt ?? now,
    updatedAt: now,
  };

  const created = db.create(candidate);
  return NextResponse.json(created, { status: 201 });
}

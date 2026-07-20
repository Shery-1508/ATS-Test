"use client";

import React, { useEffect, useMemo, useState } from "react";
import Modal from "./Modal";
import Field, { inputClass } from "./Field";
import { COUNTRIES, salaryFieldLabel } from "@/lib/currency";
import type { SalaryModel } from "@/lib/types";
import type { NewCandidateInput } from "@/lib/store";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreate: (input: NewCandidateInput) => Promise<void>;
}

interface FormState {
  name: string;
  jobTitle: string;
  country: string;
  salaryModel: "" | SalaryModel;
  currentSalary: string;
  expectedSalary: string;
  noticePeriod: string;
}

const EMPTY: FormState = {
  name: "",
  jobTitle: "",
  country: "",
  salaryModel: "",
  currentSalary: "",
  expectedSalary: "",
  noticePeriod: "",
};

type Errors = Partial<Record<keyof FormState, string>>;

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = "Name is required.";
  if (!f.jobTitle.trim()) e.jobTitle = "Job title is required.";
  if (!f.country) e.country = "Select a country.";
  if (f.country === "IN" && !f.salaryModel) {
    e.salaryModel = "Salary model is required for India.";
  }

  const cur = f.currentSalary.trim();
  if (!cur) e.currentSalary = "Enter a value.";
  else if (Number.isNaN(Number(cur)) || Number(cur) < 0)
    e.currentSalary = "Enter a valid non-negative number.";

  const exp = f.expectedSalary.trim();
  if (!exp) e.expectedSalary = "Enter a value.";
  else if (Number.isNaN(Number(exp)) || Number(exp) < 0)
    e.expectedSalary = "Enter a valid non-negative number.";

  if (!f.noticePeriod.trim()) e.noticePeriod = "Notice period is required.";
  return e;
}

export default function NewCandidateModal({ open, onClose, onCreate }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [touched, setTouched] = useState<
    Partial<Record<keyof FormState, boolean>>
  >({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setTouched({});
      setSubmitting(false);
    }
  }, [open]);

  const isIndia = form.country === "IN";
  const errors = useMemo(() => validate(form), [form]);
  const isValid = Object.keys(errors).length === 0;

  const model = form.salaryModel === "" ? undefined : form.salaryModel;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // Clear salary model whenever country is not India.
      if (key === "country" && value !== "IN") next.salaryModel = "";
      return next;
    });
  }

  function markTouched(key: keyof FormState) {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({
      name: true,
      jobTitle: true,
      country: true,
      salaryModel: true,
      currentSalary: true,
      expectedSalary: true,
      noticePeriod: true,
    });
    if (!isValid || submitting) return;
    setSubmitting(true);
    await onCreate({
      name: form.name,
      jobTitle: form.jobTitle,
      country: form.country,
      salaryModel: isIndia ? (form.salaryModel as SalaryModel) : undefined,
      currentSalary: Number(form.currentSalary),
      expectedSalary: Number(form.expectedSalary),
      noticePeriod: form.noticePeriod,
    });
    setSubmitting(false);
    onClose();
  }

  const err = (k: keyof FormState) => (touched[k] ? errors[k] : undefined);

  return (
    <Modal
      open={open}
      title="New Candidate Call"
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
            form="new-candidate-form"
            disabled={!isValid || submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Adding…" : "Add Candidate"}
          </button>
        </>
      }
    >
      <form
        id="new-candidate-form"
        onSubmit={handleSubmit}
        className="space-y-4"
        noValidate
      >
        <Field label="Name" htmlFor="name" required error={err("name")}>
          <input
            id="name"
            className={inputClass}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => markTouched("name")}
            placeholder="e.g. Aarav Sharma"
          />
        </Field>

        <Field
          label="Job Title"
          htmlFor="jobTitle"
          required
          error={err("jobTitle")}
        >
          <input
            id="jobTitle"
            className={inputClass}
            value={form.jobTitle}
            onChange={(e) => update("jobTitle", e.target.value)}
            onBlur={() => markTouched("jobTitle")}
            placeholder="e.g. Senior iOS Developer"
          />
        </Field>

        <Field
          label="Country"
          htmlFor="country"
          required
          error={err("country")}
        >
          <select
            id="country"
            className={inputClass}
            value={form.country}
            onChange={(e) => update("country", e.target.value)}
            onBlur={() => markTouched("country")}
          >
            <option value="" disabled>
              Select a country…
            </option>
            {COUNTRIES.map((c) => (
              <option key={c.iso} value={c.iso}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        {isIndia && (
          <Field
            label="Salary Model"
            htmlFor="salaryModel"
            required
            error={err("salaryModel")}
            hint="Employee → ₹ LPA · IC → USD per hour"
          >
            <select
              id="salaryModel"
              className={inputClass}
              value={form.salaryModel}
              onChange={(e) =>
                update("salaryModel", e.target.value as "" | SalaryModel)
              }
              onBlur={() => markTouched("salaryModel")}
            >
              <option value="" disabled>
                Select a model…
              </option>
              <option value="employee">Employee</option>
              <option value="ic">IC (Independent Contractor)</option>
            </select>
          </Field>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label={salaryFieldLabel("current", form.country || "US", model)}
            htmlFor="currentSalary"
            required
            error={err("currentSalary")}
          >
            <input
              id="currentSalary"
              type="number"
              min="0"
              step="any"
              className={inputClass}
              value={form.currentSalary}
              onChange={(e) => update("currentSalary", e.target.value)}
              onBlur={() => markTouched("currentSalary")}
              placeholder="0"
            />
          </Field>

          <Field
            label={salaryFieldLabel("expected", form.country || "US", model)}
            htmlFor="expectedSalary"
            required
            error={err("expectedSalary")}
          >
            <input
              id="expectedSalary"
              type="number"
              min="0"
              step="any"
              className={inputClass}
              value={form.expectedSalary}
              onChange={(e) => update("expectedSalary", e.target.value)}
              onBlur={() => markTouched("expectedSalary")}
              placeholder="0"
            />
          </Field>
        </div>

        <Field
          label="Notice Period"
          htmlFor="noticePeriod"
          required
          error={err("noticePeriod")}
        >
          <input
            id="noticePeriod"
            className={inputClass}
            value={form.noticePeriod}
            onChange={(e) => update("noticePeriod", e.target.value)}
            onBlur={() => markTouched("noticePeriod")}
            placeholder="e.g. 30 days, Immediate"
          />
        </Field>
      </form>
    </Modal>
  );
}

"use client";

import { inputClass } from "./Field";

interface FilterBarProps {
  jobTitles: string[];
  value: string;
  onChange: (value: string) => void;
  total: number;
  showing: number;
}

export default function FilterBar({
  jobTitles,
  value,
  onChange,
  total,
  showing,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label htmlFor="jobFilter" className="text-sm font-medium text-slate-600">
        Filter by role
      </label>
      <select
        id="jobFilter"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} w-auto min-w-[200px]`}
      >
        <option value="all">All roles</option>
        {jobTitles.map((title) => (
          <option key={title} value={title}>
            {title}
          </option>
        ))}
      </select>
      <span className="text-xs text-slate-400">
        Showing {showing} of {total} candidate{total === 1 ? "" : "s"}
      </span>
    </div>
  );
}

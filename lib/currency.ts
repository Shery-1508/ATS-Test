// Country/currency configuration plus the single, defensive salary formatter.
// ALL salary rendering must go through formatSalary() — never format inline.

import type { SalaryModel, SalaryUnit } from "./types";

export interface CountryConfig {
  name: string;
  /** ISO 3166-1 alpha-2 code. */
  iso: string;
  /** ISO 4217 currency code. */
  currency: string;
  /** Display symbol. */
  symbol: string;
  /** Optional locale hint for Intl formatting. */
  locale?: string;
}

const INDIA: CountryConfig = {
  name: "India",
  iso: "IN",
  currency: "INR",
  symbol: "₹",
  locale: "en-IN",
};
const USA: CountryConfig = {
  name: "United States",
  iso: "US",
  currency: "USD",
  symbol: "$",
  locale: "en-US",
};
const CANADA: CountryConfig = {
  name: "Canada",
  iso: "CA",
  currency: "CAD",
  symbol: "C$",
  locale: "en-CA",
};

// LATAM countries, already sorted alphabetically by name. Easy to extend —
// just add a new entry here (kept alphabetical) and it flows everywhere.
const LATAM: CountryConfig[] = [
  { name: "Argentina", iso: "AR", currency: "ARS", symbol: "$" },
  { name: "Belize", iso: "BZ", currency: "BZD", symbol: "BZ$" },
  { name: "Bolivia", iso: "BO", currency: "BOB", symbol: "Bs." },
  { name: "Brazil", iso: "BR", currency: "BRL", symbol: "R$" },
  { name: "Chile", iso: "CL", currency: "CLP", symbol: "$" },
  { name: "Colombia", iso: "CO", currency: "COP", symbol: "$" },
  { name: "Costa Rica", iso: "CR", currency: "CRC", symbol: "₡" },
  { name: "Cuba", iso: "CU", currency: "CUP", symbol: "$" },
  { name: "Dominican Republic", iso: "DO", currency: "DOP", symbol: "RD$" },
  { name: "Ecuador", iso: "EC", currency: "USD", symbol: "$" },
  { name: "El Salvador", iso: "SV", currency: "USD", symbol: "$" },
  { name: "Guatemala", iso: "GT", currency: "GTQ", symbol: "Q" },
  { name: "Honduras", iso: "HN", currency: "HNL", symbol: "L" },
  { name: "Mexico", iso: "MX", currency: "MXN", symbol: "Mex$" },
  { name: "Nicaragua", iso: "NI", currency: "NIO", symbol: "C$" },
  { name: "Panama", iso: "PA", currency: "PAB", symbol: "B/." },
  { name: "Paraguay", iso: "PY", currency: "PYG", symbol: "₲" },
  { name: "Peru", iso: "PE", currency: "PEN", symbol: "S/" },
  { name: "Puerto Rico", iso: "PR", currency: "USD", symbol: "$" },
  { name: "Uruguay", iso: "UY", currency: "UYU", symbol: "$U" },
  { name: "Venezuela", iso: "VE", currency: "VES", symbol: "Bs." },
];

// India + USA + Canada first, then LATAM alphabetically.
export const COUNTRIES: ReadonlyArray<CountryConfig> = [
  INDIA,
  USA,
  CANADA,
  ...LATAM,
];

const COUNTRY_BY_ISO: Record<string, CountryConfig> = COUNTRIES.reduce(
  (acc, c) => {
    acc[c.iso] = c;
    return acc;
  },
  {} as Record<string, CountryConfig>,
);

export function getCountryConfig(iso: string): CountryConfig | undefined {
  return COUNTRY_BY_ISO[iso];
}

/** Convert a 2-letter ISO code to a flag emoji. Returns '' on bad input. */
export function flagEmoji(iso: string): string {
  if (!iso || iso.length !== 2) return "";
  const base = 0x1f1e6;
  const codePoints = iso
    .toUpperCase()
    .split("")
    .map((ch) => base + (ch.charCodeAt(0) - 65));
  try {
    return String.fromCodePoint(...codePoints);
  } catch {
    return "";
  }
}

/** Group an integer with en-US thousands separators, e.g. 120000 -> '120,000'. */
function groupNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

/** Derive the salary unit from country + model. */
export function deriveSalaryUnit(
  country: string,
  salaryModel?: SalaryModel,
): SalaryUnit {
  if (country === "IN") return salaryModel === "ic" ? "hourly" : "lpa";
  return "annual";
}

/**
 * The single, defensive salary formatter.
 * - Never throws.
 * - Never renders 'undefined' / 'NaN'; returns an em dash for bad amounts.
 * - Unknown country -> plain grouped number.
 */
export function formatSalary(input: {
  amount: number;
  country: string;
  salaryModel?: SalaryModel;
}): string {
  const { amount, country, salaryModel } = input;

  // Guard against undefined / null / NaN / non-finite / non-number.
  if (
    amount === undefined ||
    amount === null ||
    typeof amount !== "number" ||
    Number.isNaN(amount) ||
    !Number.isFinite(amount)
  ) {
    return "—";
  }

  // India special cases.
  if (country === "IN") {
    if (salaryModel === "ic") return `$${groupNumber(amount)}/hr`;
    // Default / employee -> LPA.
    return `₹ ${groupNumber(amount)} LPA`;
  }

  const config = getCountryConfig(country);
  if (!config) {
    // Unknown country -> plain grouped number, no symbol.
    return groupNumber(amount);
  }

  // Symbol + grouped number. Multi-character symbols get a separating space
  // (e.g. 'R$ 250,000', 'Mex$ 900,000'); single-char symbols do not ('$120,000').
  const sep = config.symbol.length > 1 ? " " : "";
  return `${config.symbol}${sep}${groupNumber(amount)}`;
}

/** Live, unit-aware label for the Current/Expected salary inputs. */
export function salaryFieldLabel(
  kind: "current" | "expected",
  country: string,
  salaryModel?: SalaryModel,
): string {
  const prefix = kind === "current" ? "Current" : "Expected";
  if (country === "IN") {
    if (salaryModel === "ic") return `${prefix} Rate ($/hr)`;
    if (salaryModel === "employee") return `${prefix} LPA`;
    return `${prefix} Salary`;
  }
  const config = getCountryConfig(country);
  return config
    ? `${prefix} Salary (${config.currency}/yr)`
    : `${prefix} Salary`;
}

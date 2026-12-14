// Bemenet-ellenőrzés: hibás adatnál 400-as válasz magyar üzenettel (lásd server.ts hibakezelő)
export class ValidationError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
const fail = (message: string): never => {
  throw new ValidationError(message);
};

export const oneOf = <T extends string>(v: unknown, allowed: readonly T[], message: string): T =>
  allowed.includes(v as T) ? (v as T) : fail(message);

export const requiredText = (v: unknown, message: string, max = 200) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, max) : fail(message);
};
export const optionalText = (v: unknown, max = 500) => String(v ?? "").trim().slice(0, max);

const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const isoDate = (v: unknown, message: string) => {
  const s = String(v ?? "");
  return validDate(s) ? s : fail(message);
};
export const optionalIsoDate = (v: unknown, message: string) => (v ? isoDate(v, message) : "");

export const nonNegative = (v: unknown, message: string) => {
  const n = Number(v);
  return v !== "" && v !== null && v !== undefined && Number.isFinite(n) && n >= 0 ? n : fail(message);
};

export const normCat = (s: unknown) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

export const INCOME_CATEGORIES = ["fizetes", "mellekjovedelem", "betetkamat", "kamatjovedelem", "egyebbevetel"] as const;
export const EXPENSE_CATEGORIES = ["altalanoskiadas", "elelmiszer", "lakas", "kozlekedes", "szorakozas", "egeszsegugy", "oktatas", "egyebkiadas"] as const;
export const CASHFLOW_KINDS = ["income", "expense"] as const;
export const CASHFLOW_INTERVALS = ["monthly", "quarterly", "yearly"] as const;
export const ASSET_CATEGORIES = ["cash", "bank", "etf", "stock", "other", "liability"] as const;
export const CURRENCIES = ["HUF", "EUR"] as const;
export const COUPON_FREQUENCIES = ["monthly", "quarterly", "semiannual", "annual", "at_maturity"] as const;

import type { FinancialMovement } from "./financial-types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export class FinancialDataError extends Error {}

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isFinancialMovement(value: unknown): value is FinancialMovement {
  if (typeof value !== "object" || value === null) return false;

  return (
    "create_date" in value && isCalendarDate(value.create_date) &&
    "amount" in value && typeof value.amount === "number" && Number.isFinite(value.amount) &&
    "operation_type" in value && (value.operation_type === "income" || value.operation_type === "outcome") &&
    "category" in value && (value.category === "suppliers" || value.category === "sales" ||
      value.category === "operational" || value.category === "administrative" || value.category === "others") &&
    "business_type" in value && (value.business_type === "B2B" || value.business_type === "B2C")
  );
}

export async function fetchFinancialData(): Promise<FinancialMovement[]> {
  const response = await fetch(`${API_BASE_URL}/api/metrics`);
  if (!response.ok) {
    throw new FinancialDataError(`Failed to fetch financial data: HTTP ${response.status}`);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new FinancialDataError("Financial data response is not valid JSON");
  }

  if (!Array.isArray(data)) {
    throw new FinancialDataError("Financial data response is not an array");
  }

  return data.map((movement: unknown, index: number) => {
    if (!isFinancialMovement(movement)) {
      throw new FinancialDataError(`Invalid financial movement at index ${index}`);
    }
    return movement;
  });
}

import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchFinancialData } from "./financial-api";

const movement = {
  create_date: "2024-02-29",
  amount: 100,
  operation_type: "income",
  category: "sales",
  business_type: "B2B",
};

function respondWith(body: string, status = 200) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status })));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchFinancialData", () => {
  it("accepts valid movements and an empty array", async () => {
    const movements = [
      movement,
      ...["suppliers", "operational", "administrative", "others"].map((category) => ({
        ...movement,
        create_date: "0001-01-01",
        amount: 0,
        operation_type: "outcome",
        category,
        business_type: "B2C",
      })),
    ];
    respondWith(JSON.stringify(movements));
    await expect(fetchFinancialData()).resolves.toEqual(movements);
    respondWith("[]");
    await expect(fetchFinancialData()).resolves.toEqual([]);
  });

  it("reports HTTP errors and malformed JSON without exposing the response", async () => {
    respondWith("private body", 500);
    await expect(fetchFinancialData()).rejects.toThrow("HTTP 500");
    respondWith("{private body");
    await expect(fetchFinancialData()).rejects.toMatchObject({
      message: "Financial data response is not valid JSON",
    });
  });

  it("rejects a response that is not an array", async () => {
    respondWith(JSON.stringify(movement));
    await expect(fetchFinancialData()).rejects.toThrow("not an array");
  });

  it.each([
    ["null item", null],
    ["missing field", { ...movement, amount: undefined }],
    ["incorrect amount type", { ...movement, amount: "100" }],
    ["invalid operation", { ...movement, operation_type: "transfer" }],
    ["invalid category", { ...movement, category: "unknown" }],
    ["invalid business type", { ...movement, business_type: "B2X" }],
    ["invalid leap day", { ...movement, create_date: "2023-02-29" }],
    ["invalid month", { ...movement, create_date: "2024-13-01" }],
    ["year zero", { ...movement, create_date: "0000-01-01" }],
    ["invalid date format", { ...movement, create_date: "2024-02-29T00:00:00Z" }],
  ])("rejects %s", async (_description, invalid) => {
    respondWith(JSON.stringify([movement, invalid]));
    await expect(fetchFinancialData()).rejects.toThrow("Invalid financial movement at index 1");
  });

  it("rejects non-finite amounts", async () => {
    respondWith(`[${JSON.stringify(movement).replace('"amount":100', '"amount":1e400')}]`);
    await expect(fetchFinancialData()).rejects.toThrow("Invalid financial movement at index 0");
  });
});

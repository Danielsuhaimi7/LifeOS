export type Allocation = { id: string; name: string; amountSen: number };
export type AllocationPlan = { incomeSen: number; allocations: Allocation[] };
export type AllocationPlans = Record<string, AllocationPlan>;

export function allocationAmount(value: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const sen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(sen) && sen <= 9999999999 ? sen : null;
}

export function allocationTotals(plan: AllocationPlan) {
  const allocated = plan.allocations.reduce((sum, item) => sum + item.amountSen, 0);
  return { allocated, remaining: plan.incomeSen - allocated };
}

export function parseAllocationPlans(value: unknown): AllocationPlans {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: AllocationPlans = {};
  const validAmount = (amount: unknown): amount is number => typeof amount === "number" && Number.isSafeInteger(amount) && amount >= 0 && amount <= 9999999999;
  for (const [month, raw] of Object.entries(value)) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !raw || typeof raw !== "object") continue;
    const plan = raw as Partial<AllocationPlan>;
    if (!validAmount(plan.incomeSen) || !Array.isArray(plan.allocations)) continue;
    const seen = new Set<string>();
    const allocations = plan.allocations.filter((item): item is Allocation => {
      if (!item || typeof item.id !== "string" || seen.has(item.id) || typeof item.name !== "string" || !item.name.trim() || item.name.length > 80 || !validAmount(item.amountSen)) return false;
      seen.add(item.id);
      return true;
    });
    result[month] = { incomeSen: plan.incomeSen, allocations };
  }
  return result;
}

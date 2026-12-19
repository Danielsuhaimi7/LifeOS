import { validBillDate } from "./billSchedule.ts";

export type SavingsGoalInput = {
  name: string;
  targetSen: number;
  targetDate: string | null;
  archived: boolean;
};

export function parseSavingsAmount(value: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const sen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(sen) && sen > 0 && sen <= 9999999999 ? sen : null;
}

export function validateSavingsGoal(input: SavingsGoalInput): string | null {
  if (!input.name.trim() || input.name.trim().length > 80) return "Enter a goal name of up to 80 characters.";
  if (!Number.isSafeInteger(input.targetSen) || input.targetSen <= 0 || input.targetSen > 9999999999) return "Enter a valid target amount.";
  if (input.targetDate && !validBillDate(input.targetDate)) return "Choose a valid target date.";
  return null;
}

export function savingsProgress(savedSen: number, targetSen: number) {
  return {
    remainingSen: Math.max(0, targetSen - savedSen),
    percent: targetSen > 0 ? Math.min(100, Math.max(0, savedSen / targetSen * 100)) : 0,
    complete: targetSen > 0 && savedSen >= targetSen,
  };
}

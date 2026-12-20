import { validBillDate } from "./billSchedule.ts";

export const assetTypes = ["property", "vehicle", "investment", "other"] as const;
export type AssetType = typeof assetTypes[number];
export const assetTypeLabels: Record<AssetType, string> = {
  property: "Property", vehicle: "Vehicle", investment: "Investment", other: "Other asset",
};
export type AssetInput = {
  name: string; type: AssetType; valueSen: number; valuedOn: string; note: string | null; archived: boolean;
};

export function parseAssetValue(value: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const sen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(sen) && sen >= 0 && sen <= 9999999999 ? sen : null;
}

export function validateAsset(input: AssetInput): string | null {
  if (!input.name.trim() || input.name.trim().length > 80) return "Enter an asset name of up to 80 characters.";
  if (!assetTypes.includes(input.type)) return "Choose an asset type.";
  if (!Number.isSafeInteger(input.valueSen) || input.valueSen < 0 || input.valueSen > 9999999999) return "Enter a valid asset value.";
  if (!validBillDate(input.valuedOn)) return "Choose a valid valuation date.";
  if ((input.note?.trim().length ?? 0) > 500) return "Notes can be up to 500 characters.";
  return null;
}

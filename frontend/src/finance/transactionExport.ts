import type { LedgerEntry } from "./transactionSummary";

function csvText(value: string) {
  // Keep text cells as text when opened in spreadsheet applications.
  const text = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function transactionsToCsv(entries: LedgerEntry[]) {
  const header = ["Date", "Type", "Amount (MYR)", "Account", "Destination", "Category", "Memo", "Linked payment"];
  const rows = entries.map((entry) => [
    csvText(entry.date), csvText(entry.kind),
    `${Math.floor(entry.amountSen / 100)}.${String(entry.amountSen % 100).padStart(2, "0")}`,
    csvText(entry.account), csvText(entry.destination ?? ""), csvText(entry.category), csvText(entry.memo),
    csvText(entry.linked ? "Yes" : "No"),
  ].join(","));
  return [header.map(csvText).join(","), ...rows].join("\r\n") + "\r\n";
}

export function downloadTransactionsCsv(entries: LedgerEntry[], filename: string) {
  const blob = new Blob(["\uFEFF", transactionsToCsv(entries)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

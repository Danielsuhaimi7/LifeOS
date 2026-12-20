import type { AccountType } from "./accountRepository";

type BalanceTransaction = {
  kind: "income" | "expense" | "transfer";
  amountSen: number;
  accountId: string;
  toAccountId: string | null;
};

export function accountBalanceSen(accountId: string, accountType: AccountType, openingBalanceSen: number, transactions: BalanceTransaction[]): number {
  return transactions.reduce((balance, item) => {
    if (item.kind === "transfer") {
      if (item.accountId === accountId) return balance + (accountType === "creditCard" ? item.amountSen : -item.amountSen);
      if (item.toAccountId === accountId) return balance + (accountType === "creditCard" ? -item.amountSen : item.amountSen);
      return balance;
    }
    if (item.accountId !== accountId) return balance;
    if (accountType === "creditCard") return balance + (item.kind === "expense" ? item.amountSen : -item.amountSen);
    return balance + (item.kind === "income" ? item.amountSen : -item.amountSen);
  }, openingBalanceSen);
}

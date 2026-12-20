import { accountBalanceSen } from "./accountBalance.ts";
import type { AccountType } from "./accountRepository";

type Account = { id: string; name: string; type: AccountType; openingBalanceSen: number; archived: boolean };
type Transaction = Parameters<typeof accountBalanceSen>[3][number];
type Asset = { id: string; name: string; valueSen: number; archived: boolean };
type Loan = { id: string; name: string; outstandingPrincipalSen: number; archived: boolean };
type Entry = { id: string; name: string; amountSen: number; archived: boolean };

export function calculateNetWorth(accounts: Account[], transactions: Transaction[], assets: Asset[], loans: Loan[]) {
  const accountAssets: Entry[] = [];
  const creditCards: Entry[] = [];
  for (const account of accounts) {
    const entry = { id: account.id, name: account.name, archived: account.archived,
      amountSen: accountBalanceSen(account.id, account.type, account.openingBalanceSen, transactions) };
    if (account.type === "creditCard") creditCards.push(entry);
    else accountAssets.push(entry);
  }
  const manualAssets: Entry[] = assets.filter((item) => !item.archived).map((item) => ({
    id: item.id, name: item.name, amountSen: item.valueSen, archived: false,
  }));
  const activeLoans: Entry[] = loans.filter((item) => !item.archived).map((item) => ({
    id: item.id, name: item.name, amountSen: item.outstandingPrincipalSen, archived: false,
  }));
  const sum = (items: Entry[]) => items.reduce((total, item) => total + item.amountSen, 0);
  const accountAssetsSen = sum(accountAssets);
  const manualAssetsSen = sum(manualAssets);
  const creditCardsSen = sum(creditCards);
  const loansSen = sum(activeLoans);
  const totalAssetsSen = accountAssetsSen + manualAssetsSen;
  const totalLiabilitiesSen = creditCardsSen + loansSen;
  return { accountAssets, creditCards, manualAssets, activeLoans, accountAssetsSen, manualAssetsSen,
    creditCardsSen, loansSen, totalAssetsSen, totalLiabilitiesSen, netWorthSen: totalAssetsSen - totalLiabilitiesSen };
}

export type NetWorth = ReturnType<typeof calculateNetWorth>;

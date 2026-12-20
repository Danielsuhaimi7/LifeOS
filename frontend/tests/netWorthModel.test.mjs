import test from "node:test";
import assert from "node:assert/strict";
import { calculateNetWorth } from "../src/finance/netWorthModel.ts";

const account = (id, type, openingBalanceSen, archived = false) => ({ id, name: id, type, openingBalanceSen, archived });
const transaction = (kind, amountSen, accountId, toAccountId = null) => ({ kind, amountSen, accountId, toAccountId });

test("combines balances, manual assets and outstanding liabilities", () => {
  const worth = calculateNetWorth(
    [account("bank", "bank", 100000), account("card", "creditCard", 20000)],
    [transaction("expense", 5000, "card"), transaction("transfer", 10000, "bank", "card"), transaction("income", 3000, "bank")],
    [{ id: "car", name: "Car", valueSen: 500000, archived: false }],
    [{ id: "loan", name: "Loan", outstandingPrincipalSen: 300000, archived: false }],
  );
  assert.equal(worth.accountAssetsSen, 93000);
  assert.equal(worth.creditCardsSen, 15000);
  assert.equal(worth.totalAssetsSen, 593000);
  assert.equal(worth.totalLiabilitiesSen, 315000);
  assert.equal(worth.netWorthSen, 278000);
});

test("transfers preserve net worth across archived accounts and card credits", () => {
  const accounts = [account("bank", "bank", 10000), account("old", "bank", 0, true), account("card", "creditCard", -1000)];
  const before = calculateNetWorth(accounts, [], [], []);
  const after = calculateNetWorth(accounts, [transaction("transfer", 4000, "bank", "old"), transaction("transfer", 2000, "bank", "card")], [], []);
  assert.equal(before.netWorthSen, 11000);
  assert.equal(after.netWorthSen, before.netWorthSen);
});

test("excludes archived manual assets and loans and supports negative net worth", () => {
  const worth = calculateNetWorth([], [], [{ id: "a", name: "Old", valueSen: 9000, archived: true }],
    [{ id: "l", name: "Old", outstandingPrincipalSen: 5000, archived: true }, { id: "active", name: "Loan", outstandingPrincipalSen: 2000, archived: false }]);
  assert.equal(worth.totalAssetsSen, 0);
  assert.equal(worth.totalLiabilitiesSen, 2000);
  assert.equal(worth.netWorthSen, -2000);
});

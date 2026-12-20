import test from "node:test";
import assert from "node:assert/strict";
import { emptyLocalData } from "../src/local/localModel.ts";
import { connectedCollections, mergeLocalData, parseBackup, validateConnectedData, validateLocalData } from "../src/backup/backupModel.ts";

test("accepts older local exports and rejects invalid links and duplicate IDs", () => {
  const local = emptyLocalData();
  local.accounts.push({ id: "bank", name: "Bank", type: "bank", openingBalanceSen: 1000, archived: false });
  local.transactions.push({ id: "tx", kind: "expense", amountSen: 100, accountId: "bank", toAccountId: null, date: "2027-01-01", category: "", memo: "" });
  assert.equal(validateLocalData(local), true);
  assert.equal(parseBackup(local, "local").format, "lifeos-backup");
  const broken = structuredClone(local);
  broken.transactions[0].accountId = "missing";
  assert.equal(validateLocalData(broken), false);
  local.accounts.push(local.accounts[0]);
  assert.equal(validateLocalData(local), false);
});

test("merges identical local records and rejects conflicting records", () => {
  const first = emptyLocalData();
  first.notes.push({ id: "note", title: "One", body: "Text", kind: "plain", folder: "" });
  assert.deepEqual(mergeLocalData(first, first), first);
  const conflict = structuredClone(first);
  conflict.notes[0].title = "Changed";
  assert.throws(() => mergeLocalData(first, conflict), /different contents/);
  const other = emptyLocalData();
  other.notes.push({ id: "second", title: "Two", body: "", kind: "plain", folder: "" });
  assert.equal(mergeLocalData(first, other).notes.length, 2);
});

test("validates connected timestamps, references and amounts", () => {
  const data = Object.fromEntries(connectedCollections.map((key) => [key, []]));
  const stamp = { $timestamp: [1800000000, 0] };
  data.accounts.push({ id: "bank", data: { name: "Bank", type: "bank", currency: "MYR", openingBalanceSen: 0, archived: false, createdAt: stamp, updatedAt: stamp } });
  data.transactions.push({ id: "tx", data: { kind: "expense", amountSen: 100, occurredAt: stamp, accountId: "bank", toAccountId: null, categoryId: null, memo: null, createdAt: stamp, updatedAt: stamp } });
  assert.equal(validateConnectedData(data), true);
  data.transactions[0].data.amountSen = -1;
  assert.equal(validateConnectedData(data), false);
  data.transactions[0].data.amountSen = 100;
  data.transactions[0].data.accountId = "missing";
  assert.equal(validateConnectedData(data), false);
});

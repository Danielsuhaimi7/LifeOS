# Firestore data model

LOS-005 establishes the first owner-private data contract for the Firebase project's Standard edition default database in `asia-southeast1` (Singapore). The database is currently empty. The first authenticated visit to Tasks, Calendar, or Notes creates a minimal owner profile and reads that feature's records, but only after the reviewed rules are deployed. Rules in the repository have not been deployed.

## Ownership and paths

```text
/users/{uid}
/users/{uid}/tasks/{taskId}
/users/{uid}/taskSeries/{seriesId}
/users/{uid}/appointments/{appointmentId}
/users/{uid}/notes/{noteId}
/users/{uid}/noteFolders/{folderId}
/users/{uid}/accounts/{accountId}
/users/{uid}/categories/{categoryId}
/users/{uid}/budgets/{budgetId}
/users/{uid}/transactions/{transactionId}
/users/{uid}/bills/{billId}
/users/{uid}/billPayments/{billId}_{dueDate}
/users/{uid}/loans/{loanId}
/users/{uid}/loanRepayments/{repaymentId}
/users/{uid}/savingsGoals/{goalId}
/users/{uid}/savingsContributions/{contributionId}
```

The authenticated Firebase UID is the owner key in the path. The private profile also stores `ownerUid` and rules require it to match the path. Child records omit duplicate UID fields: their parent path is the canonical owner boundary. Every child operation requires the parent profile to exist. The profile cannot be deleted from the client because Firestore does not cascade-delete its subcollections.

All profiles and records are private. There is no sharing, public profile, role, or administrator field. Unknown collection paths and nested subcollections are denied by default. Collection-group queries across users are not part of this model.

## Collection contracts

| Path | Required fields and constraints |
|---|---|
| `users/{uid}` | `ownerUid` must equal `uid`; `displayName` nullable string up to 80 chars; `timeZone` is `Asia/Kuala_Lumpur`; `currency` is `MYR`; `dateFormat` is `DD/MM/YYYY`; `weekStartsOn` is `0`; `createdAt`, `updatedAt` are timestamps. |
| `tasks/{taskId}` | `title` 1–160 chars; `description` nullable string up to 4,000; `category` nullable string up to 60; `status`: `todo`, `inProgress`, `done`, or `cancelled`; `priority`: `low`, `normal`, or `high`; `dueAt` and `completedAt` nullable timestamps; `recurrenceId` and `occurrenceDate` nullable; timestamps. `done` requires `completedAt`; other statuses require it to be null. |
| `taskSeries/{seriesId}` | `title`, `description`, `category`, `priority`; `frequency`: daily, weekly, or monthly; `interval`: 1–30; `startDate` and optional inclusive `endDate` as Kuala Lumpur `YYYY-MM-DD` date keys; `anchorDay` 1–31 for monthly dates; `anchorWeekday` 0–6 for weekly dates; `currentOccurrenceId`; `active`; timestamps. |
| `appointments/{id}` | `title` 1–160 chars; `details` nullable up to 2,000; `location` nullable up to 200; `startAt` and `endAt` timestamps with end after start; `allDay` boolean; `timeZone` is `Asia/Kuala_Lumpur`; `taskId` nullable ID of a task in the same user's task collection; timestamps. All-day end time is exclusive in storage and inclusive in the form. |
| `notes/{noteId}` | `title` 1–160 chars; `body` string up to 20,000; `kind`: `plain` or `checklist` (checklist lines are saved as readable text); `folderId`, `taskId`, and `appointmentId` nullable IDs referencing records in the same user's tree; timestamps. |
| `noteFolders/{folderId}` | `name` 1–60 chars; timestamps. Folders are retained as stable references for notes. |
| `accounts/{accountId}` | `name` 1–80; `type`: `cash`, `bank`, `investment`, `creditCard`, or `other`; `currency` is `MYR`; `openingBalanceSen` integer within ±9,999,999,999; `archived` boolean; timestamps. No account or card numbers are stored. |
| `categories/{categoryId}` | `name` 1–60; `kind`: `income` or `expense`; `colorKey` nullable up to 32; `archived` boolean; timestamps. |
| `budgets/{budgetId}` | `categoryId` safe ID of an active expense category; `monthKey` as `YYYY-MM`; `amountSen` positive integer up to 9,999,999,999; timestamps. The document ID is `{monthKey}_{categoryId}`, allowing one budget per category per month. |
| `transactions/{transactionId}` | `kind`: `income`, `expense`, or `transfer`; `amountSen` positive integer up to 9,999,999,999; `occurredAt` timestamp; `accountId` safe document ID; `toAccountId` and `categoryId` nullable safe IDs; `memo` nullable up to 1,000; timestamps. Transfers require two different active accounts and no category. Non-transfer categories, when present, must match the transaction kind. Referenced account/category documents must exist under the same user's path and be active. |

LOS-007 adds recurring task series. Each series keeps one current occurrence; completed occurrences remain as ordinary task records. A missed current occurrence stays visible as overdue until completed, cancelled, or deleted. Any additional missed dates are skipped when the next occurrence is generated, so returning after time away does not create a large backlog. Monthly schedules keep their original day number and use the last day of shorter months. Changing a series updates its future schedule and template while leaving existing occurrences unchanged. Bills, loans, savings goals, assets, and reports remain deferred to their feature tickets. No personal records are included in this model or repository.

LOS-008 adds the Calendar appointment interface. The calendar reads and writes only the signed-in user's appointments. Optional task links must point to a task under the same user path. Appointments can overlap, but the editor warns before saving. Calendar dates and times use `Asia/Kuala_Lumpur`; desktop uses a month grid and mobile shows a week strip with the selected day's agenda.

LOS-009 adds plain-text and checklist notes, simple folders, edited-time sorting, autosave status, and optional same-owner task and appointment links. Notes can be left unfiled. Deleting a note requires confirmation; folder records are kept so they remain safe references.

LOS-012 adds account management for cash, bank, investment, credit card, and other asset accounts. Account records store a display name, type, MYR opening balance in integer sen, and archived state. They do not store account or card numbers. LOS-013 derives current balances from the opening amount and transaction history without changing the stored opening balance.

LOS-013 adds income and expense transactions. Each transaction records a positive integer amount in sen, date, account, optional category, and optional memo. Categories can be created as they are first used. LOS-014 adds transfers between two different active accounts without a category, and credit card liability balance handling. Asset balances are opening balance plus income and incoming transfers, minus expenses and outgoing transfers. Credit card amounts owed are opening amount plus charges and outgoing transfers, minus payments and income credits. LOS-015 lets the owner edit or delete transactions; edits preserve `createdAt`, refresh `updatedAt`, and recalculate derived balances from the updated history. Edits can retain an existing archived account/category reference, but cannot assign a new archived reference. Deletion requires an explicit confirmation in the Finance interface.

LOS-016 adds an owner-scoped Home finance overview. It summarizes net position across account balances, current-month income and expenses, and active account count from existing account and transaction records. Net position includes archived accounts so transfers to or from an archived account remain balanced. Transfers do not count as income or expenses. The summary uses Kuala Lumpur calendar-month boundaries and does not write derived totals to Firestore.

LOS-017 adds a Settings view for the signed-in Firebase account and LifeOS regional defaults. It displays the authenticated profile information and the app-wide time zone, currency, date format, and week start; these defaults remain fixed and are not written by the Settings page.

LOS-018 adds category management and monthly expense budgets. Categories can be created, renamed, archived, and restored; archived categories remain available to label historical transactions. A budget sets a positive MYR amount in integer sen for one expense category and one Kuala Lumpur calendar month. Spending progress is derived from categorized expense transactions in that month; income and transfers are excluded. Budget totals are not stored as transaction aggregates.

## LOS-019 bill schedules

Each bill stores a name, expected amount in integer sen, first due date as a Kuala Lumpur `YYYY-MM-DD` date, frequency (`once`, `weekly`, `monthly`, or `yearly`), optional expense category ID and notes, archived state, and timestamps. Monthly and yearly schedules retain the original day where possible and use the last day of shorter months.

Bills can be edited, archived, and restored. The first due date remains the outstanding date until linked payment processing is implemented in LOS-020. The client data contract is prepared locally and live persistence remains unverified.

## LOS-020 linked bill payments

Recording a payment creates an expense transaction and a bill payment record together. The payment stores the bill ID, scheduled due date, actual payment date, amount in sen, account ID, transaction ID, and creation timestamp. The expense stores a `billPaymentId` reference. A bill retains `hasPayments` once a payment has been recorded, keeping its original schedule fixed.

The payment ID combines the bill ID and due date to identify one payment per occurrence. Reversing a payment removes its linked expense and payment record together and reopens that occurrence. Corrections can be recorded by reversing and entering the payment again. Live persistence remains unverified.

## LOS-021 loan management

Each loan stores a name, optional lender, original and outstanding principal in integer sen, installment amount in integer sen, payment frequency, next due date, optional payment account ID, archived state, and timestamps. Frequency can be weekly, monthly, or yearly. The outstanding principal cannot exceed the original principal.

The Finance page shows active outstanding principal, loan status, and installment details. Loan records can be edited, archived, and restored. LOS-022 adds repayment processing and automatic principal updates. Live persistence remains unverified.

## LOS-022 loan repayments

Recording a repayment creates a linked expense and repayment record, reduces outstanding principal, and advances the scheduled due date together. The user enters the total and principal portion from the lender statement. The remainder is recorded as interest. Amounts use integer sen.

Repayment records store the loan, account, expense, scheduled and actual dates, principal, interest, and schedule position. The linked expense stores a `loanRepaymentId`. The original schedule anchor preserves month-end dates.

The latest repayment can be reversed together with its expense to restore principal and the due date. Reverse newer repayments first when correcting an older entry. Principal and schedule fields remain fixed while repayments exist. Live persistence remains unverified.

## LOS-023 savings goals

Savings goals store a name, target amount in integer sen, optional target date, saved amount, archived state, and timestamps. Contributions store the goal ID, amount in sen, date, optional note, and creation timestamp.

Recording or reversing a contribution updates the goal balance and contribution record together. Contributions track progress only and do not move money between accounts. Goals can be edited, archived, and restored. Live persistence remains unverified.

## LOS-024 manually valued assets

An asset stores a name, type (property, vehicle, investment, or other), estimated value in integer sen, valuation date, optional note, archived state, and timestamps. Assets are entered and updated manually. They are intended for items whose value is not already represented by an account.

The Finance page supports adding, editing, archiving, and restoring assets. The local test workspace also supports these actions. Live persistence remains unverified.

## LOS-025 net worth

Net worth is derived from account balances, active manual asset valuations, credit card balances, and active loan principal. Archived accounts remain included so historical transfers still balance. Archived manual assets and loans are excluded. Savings goals are not counted separately because they track progress without moving money.

The Finance page shows total assets, total liabilities, net worth and a per-item breakdown. No net worth totals are stored.

## Validation and write conventions

- Firestore Rules allow only the fields listed for each document and enforce required fields, types, string lengths, enum values, integer ranges, and business constraints on both create and update.
- `createdAt` and `updatedAt` must be written with `serverTimestamp()`. Rules require both to equal Firestore's `request.time` on create; `createdAt` is immutable and `updatedAt` must equal `request.time` on update.
- Dates and instants use Firestore timestamps. The app interprets user date/time input in `Asia/Kuala_Lumpur` and formats dates as `DD/MM/YYYY`.
- Money is stored as integer sen; never use floating point for amounts.
- Document IDs should be generated by Firestore or match the safe ID pattern in the rules. References use IDs rather than client-supplied document paths.
- Budget document IDs use `{monthKey}_{categoryId}` so each owner has at most one budget per expense category per month. The month query uses Firestore's automatic single-field index.
- Account and category references are checked against active documents in the same user's tree. Later data-access code should still validate form input and handle deleted/archived references.
- User profile creation must happen before creating child records. LOS-006 initializes the minimal profile for the Tasks feature; later data-access features should reuse that owner profile.
- Standard single-field indexes are automatic. Add composite indexes only alongside actual queries that require them.
- This model is a starting contract. New collections or fields require a schema and rules update before client code writes them.

## Current project setup

The empty default database was created in Standard edition in `asia-southeast1` (Singapore), on the Firebase Spark plan. Scheduled backups were not enabled because Firebase requires Blaze billing for that feature. The database was created with production-mode default-deny rules. This repository's `backend/firestore.rules` is a prototype for review; it has not been deployed.

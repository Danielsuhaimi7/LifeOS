# Financial integrity testing

LOS-035 covers the financial portion of the ticket with automated model tests.
The security testing portion remains unperformed.

Run from the repository root with Node.js 26

```text
node --test frontend/tests/*.test.mjs
npm run build
```

The financial integrity tests cover transfers between assets and credit cards,
recurring bill payment retries, repayment retries and reversal order, cash-flow
totals, interest effects on net worth, and invalid amounts or reused IDs.

Local bill and loan payment forms retain the scheduled date selected when the
form opens. A repeated submission for that date is rejected after the first
payment advances the schedule. Reopen the form to record the next occurrence.

These checks exercise local and shared calculations. Live connected payment
processing has not been tested against Firebase.

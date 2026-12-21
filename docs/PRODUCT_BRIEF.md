# LifeOS product brief

A private, single-user personal app for desktop and iPhone.

## Planned areas
Tasks and recurring tasks; calendar and appointments; notes and checklists; accounts, transactions, bills, loans, budgets, savings, assets, reports, and exports; dashboard, search, settings, and backup.

## Product conventions
- Responsive web app with an installable PWA path
- Light, minimalist interface with off-white surfaces and muted sage accents
- MYR stored as integer sen
- Display dates as DD/MM/YYYY
- Timezone Asia/Kuala_Lumpur; Sunday week start

## Cost and delivery
Target RM0/month. Check free-tier limits and reminder feasibility before enabling cloud services. Paid services require explicit approval. Build one ticket at a time.

## Financial reports

LOS-027 adds Finance reports for a selected date range. Reports show income,
expenses, net cash flow, category breakdowns, monthly trends and recorded loan
repayment details. Transfers are excluded from cash flow. Repayments appear
in expense totals when recorded and are also shown separately for reference.

## Exports

LOS-028 lets users download transactions as CSV from Finance. The current view
respects the selected month and transaction type, and an all-transactions
option exports the full list. Financial Reports includes a print layout for
printing or choosing Save as PDF in the browser print dialog.

## Notification centre

LOS-029 adds an in-app inbox for due tasks, today's appointments and bills
and loan payments due within three days or overdue. Read state and history
are stored in the current browser. LifeOS checks these items while open.
Background delivery remains subject to the later reminder tickets.


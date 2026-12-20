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

## Reminder processing

LOS-031 processes reminders in-app while LifeOS is open. Tasks notify on their
due date or when overdue, appointments on their date, and bills and loan
payments up to three days before they are due or when overdue. A task with the
category Expiry uses its due date as the expiry date and follows the same
three-day window. Completed tasks and paid or archived finance items are
excluded. Each source and due date identifies one inbox entry, with read state
preserved as its status changes. History remains in the current browser.
Closed-app delivery is unavailable under the current approach.

## Settings and preferences

LOS-032 adds browser-local appearance, numeric date format, MYR display,
clock display time zone and calendar week-start preferences. Defaults remain
light appearance, DD/MM/YYYY, RM, Kuala Lumpur and Sunday. Financial values
remain in sen and schedules use Kuala Lumpur dates and times. Clock labels
can show another time zone. Preferences can be restored to defaults in Settings.

## Category customization

LOS-033 adds task category management in Settings and local income and expense
category management in the test workspace. Categories can be added, renamed,
archived and restored. Renaming updates matching records, and archiving keeps
historical labels. The task category Expiry retains its reminder behaviour.
Task category lists and local category choices are stored in the current
browser. Connected finance categories remain managed in Finance and retain
their existing shared data and budget references.

## Backup and restore

LOS-034 exports versioned JSON backups from Settings. Local backups contain
workspace records and support validated merge or confirmed replacement.
Earlier local JSON exports can also be imported. Merge keeps identical records
and stops on conflicting IDs or incomplete links.

Connected backups read the signed-in workspace from Firebase. Restore adds
missing records in one transaction, with a limit of 400 additions. Existing
records with conflicting contents stop the restore. Connected creation and
update timestamps are set to the restore time. Live connected restore still
needs verification against the configured Firebase project.

Browser preferences and category lists can be restored optionally. Notification
history is excluded. Backups contain personal data and should be kept privately.

## iPhone installation

LOS-036 adds standalone web app metadata, Home Screen icons, safe-area
layouts and installation instructions in connected Settings. See
[iPhone installation](IPHONE_INSTALLATION.md) for the hosting prerequisite
and Safari steps.


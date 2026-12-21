# LifeOS navigation

- Home: /
- Tasks: /tasks
- Calendar: /calendar
- Notes: /notes
- Finance: /finance
- Tools Hub: /tools
- Settings: /settings

Desktop shows the main sections in the sidebar. Mobile keeps Home, Tasks,
Calendar and Finance in the bottom bar. More opens the Tools Hub, which groups
Notes, Notifications and Settings under Workspace and links directly to
Transactions, Bills, Loans, Savings, Net worth and Reports under Finance tools.
React Router handles connected navigation and active states. The local
workspace supports equivalent hash links, including links to individual
Finance views. Firebase Hosting rewrites app paths to index.html for direct
links and refreshes.

Home is the LOS-010/LOS-016 dashboard with today's tasks, overdue counts, upcoming appointments, quick links, and an overview of account net position and current-month income and expenses. The Tasks route provides task management from LOS-006/LOS-007. Calendar provides one month at a time with previous, next and Today controls and date selection and appointment management. Notes provides plain-text and checklist notes, folders, autosave, and optional links from LOS-009. Finance provides account management, income/expense activity, transfers, credit card balance tracking, transaction corrections, category management, and monthly expense budgets, bills, linked payments, and loans from LOS-012–LOS-015 and LOS-018–LOS-021. Settings shows the signed-in account and regional defaults in LOS-017.




Unauthenticated visitors see the Google sign-in screen. App routes render only after Firebase confirms a signed-in user. See docs/FIREBASE_SETUP.md to configure the local Firebase web app.


The Search page is currently removed from navigation and routing. Local Home can add sample records without replacing existing records.

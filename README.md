# LifeOS

A private personal life-management app for tasks, appointments, notes, and finance.

## Foundation status
The repository contains the React + TypeScript frontend, Google Authentication integration, and Firestore configuration scaffolding. Connect a Firebase project locally before opening the app. Project values stay local in the ignored frontend/.env.local file. The app is not deployed. Do not add credentials or personal data to Git.

## Requirements
- Node.js 26 LTS
- npm
- Git

## Run the frontend
From the repository root:
- Install: npm --prefix frontend install
- Develop: npm run dev
- Build: npm run build
- Typecheck: npm run typecheck

## Local test workspace

Run `npm run dev:local` from the repository root and open
`http://127.0.0.1:5180/`.

This separate workspace uses LifeOS components and finance calculations with
locally stored test records. It includes tasks, appointments, notes, finance,
settings. It starts empty and does not sync with Firebase. On Home, choose
Load sample data to add example records while keeping existing records.
Records belong to the browser profile and origin used to open the workspace.
Use Settings to export or import a JSON copy before clearing browser data.

The Firebase-connected app remains available through `npm run dev`.
The local workspace has its own screens and may differ from the connected app.

## Layout
- frontend/ — React, TypeScript, and Vite web app
- backend/ — Firestore rules and indexes
- shared/ — reserved for shared models when a real need appears
- docs/ — product and architecture notes
- .agents/ and .codex/agents/ — LifeOS-specific agent guidance

The app integrates Firebase Authentication and Cloud Firestore. Connect a Firebase project locally to use Tasks, Calendar, Notes, and Finance. Home summarizes tasks, appointments, current-month income and expenses, and account net position. Settings shows the signed-in account and LifeOS regional defaults. Hosting is not deployed. See docs/FIREBASE_SETUP.md, docs/FIRESTORE_DATA_MODEL.md, and docs/ARCHITECTURE.md. No paid service should be enabled without explicit approval.


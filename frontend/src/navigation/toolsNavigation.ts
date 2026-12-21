export const toolGroups = [
  {
    title: "Workspace",
    description: "Your notes, updates and preferences",
    items: [
      { id: "notes", label: "Notes", description: "Plain notes and checklists", path: "/notes", local: "notes" },
      { id: "notifications", label: "Notifications", description: "Review your reminders and inbox", path: "/notifications", local: "notifications" },
      { id: "settings", label: "Settings", description: "Personalise LifeOS and manage backups", path: "/settings", local: "settings" },
    ],
  },
  {
    title: "Finance tools",
    description: "Jump straight to a financial view",
    items: [
      { id: "expense", label: "Quick expense", description: "Open the expense entry form", path: "/finance/transactions?type=expense", local: "finance" },
      { id: "allocation", label: "Money allocation", description: "Plan monthly amounts for different purposes", path: "/finance#allocation", local: "finance" },
      { id: "transactions", label: "Transactions", description: "Review income, expenses and transfers", path: "/finance/transactions", local: "finance" },
      { id: "bills", label: "Bills", description: "Manage recurring bills and payments", path: "/finance#bills", local: "finance" },
      { id: "loans", label: "Loans", description: "Track balances and repayments", path: "/finance#loans", local: "finance" },
      { id: "savings", label: "Savings", description: "Review savings goals", path: "/finance#savings", local: "finance" },
      { id: "net-worth", label: "Net worth", description: "Review assets and liabilities", path: "/finance#net-worth", local: "finance" },
      { id: "reports", label: "Reports", description: "Explore financial summaries and trends", path: "/finance/reports", local: "finance" },
    ],
  },
] as const;

export type ToolDestination = typeof toolGroups[number]["items"][number];
export type ToolId = ToolDestination["id"];

export function toolLocalHref(item: ToolDestination) {
  return item.local === "finance" ? `#finance/${item.id}` : `#${item.local}`;
}

import { Card } from "../components/ui";
import type { NetWorth } from "./netWorthModel";

function currency(sen: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(sen / 100);
}

export function NetWorthSummary({ worth }: { worth: NetWorth }) {
  const groups = [
    { title: "Account assets", entries: worth.accountAssets },
    { title: "Manually valued assets", entries: worth.manualAssets },
    { title: "Credit cards", entries: worth.creditCards },
    { title: "Loans", entries: worth.activeLoans },
  ];
  return <section className="finance-planning" aria-label="Net worth">
    <div className="finance-section-heading"><div><p className="text-eyebrow">YOUR FINANCIAL POSITION</p><h2>Net worth</h2></div></div>
    <div className="finance-overview-strip">
      <Card><span>Total assets</span><strong>{currency(worth.totalAssetsSen)}</strong></Card>
      <Card><span>Total liabilities</span><strong>{currency(worth.totalLiabilitiesSen)}</strong></Card>
      <Card><span>Net worth</span><strong>{currency(worth.netWorthSen)}</strong></Card>
    </div>
    <details className="finance-bill-editor"><summary>View calculation breakdown</summary>
      {groups.map((group) => <div className="finance-budget-row" key={group.title}><strong>{group.title}</strong>
        {group.entries.length ? group.entries.map((entry) => <div className="finance-budget-row-heading" key={entry.id}>
          <span>{entry.name}{entry.archived ? " · Archived" : ""}</span><span>{currency(entry.amountSen)}</span>
        </div>) : <span>None</span>}
      </div>)}
    </details>
    <p className="account-privacy-note">Net worth is assets minus liabilities. Archived accounts remain included to preserve recorded balances. Archived manual assets and loans are excluded. Savings goals are not counted separately.</p>
  </section>;
}

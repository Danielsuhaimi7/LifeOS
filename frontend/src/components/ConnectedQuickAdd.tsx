import { lazy, Suspense } from "react";
import { QuickAddDialog } from "./QuickAddDialog";

const ConnectedForm = lazy(() => import("./ConnectedQuickAddForm"));
export function ConnectedQuickAdd() {
  return <QuickAddDialog render={(kind, close) => <Suspense fallback={<p role="status">Loading form…</p>}><ConnectedForm key={kind} kind={kind} close={close} /></Suspense>} />;
}

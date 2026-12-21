import { CategoryManager } from "./CategoryManager";
import { categoryKey, type CatalogKind } from "./categoryCatalog";
import type { LocalData } from "../local/localModel";
import { updateLocalData } from "../local/localStore";

export function LocalCategorySettings({ data }: { data: LocalData }) {
  const discovered = [
    ...data.tasks.flatMap((item) => item.category ? [{ kind: "task" as const, name: item.category }] : []),
    ...data.transactions.flatMap((item) => item.kind !== "transfer" && item.category ? [{ kind: item.kind, name: item.category }] : []),
    ...data.bills.flatMap((item) => item.category ? [{ kind: "expense" as const, name: item.category }] : []),
  ];
  function rename(kind: CatalogKind, oldName: string, newName: string) {
    const matches = (name: string | undefined) => !!name && categoryKey(name) === categoryKey(oldName);
    updateLocalData((draft) => {
      if (kind === "task") draft.tasks.forEach((item) => { if (matches(item.category)) item.category = newName; });
      else {
        draft.transactions.forEach((item) => { if (item.kind === kind && matches(item.category)) item.category = newName; });
        if (kind === "expense") draft.bills.forEach((item) => { if (matches(item.category)) item.category = newName; });
      }
    });
  }
  return <CategoryManager scope="local" kinds={["task", "income", "expense"]} discovered={discovered} onRename={rename}
    note="Renaming updates matching local records. Archived categories remain on historical records. Category choices are saved in this browser." />;
}

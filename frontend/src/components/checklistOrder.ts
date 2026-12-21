export function moveChecklistItem<T>(items: T[], index: number, checked: boolean): T[] {
  if (index < 0 || index >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(index, 1);
  if (checked) next.push(item);
  else next.unshift(item);
  return next;
}

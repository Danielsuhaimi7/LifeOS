export const homeWidgets = ["finance", "tasks", "upcoming", "commitments", "transactions"] as const;
export type HomeWidget = typeof homeWidgets[number];
export const homeWidgetLabels: Record<HomeWidget, string> = {
  finance: "Finance", tasks: "Today's tasks", upcoming: "Coming up", commitments: "Upcoming payments", transactions: "Recent transactions",
};

export function parseHiddenHomeWidgets(value: unknown): HomeWidget[] {
  return Array.isArray(value) ? homeWidgets.filter((widget) => value.includes(widget)) : [];
}

export function parseHomeWidgetOrder(value: unknown): HomeWidget[] {
  const result: HomeWidget[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      const widget = homeWidgets.find((entry) => entry === item);
      if (widget && !result.includes(widget)) result.push(widget);
    }
  }
  return [...result, ...homeWidgets.filter((widget) => !result.includes(widget))];
}

export function moveHomeWidget(order: HomeWidget[], index: number, offset: number): HomeWidget[] {
  const target = index + offset;
  if (index < 0 || index >= order.length || target < 0 || target >= order.length) return order;
  const next = [...order];
  const [widget] = next.splice(index, 1);
  next.splice(target, 0, widget);
  return next;
}

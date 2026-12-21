import type { ReactNode } from "react";
import { usePreferences } from "../settings/usePreferences";
import type { HomeWidget } from "../settings/homeWidgetOrder";

export function HomeWidgetLayout({ widgets }: { widgets: Record<HomeWidget, ReactNode> }) {
  const { homeWidgetOrder } = usePreferences();
  return <div className="home-widget-layout">
    {homeWidgetOrder.map((widget) => <div className="home-widget" key={widget}>{widgets[widget]}</div>)}
  </div>;
}

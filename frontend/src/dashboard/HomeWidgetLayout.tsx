import type { ReactNode } from "react";
import { usePreferences } from "../settings/usePreferences";
import type { HomeWidget } from "../settings/homeWidgetOrder";

export function HomeWidgetLayout({ widgets }: { widgets: Record<HomeWidget, ReactNode> }) {
  const { homeWidgetOrder, homeHiddenWidgets } = usePreferences();
  const visible = homeWidgetOrder.filter((widget) => !homeHiddenWidgets.includes(widget));
  return <div className="home-widget-layout">
    {visible.length === 0 && <p className="settings-note">All Home widgets are hidden. Choose widgets in Settings to show them here.</p>}
    {visible.map((widget) => <div className="home-widget" key={widget}>{widgets[widget]}</div>)}
  </div>;
}

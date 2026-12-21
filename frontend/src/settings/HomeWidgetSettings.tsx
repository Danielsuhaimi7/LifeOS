import { Button, Card } from "../components/ui";
import { homeWidgetLabels, moveHomeWidget } from "./homeWidgetOrder";
import { savePreferences } from "./preferences";
import { usePreferences } from "./usePreferences";
import { useState } from "react";

export function HomeWidgetSettings() {
  const preferences = usePreferences();
  const [message, setMessage] = useState("");
  const order = preferences.homeWidgetOrder;
  function move(index: number, offset: number) {
    try {
      savePreferences({ ...preferences, homeWidgetOrder: moveHomeWidget(order, index, offset) });
      setMessage("Home widget order saved in this browser.");
    } catch { setMessage("The order could not be saved in this browser."); }
  }
  return <section className="settings-section" aria-labelledby="home-widgets-heading">
    <div className="settings-section-heading"><div><p className="text-eyebrow">YOUR DASHBOARD</p><h2 id="home-widgets-heading">Home widgets</h2></div></div>
    <p className="settings-note">Move widgets up or down to change their order on Home.</p>
    <Card className="home-widget-settings">
      <ol>{order.map((widget, index) => <li key={widget}>
        <span>{homeWidgetLabels[widget]}</span>
        <div>
          <Button variant="ghost" aria-label={`Move ${homeWidgetLabels[widget]} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</Button>
          <Button variant="ghost" aria-label={`Move ${homeWidgetLabels[widget]} down`} disabled={index === order.length - 1} onClick={() => move(index, 1)}>↓</Button>
        </div>
      </li>)}</ol>
    </Card>
    <p className="settings-note" role="status">{message}</p>
  </section>;
}

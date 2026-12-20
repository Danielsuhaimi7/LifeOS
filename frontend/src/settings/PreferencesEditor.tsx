import { useState } from "react";
import { Button, Card } from "../components/ui";
import { defaultPreferences, savePreferences, timeZones, type Preferences } from "./preferences";
import { usePreferences } from "./usePreferences";

export function PreferencesEditor() {
  const preferences = usePreferences();
  const [message, setMessage] = useState("");
  function update<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    try { savePreferences({ ...preferences, [key]: value }); setMessage("Preferences saved in this browser."); }
    catch { setMessage("Preferences could not be saved in this browser."); }
  }
  return <section className="settings-section" aria-labelledby="display-preferences-heading">
    <div className="settings-section-heading"><div><p className="text-eyebrow">YOUR WORKSPACE</p><h2 id="display-preferences-heading">Preferences</h2></div></div>
    <Card className="settings-details">
      <label><span>Appearance</span><select value={preferences.theme} onChange={(event) => update("theme", event.target.value as Preferences["theme"])}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>
      <label><span>Date format</span><select value={preferences.dateFormat} onChange={(event) => update("dateFormat", event.target.value as Preferences["dateFormat"])}><option value="DMY">DD/MM/YYYY</option><option value="MDY">MM/DD/YYYY</option><option value="ISO">YYYY-MM-DD</option></select></label>
      <label><span>MYR display</span><select value={preferences.currencyDisplay} onChange={(event) => update("currencyDisplay", event.target.value as Preferences["currencyDisplay"])}><option value="symbol">RM</option><option value="code">MYR</option></select></label>
      <label><span>Display time zone</span><select value={preferences.displayTimeZone} onChange={(event) => update("displayTimeZone", event.target.value as Preferences["displayTimeZone"])}>{timeZones.map((zone) => <option key={zone} value={zone}>{zone}</option>)}</select></label>
      <label><span>Calendar week starts</span><select value={preferences.weekStart} onChange={(event) => update("weekStart", event.target.value as Preferences["weekStart"])}><option value="sunday">Sunday</option><option value="monday">Monday</option></select></label>
    </Card>
    <p className="settings-note">Preferences are saved in this browser. Schedules and financial dates remain on Kuala Lumpur time. The display time zone applies to clock labels.</p>
    <Button variant="ghost" onClick={() => { try { savePreferences(defaultPreferences); setMessage("Defaults restored."); } catch { setMessage("Preferences could not be saved in this browser."); } }}>Restore defaults</Button>
    <p role="status" className="settings-note">{message}</p>
  </section>;
}

import { useEffect, useState } from "react";
import { Card } from "../components/ui";

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export function InstallLifeOS() {
  const [installed, setInstalled] = useState(isInstalled);
  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)");
    const refresh = () => setInstalled(isInstalled());
    media.addEventListener("change", refresh);
    window.addEventListener("pageshow", refresh);
    return () => { media.removeEventListener("change", refresh); window.removeEventListener("pageshow", refresh); };
  }, []);
  return <section className="settings-section" aria-labelledby="install-lifeos-heading">
    <div className="settings-section-heading"><div><p className="text-eyebrow">IPHONE</p><h2 id="install-lifeos-heading">Install LifeOS</h2></div></div>
    <Card className="finance-planning-card">
      {installed ? <p>LifeOS is open as an installed web app.</p> : <>
        <p>On your iPhone, open the hosted LifeOS website in Safari.</p>
        <ol className="install-steps">
          <li>Tap Share</li>
          <li>Choose Add to Home Screen</li>
          <li>Turn on Open as Web App if shown, then tap Add</li>
        </ol>
        <p className="settings-note">The PC local test address is not the hosted website. Installation is available after the app is hosted at an address your iPhone can open.</p>
      </>}
    </Card>
  </section>;
}

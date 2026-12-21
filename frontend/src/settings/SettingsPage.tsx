import { HomeWidgetSettings } from "./HomeWidgetSettings";
import { SettingsJump } from "./SettingsJump";
import { Card } from "../components/ui";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { PreferencesEditor } from "./PreferencesEditor";
import { ConnectedCategorySettings } from "../categories/ConnectedCategorySettings";
import { BackupPanel } from "../backup/BackupPanel";
import { exportConnected, mergeConnected } from "../backup/connectedBackup";
import { validateConnectedData } from "../backup/backupModel";
import { InstallLifeOS } from "./InstallLifeOS";

function providerLabel(providerId: string) {
  if (providerId === "google.com") return "Google";
  if (providerId === "password") return "Email and password";
  return providerId;
}

export function SettingsPage() {
  const { user } = useAuth();
  const providers = user?.providerData.map((provider) => providerLabel(provider.providerId)).filter(Boolean) ?? [];

  return <div className="settings-page">
    <header className="settings-heading">
      <div>
        <p className="text-eyebrow">YOUR LIFEOS</p>
        <h1 className="heading-display">Settings</h1>
        <p className="text-body">Your account and the preferences used across LifeOS.</p>
      </div>
    </header>

    <section className="settings-section" aria-labelledby="settings-account-heading">
      <div className="settings-section-heading">
        <div><p className="text-eyebrow">SIGNED-IN PROFILE</p><h2 id="settings-account-heading">Account</h2></div>
      </div>
      <Card className="settings-details">
        <div><span>Name</span><strong>{user?.displayName?.trim() || "Not provided"}</strong></div>
        <div><span>Email</span><strong>{user?.email || "Not available"}</strong></div>
        <div><span>Sign-in method</span><strong>{providers.length ? [...new Set(providers)].join(", ") : "Google"}</strong></div>
      </Card>
    </section>

    <SettingsJump />
    <div id="settings-preferences"><PreferencesEditor /></div><div id="settings-widgets"><HomeWidgetSettings /></div>
    <div id="settings-install"><InstallLifeOS /></div>
    <div id="settings-categories">{user && <ConnectedCategorySettings key={user.uid} userId={user.uid} />}</div>
    <div id="settings-backup">{user && <BackupPanel key={user.uid} workspace="connected" scope={`connected:${user.uid}`}
      getData={() => exportConnected(user.uid)} restore={async (backup) => {
        if (!validateConnectedData(backup.data)) throw new Error("Invalid connected records.");
        await mergeConnected(user.uid, backup.data);
      }} />}</div>
  </div>;
}

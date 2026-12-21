export function SettingsJump({ local = false }: { local?: boolean }) {
  const sections = [
    ["preferences", "Preferences"], ["widgets", "Home widgets"], ["backup", "Backup"],
    ...(local ? [] : [["install", "Installation"], ["categories", "Categories"]]),
  ];
  return <nav className="settings-jump" aria-label="Settings sections">
    {sections.map(([id, label]) => <button type="button" key={id}
      onClick={() => document.getElementById(`settings-${id}`)?.scrollIntoView({ block: "start" })}>{label}</button>)}
  </nav>;
}

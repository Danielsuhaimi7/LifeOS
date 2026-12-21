import { toolGroups, toolLocalHref, type ToolDestination } from "./toolsNavigation";

export function ToolsHub({ onNavigate, local = false }: { onNavigate: (destination: ToolDestination) => void; local?: boolean }) {
  return <div className="tools-hub">
    <header className="tools-hub-heading">
      <p className="text-eyebrow">YOUR WORKSPACE</p>
      <h1 className="heading-display">Tools &amp; more</h1>
      <p className="text-body">Find the other parts of your LifeOS workspace.</p>
    </header>
    {toolGroups.map((group) => <section className="tools-hub-section" key={group.title}>
      <div className="tools-hub-section-heading"><h2>{group.title}</h2><p>{group.description}</p></div>
      <div className="tools-hub-grid">{group.items.map((item) => <a
        className="tools-hub-link" key={item.id} href={local ? toolLocalHref(item) : item.path}
        onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onNavigate(item);
        }}>
        <span><strong>{item.label}</strong><small>{item.description}</small></span>
        <span className="tools-hub-arrow" aria-hidden="true">›</span>
      </a>)}</div>
    </section>)}
  </div>;
}

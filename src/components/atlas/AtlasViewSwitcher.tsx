"use client";

export type AtlasArchiveView = "globe" | "binder" | "life-list";

const VIEWS: Array<{ id: AtlasArchiveView; label: string }> = [
  { id: "globe", label: "Globe" },
  { id: "binder", label: "Binder" },
  { id: "life-list", label: "Life List" },
];

export function AtlasViewSwitcher({
  view,
  onView,
}: {
  view: AtlasArchiveView;
  onView: (next: AtlasArchiveView) => void;
}) {
  return (
    <div
      className="grid w-full max-w-md grid-cols-3 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1"
      role="tablist"
      aria-label="Atlas archive view"
      data-testid="atlas-view-switcher"
    >
      {VIEWS.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            data-testid={`atlas-view-${item.id}`}
            onClick={() => onView(item.id)}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-2 text-sm font-medium ${
              active ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function parseAtlasArchiveView(value: string | null): AtlasArchiveView {
  if (value === "binder" || value === "life-list") return value;
  return "globe";
}

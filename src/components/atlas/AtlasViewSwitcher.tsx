"use client";

export type AtlasArchiveView = "map" | "species";
export type AtlasSpeciesFilter = "all" | "discovered" | "seen";

const VIEWS: Array<{ id: AtlasArchiveView; label: string }> = [
  { id: "map", label: "Map" },
  { id: "species", label: "Species" },
];

const SPECIES_ALIASES = new Set([
  "species",
  "binder",
  "life-list",
  "lifelist",
  "life_list",
  "life list",
]);

const SEEN_ALIASES = new Set(["life-list", "lifelist", "life_list", "life list", "seen", "seen-irl"]);

export function AtlasViewSwitcher({
  view,
  onView,
}: {
  view: AtlasArchiveView;
  onView: (next: AtlasArchiveView) => void;
}) {
  return (
    <div
      className="grid w-full max-w-xs grid-cols-2 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] p-1"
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

function normalizeParam(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function parseAtlasArchiveView(value: string | null, tab?: string | null): AtlasArchiveView {
  const raw = normalizeParam(value) || normalizeParam(tab);
  if (SPECIES_ALIASES.has(raw)) return "species";
  return "map";
}

export function parseAtlasSpeciesFilter(
  filter: string | null,
  view?: string | null,
  tab?: string | null,
): AtlasSpeciesFilter {
  const requested = normalizeParam(filter);
  if (requested === "discovered") return "discovered";
  if (SEEN_ALIASES.has(requested)) return "seen";
  const legacy = normalizeParam(view) || normalizeParam(tab);
  if (SEEN_ALIASES.has(legacy)) return "seen";
  return "all";
}

export function atlasSpeciesHref(filter: AtlasSpeciesFilter = "all"): string {
  if (filter === "seen") return "/atlas?view=species&filter=seen";
  if (filter === "discovered") return "/atlas?view=species&filter=discovered";
  return "/atlas?view=species";
}

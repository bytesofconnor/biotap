import Link from "next/link";
import { BioTapMark } from "@/components/art/BioTapIcons";
import { FlightDownload } from "@/components/FlightDownload";
import { SPECIES_COUNT } from "@/data/catalogMeta";
import { WWF_REALMS } from "@/domain/types";

const MODE_LINKS = [
  { href: "/play", label: "Today's Field Slate" },
  { href: "/play/daily", label: "Daily 5" },
  { href: "/birds", label: "Birds" },
  { href: "/connections", label: "Connections" },
  { href: "/cousins", label: "Relatives or Lookalikes" },
  { href: "/transect", label: "Transect" },
  { href: "/deep-time", label: "Deep Time" },
  { href: "/paths", label: "Learning Paths" },
  { href: "/atlas", label: "Atlas" },
  { href: "/why", label: "Why Life Lives Here" },
  { href: "/profile", label: "Profile" },
  { href: "/groups", label: "Groups" },
  { href: "/rankings", label: "Rankings" },
];

const SOURCE_LINKS = [
  { href: "https://www.gbif.org", label: "GBIF", detail: "Occurrence records" },
  { href: "https://www.inaturalist.org", label: "iNaturalist", detail: "Verified ranges and taxonomy" },
  { href: "https://www.iucnredlist.org", label: "IUCN Red List", detail: "Conservation status" },
  { href: "https://commons.wikimedia.org", label: "Wikimedia Commons", detail: "CC photography and wild field recordings" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[#070d0a]">
      <div className="mx-auto grid max-w-[var(--container-max)] gap-6 px-[var(--pad-page-x)] py-8 md:grid-cols-3">
        <div>
          <Link href="/" aria-label="Wallacea home" className="inline-flex min-h-11 items-center gap-2 font-serif text-2xl tracking-tight text-[var(--ink-primary)]">
            <BioTapMark size={32} />
            <span>Wallacea</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
            Build an intuition for why life lives where it does on Earth.
          </p>
          <p className="mt-4 inline-flex rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs tracking-[0.04em] text-[var(--accent-brass)]">
            {SPECIES_COUNT} verified species · {WWF_REALMS.length} biogeographic realms
          </p>
          <div className="mt-4">
            <FlightDownload variant="footer" />
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold tracking-[0.12em] text-[var(--ink-muted)]">MODES & EXPLORATION</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {MODE_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 min-w-11 items-center text-sm text-[var(--ink-secondary)] hover:text-[#f3ead7]">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold tracking-[0.12em] text-[var(--ink-muted)]">SCIENTIFIC SOURCES</h2>
          <ul className="mt-3 flex flex-col gap-3">
            {SOURCE_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 min-w-11 items-center text-sm text-[var(--ink-primary)] hover:text-[#f3ead7]"
                >
                  {link.label}
                </a>
                <p className="text-xs text-[var(--ink-muted)]">{link.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-[#e8e3d5]/10">
        <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-1 px-4 py-4 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p>© 2026 Wallacea · Modern Field Atlas</p>
          <p>No political borders. Pure biogeography.</p>
        </div>
      </div>
    </footer>
  );
}

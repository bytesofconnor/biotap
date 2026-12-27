import type { ConnectionsSilhouette } from "@/domain/connections";

type Props = {
  kind: ConnectionsSilhouette;
  className?: string;
};

export function ConnectionsTaxonGlyph({ kind, className }: Props) {
  return (
    <svg
      viewBox="0 0 32 32"
      width="22"
      height="22"
      fill="none"
      aria-hidden="true"
      className={className}
      data-testid={`connections-glyph-${kind.toLowerCase()}`}
    >
      <circle cx="16" cy="16" r="14.2" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
      {glyphPath(kind)}
    </svg>
  );
}

function glyphPath(kind: ConnectionsSilhouette) {
  const stroke = { stroke: "currentColor", strokeWidth: 1.45, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "Bird":
      return (
        <g {...stroke}>
          <path d="M8 18c3.2-1.2 5.4-4.6 8.2-5.2 2.2 2.8 5.4 3.4 8.3 2.4" />
          <path d="M16.2 12.8c.4 3.6-.2 7.2-2.4 10.2" />
          <path d="M18.8 14.6c1.6.2 3.2-.2 4.4-1.2" />
          <circle cx="20.6" cy="12.4" r="0.7" fill="currentColor" stroke="none" />
        </g>
      );
    case "Mammal":
      return (
        <g {...stroke}>
          <path d="M9 20.5c1.2-4.8 4.2-7.4 7.4-7.4 3.6 0 6.4 2.6 7.2 7.2" />
          <path d="M11.2 13.4 9.4 9.8M20.8 13.2l1.8-3.4" />
          <path d="M13.4 20.8c.6 1.6 1.6 2.4 2.8 2.4s2.2-.8 2.8-2.4" />
        </g>
      );
    case "Reptile":
      return (
        <g {...stroke}>
          <path d="M7.5 18.5c3.4-5.4 8.2-7.6 13.4-6.2 2.4.6 4.2 2.4 4.6 4.6" />
          <path d="M10.2 18.8c1.8 3.4 5.2 5 8.8 4.2" />
          <path d="M22.8 16.2c1.4.2 2.6 1.2 3.2 2.6" />
          <circle cx="20.4" cy="14.6" r="0.7" fill="currentColor" stroke="none" />
        </g>
      );
    case "Amphibian":
      return (
        <g {...stroke}>
          <ellipse cx="16" cy="16.4" rx="6.4" ry="4.6" />
          <path d="M10.2 15.2 7.4 12.6M21.8 15.2l2.8-2.6M11.4 19.4 8.8 22.4M20.6 19.4l2.6 3" />
          <circle cx="13.4" cy="15.2" r="0.7" fill="currentColor" stroke="none" />
          <circle cx="18.6" cy="15.2" r="0.7" fill="currentColor" stroke="none" />
        </g>
      );
    case "Fish":
      return (
        <g {...stroke}>
          <path d="M8 16c3.2-4.4 8.4-6.2 13.2-4.4 1.8 2.6 1.8 6.2 0 8.8C16.4 22.2 11.2 20.4 8 16Z" />
          <path d="M21.2 16h4.4l-2.2-3.2M23.4 16l-2.2 3.2" />
          <circle cx="12.4" cy="15.2" r="0.7" fill="currentColor" stroke="none" />
        </g>
      );
    case "Marine":
      return (
        <g {...stroke}>
          <path d="M7.5 18.8c2.4-1.2 3.6-3.8 6.4-4.2 3.8 3.6 8.2 4.2 11.6 1.6" />
          <path d="M10.4 20.8c2.2 1.6 5.4 2.2 8.6 1.2" />
          <path d="M20.8 13.4c.4-2.2 1.8-3.6 3.6-4.2" />
        </g>
      );
    case "Invertebrate":
      return (
        <g {...stroke}>
          <ellipse cx="16" cy="16.5" rx="4.2" ry="5.4" />
          <path d="M12.2 13.2 8.4 10.6M19.8 13.2l3.8-2.6M11.6 17.2H7.6M20.4 17.2h4M12.4 21.2 9.2 24M19.6 21.2l3.2 2.8" />
        </g>
      );
    case "Plant":
      return (
        <g {...stroke}>
          <path d="M16 24.2V12.4" />
          <path d="M16 16.2c-3.6-.2-6-2.4-6.6-5.4 3.4.2 5.8 2 6.6 5.4Z" />
          <path d="M16 14.8c3.4-.4 5.8-2.6 6.4-5.6-3.4.4-5.6 2.4-6.4 5.6Z" />
        </g>
      );
  }
}

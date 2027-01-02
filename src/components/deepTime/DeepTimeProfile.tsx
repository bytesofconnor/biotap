import { deepTimeProfileRows, deepTimeTextSpoils, type DeepTimeSpecies } from "@/domain/deepTime";

type Props = {
  species: DeepTimeSpecies;
  revealed: boolean;
};

export function DeepTimeProfile({ species, revealed }: Props) {
  const rows = deepTimeProfileRows(species, revealed);
  const introText = species.profile.intro?.trim() || null;
  const intro = introText && (revealed || !deepTimeTextSpoils(introText, species)) ? introText : null;
  if (rows.length === 0 && !intro) return null;

  return (
    <section className="deep-time-profile ds-card mt-3 p-3" data-testid="deep-time-profile">
      <p className="ds-kicker">{revealed ? "Specimen notes" : "Field notes"}</p>
      {intro ? <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{intro}</p> : null}
      <dl className="deep-time-profile-grid mt-2">
        {rows.map((row) => (
          <div key={row.label} className="deep-time-profile-row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {species.profile.sources.length > 0 ? (
        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          Sources:{" "}
          {species.profile.sources.map((source, index) => (
            <span key={source.url}>
              {index > 0 ? " · " : ""}
              <a href={source.url} target="_blank" rel="noreferrer" className="underline">
                {source.label}
              </a>
            </span>
          ))}
        </p>
      ) : null}
    </section>
  );
}

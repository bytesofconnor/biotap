"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FieldEmblem } from "@/components/FieldEmblem";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { BIO_MAX, type FieldDossier } from "@/domain/fieldDossier";
import { FIELD_ACCENTS, GROUP_EMBLEMS } from "@/domain/groups";
import { TAXON_GROUPS, WWF_REALMS } from "@/domain/types";
import { DISPLAY_NAME_MAX } from "@/lib/storage";
import { saveProfileEverywhere } from "@/lib/profileClient";
import { usePlayerStore } from "@/lib/player-store";
import { listSignatureSpeciesChoices } from "@/lib/signatureSpecies";

export function FieldDossierEditor({
  open,
  dossier,
  onClose,
}: {
  open: boolean;
  dossier: FieldDossier;
  onClose: () => void;
}) {
  const titleId = useId();
  const firstField = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(dossier);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { showToast } = useFieldToast();
  const { atlas } = usePlayerStore();
  const speciesChoices = useMemo(() => listSignatureSpeciesChoices(atlas), [atlas]);
  const filteredSpecies = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return speciesChoices;
    return speciesChoices.filter(
      (choice) =>
        choice.commonName.toLowerCase().includes(needle) ||
        choice.taxon.toLowerCase().includes(needle) ||
        choice.realm.toLowerCase().includes(needle),
    );
  }, [query, speciesChoices]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => firstField.current?.focus(), 20);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[var(--surface-backdrop)] p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-[var(--border-default)] bg-[var(--surface-card)] sm:rounded-[var(--radius-card)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <h2 id={titleId} className="font-serif text-xl">
            Edit Field Dossier
          </h2>
          <button
            type="button"
            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            setSaving(true);
            setError(null);
            void saveProfileEverywhere(draft)
              .then(() => {
                showToast({ message: "Field Dossier saved", tone: "success" });
                onClose();
              })
              .catch((caught: unknown) => {
                const message = caught instanceof Error ? caught.message : "Could not save this Field Dossier.";
                setError(message);
                showToast({ message, tone: "error" });
              })
              .finally(() => setSaving(false));
          }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
          <label className="text-sm text-[var(--ink-secondary)]" htmlFor="dossier-display-name">
            Display name
            <input
              ref={firstField}
              id="dossier-display-name"
              value={draft.displayName}
              maxLength={DISPLAY_NAME_MAX}
              onChange={(event) => setDraft((current) => ({ ...current, displayName: event.target.value }))}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
            />
          </label>
          <label className="text-sm text-[var(--ink-secondary)]" htmlFor="dossier-bio">
            Field title
            <textarea
              id="dossier-bio"
              value={draft.bio}
              maxLength={BIO_MAX}
              rows={3}
              onChange={(event) => setDraft((current) => ({ ...current, bio: event.target.value }))}
              className="mt-2 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
            />
            <span className="mt-1 block text-xs text-[var(--ink-muted)]">{draft.bio.length}/{BIO_MAX}</span>
          </label>
          <label className="text-sm text-[var(--ink-secondary)]" htmlFor="dossier-realm">
            Home realm
            <select
              id="dossier-realm"
              value={draft.homeRealm}
              onChange={(event) =>
                setDraft((current) => ({ ...current, homeRealm: event.target.value as FieldDossier["homeRealm"] }))
              }
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
            >
              <option value="">Not chosen yet</option>
              {WWF_REALMS.map((realm) => (
                <option key={realm} value={realm}>
                  {realm}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-[var(--ink-secondary)]" htmlFor="dossier-taxon">
            Favorite taxon
            <select
              id="dossier-taxon"
              value={draft.favoriteTaxon}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  favoriteTaxon: event.target.value as FieldDossier["favoriteTaxon"],
                }))
              }
              className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
            >
              <option value="">Not chosen yet</option>
              {TAXON_GROUPS.map((taxon) => (
                <option key={taxon} value={taxon}>
                  {taxon}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm text-[var(--ink-secondary)]">Profile portrait</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={draft.avatarMode === "species"}
                onClick={() => setDraft((current) => ({ ...current, avatarMode: "species" }))}
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border px-3 text-sm ${
                  draft.avatarMode === "species"
                    ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--ink-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                }`}
              >
                Signature Species
              </button>
              <button
                type="button"
                aria-pressed={draft.avatarMode === "emblem"}
                onClick={() => setDraft((current) => ({ ...current, avatarMode: "emblem" }))}
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border px-3 text-sm ${
                  draft.avatarMode === "emblem"
                    ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--ink-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                }`}
              >
                Classic Field Emblem
              </button>
            </div>
          </fieldset>
          {draft.avatarMode === "species" ? (
            <fieldset>
              <legend className="text-sm text-[var(--ink-secondary)]">Signature Species</legend>
              <label className="mt-2 block text-sm text-[var(--ink-secondary)]" htmlFor="dossier-species-search">
                Search 3D species
                <input
                  id="dossier-species-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
                />
              </label>
              <div className="mt-2 grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {filteredSpecies.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={draft.signatureSpeciesId === choice.id}
                    aria-label={`${choice.commonName} signature species`}
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        avatarMode: "species",
                        signatureSpeciesId: choice.id,
                      }))
                    }
                    className={`flex min-h-11 cursor-pointer flex-col items-center gap-1 rounded-2xl border p-1.5 ${
                      draft.signatureSpeciesId === choice.id
                        ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={choice.photoThumbUrl}
                      alt=""
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <span className="line-clamp-2 w-full text-center text-[length:var(--text-2xs)] leading-snug text-[var(--ink-secondary)]">
                      {choice.commonName}
                    </span>
                  </button>
                ))}
              </div>
              {filteredSpecies.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--ink-muted)]">No matching 3D species.</p>
              ) : null}
            </fieldset>
          ) : (
            <fieldset>
              <legend className="text-sm text-[var(--ink-secondary)]">Field emblem</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {GROUP_EMBLEMS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={draft.avatarEmblem === id}
                    aria-label={`${id} emblem`}
                    onClick={() => setDraft((current) => ({ ...current, avatarEmblem: id, avatarMode: "emblem" }))}
                    className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border p-1 ${
                      draft.avatarEmblem === id
                        ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <FieldEmblem emblem={id} color={draft.avatarColor} size={36} />
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="text-sm text-[var(--ink-secondary)]">Accent</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {FIELD_ACCENTS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-pressed={draft.avatarColor === color}
                  aria-label={`${color} accent`}
                  onClick={() => setDraft((current) => ({ ...current, avatarColor: color }))}
                  className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-3 text-xs capitalize ${
                    draft.avatarColor === color
                      ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                      : "border-[var(--border-control)]"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </fieldset>
          {error ? (
            <p role="alert" className="text-sm text-[#e6a84c]">
              {error}
            </p>
          ) : null}
          </div>
          <div className="border-t border-[var(--border-subtle)] px-4 py-3">
            <FieldActionButton
              type="submit"
              className="w-full"
              idleLabel="Save Field Dossier"
              pendingLabel="Saving…"
              successLabel="Saved"
              phase={saving ? "pending" : "idle"}
              disabled={saving}
            />
          </div>
        </form>
      </div>
    </div>
  );
}

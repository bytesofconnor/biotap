"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { useFieldToast } from "@/components/field/fieldToast";
import {
  canShareFiles,
  downloadShareFile,
  fetchSharePngFile,
  isAppleWebKit,
  sharePrefetchedFile,
} from "@/lib/shareArtifact";
import { copyTextToClipboard } from "@/lib/shareText";

type Props = {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  filename: string;
  shareTitle: string;
  shareText: string;
  heading?: string;
};

type PreviewStatus = { url: string; state: "loading" | "ready" | "error" };

export function ShareArtifactSheet({
  open,
  onClose,
  imageUrl,
  filename,
  shareTitle,
  shareText,
  heading = "Share field card",
}: Props) {
  const titleId = useId();
  const hintId = useId();
  const fileRef = useRef<File | null>(null);
  const [preview, setPreview] = useState<PreviewStatus>({ url: imageUrl, state: "loading" });
  const [fileState, setFileState] = useState<{ url: string; ready: boolean }>({ url: imageUrl, ready: false });
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [saveHint, setSaveHint] = useState(false);
  const [shareHint, setShareHint] = useState<string | null>(null);
  const { showToast } = useFieldToast();
  const previewState = preview.url === imageUrl ? preview.state : "loading";
  const fileReady = fileState.url === imageUrl && fileState.ready;
  const shareEnabled = fileReady || previewState === "error";

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void fetchSharePngFile(imageUrl, filename)
      .then((file) => {
        if (cancelled) return;
        fileRef.current = file;
        setFileState({ url: imageUrl, ready: true });
        setPreview({ url: imageUrl, state: "ready" });
      })
      .catch(() => {
        if (!cancelled) {
          fileRef.current = null;
          setFileState({ url: imageUrl, ready: false });
          setPreview({ url: imageUrl, state: "error" });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filename, imageUrl, open]);

  const shareCard = () => {
    const file = fileRef.current;
    const filesReady = Boolean(file && canShareFiles(file));
    const outcome = sharePrefetchedFile({ file, title: shareTitle, text: shareText });
    if (!filesReady) {
      setShareHint("Long-press the card above to save or share");
    }
    void Promise.resolve(outcome).then((result) => {
      if (result === "shared") {
        showToast({ message: "Card shared", tone: "success" });
        return;
      }
      if (result === "aborted") return;
      if (result === "hint" || result === "failed") {
        setShareHint("Long-press the card above to save or share");
      }
    });
  };

  const savePhoto = () => {
    const file = fileRef.current;
    if (!file) {
      setSaveHint(true);
      setShareHint("Long-press the card above to save or share");
      return;
    }
    try {
      downloadShareFile(file);
      if (isAppleWebKit()) {
        setSaveHint(true);
        setShareHint("Long-press the card above to save or share");
        showToast({ message: "Long-press the card to save", tone: "copy" });
        return;
      }
      showToast({ message: "Photo saved", tone: "success" });
    } catch {
      setSaveHint(true);
      setShareHint("Long-press the card above to save or share");
    }
  };

  const copyScore = async () => {
    try {
      await copyTextToClipboard(shareText);
      setCopyState("copied");
      showToast({ message: "Score copied", tone: "copy" });
      window.setTimeout(() => setCopyState("idle"), 1600);
    } catch {
      setCopyState("error");
      showToast({ message: "Could not copy score", tone: "error" });
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      describedBy={hintId}
      className="topo-card relative z-10 flex max-h-[min(100dvh-1.25rem,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.25rem))] w-full max-w-md flex-col overflow-hidden rounded-[var(--radius-card)]"
    >
      <div className="flex shrink-0 items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
            FIELD ATLAS
          </p>
          <h2 id={titleId} className="font-serif mt-1 text-[length:var(--text-lg)] text-[var(--ink-primary)]">
            {heading}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share sheet"
          data-testid="share-artifact-close"
          className="btn-icon h-11 w-11 shrink-0 cursor-pointer rounded-full text-lg"
        >
          ×
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
        <figure className="relative mt-3 overflow-hidden rounded-[22px] border border-[var(--border-accent)] bg-[#0A120F]">
          {previewState !== "ready" ? (
            <div
              className="aspect-[4/5] w-full animate-pulse bg-[linear-gradient(160deg,#13221C_0%,#0A120F_100%)]"
              data-testid="share-artifact-shimmer"
              aria-hidden={previewState === "loading"}
            />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Spoiler-free Wallacea share card"
            data-testid="share-artifact-preview"
            className={`mx-auto aspect-[4/5] h-auto max-h-[min(52dvh,560px)] w-full object-contain ${previewState === "ready" ? "relative" : "absolute inset-0 opacity-0"}`}
            onLoad={() => setPreview({ url: imageUrl, state: "ready" })}
            onError={() => setPreview({ url: imageUrl, state: "error" })}
          />
          <figcaption className="sr-only">Long-press the card to save it to Photos on iPhone.</figcaption>
        </figure>
        {previewState === "error" ? (
          <p className="mt-2 text-sm text-[var(--accent-coral)]">The card preview could not load. You can still copy the score.</p>
        ) : null}
        <p id={hintId} className="mt-2 text-[length:var(--text-xs)] leading-snug text-[var(--ink-muted)]">
          {shareHint ?? "Long-press the card to save or share if download is blocked."}
        </p>
        {saveHint ? (
          <p className="mt-1 text-sm text-[var(--accent-brass)]" data-testid="share-artifact-save-hint">
            Long-press the card above to save or share
          </p>
        ) : null}
        <div className="mt-4 grid gap-2">
          <button
            type="button"
            data-testid="share-artifact-share"
            disabled={!shareEnabled}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#e6a84c] px-4 text-sm font-semibold text-[#1a1408] disabled:cursor-not-allowed disabled:opacity-50"
            onClick={shareCard}
          >
            Share Card
          </button>
          <button
            type="button"
            data-testid="share-artifact-save"
            disabled={!fileReady}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full border border-[#e6a84c]/50 px-4 text-sm text-[#e6a84c] disabled:cursor-not-allowed disabled:opacity-50"
            onClick={savePhoto}
          >
            Save Photo
          </button>
          <button
            type="button"
            data-testid="share-artifact-copy"
            aria-live="polite"
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full border border-white/15 px-4 text-sm"
            onClick={() => void copyScore()}
          >
            {copyState === "copied" ? "Copied!" : copyState === "error" ? "Copy failed" : "Copy Score"}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}

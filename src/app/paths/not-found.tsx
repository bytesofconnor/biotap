import Link from "next/link";

export default function PathsNotFound() {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-[var(--container-max)] flex-col items-start justify-center gap-4 px-4 py-16">
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
        PATH NOT FOUND
      </p>
      <h1 className="font-serif text-[length:var(--text-2xl)] text-[var(--ink-primary)]">
        That trail is not on the map
      </h1>
      <p className="max-w-md text-sm text-[var(--ink-secondary)]">
        The learning path you asked for does not exist. Head back to the Paths hub to pick Easy, Medium, or Hard.
      </p>
      <Link
        href="/paths"
        className="btn-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
      >
        Back to Learning Paths
      </Link>
    </div>
  );
}

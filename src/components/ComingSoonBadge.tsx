export function ComingSoonBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`coming-soon-badge ${className}`.trim()} data-testid="coming-soon-badge">
      Coming soon
    </span>
  );
}

type Props = {
  answer: "cousins" | "twins";
  animate: boolean;
};

export function CousinsCladogram({ answer, animate }: Props) {
  const cousins = answer === "cousins";
  return (
    <svg
      data-testid="cousins-cladogram"
      viewBox="0 0 220 72"
      className={`mx-auto mt-2 h-12 w-full max-w-[220px] ${animate ? "cousins-cladogram" : ""}`}
      aria-hidden="true"
    >
      {cousins ? (
        <>
          <path d="M110 8 V28" className="cousins-branch cousins-branch-shared" />
          <path d="M110 28 H48 V60" className="cousins-branch cousins-branch-left" />
          <path d="M110 28 H172 V60" className="cousins-branch cousins-branch-right" />
          <circle cx="110" cy="28" r="4" className="cousins-node" />
        </>
      ) : (
        <>
          <path d="M48 8 V60" className="cousins-branch cousins-branch-left" />
          <path d="M172 8 V60" className="cousins-branch cousins-branch-right" />
          <path d="M48 36 H172" className="cousins-branch cousins-branch-lookalike" />
        </>
      )}
      <circle cx="48" cy="60" r="4.5" className="cousins-node" />
      <circle cx="172" cy="60" r="4.5" className="cousins-node" />
    </svg>
  );
}

type Props = {
  onClick: () => void;
  label?: string;
  testId?: string;
};

export function ModalCloseButton({ onClick, label = "Close", testId }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-testid={testId}
      className="btn-icon h-11 w-11 shrink-0 cursor-pointer self-start rounded-full text-xl leading-none"
    >
      ×
    </button>
  );
}

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthViewProvider } from "@/components/auth/AuthState";
import { ProfileView } from "@/components/ProfileView";
import { CertificationCard } from "@/components/paths/CertificationCard";
import { CertificationSeal } from "@/components/paths/CertificationSeals";
import { notifyPlayerStore } from "@/lib/player-store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/profile",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), prefetch: vi.fn(), push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("Profile auth gating and certification cards", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
  });

  it("shows the guest Field modes prompt only after auth has finished loading", () => {
    const { rerender } = render(
      <AuthViewProvider value={{ isLoading: true, isAuthenticated: false }}>
        <ProfileView />
      </AuthViewProvider>,
    );
    expect(screen.queryByTestId("profile-guest-progress-note")).not.toBeInTheDocument();
    expect(screen.queryByTestId("google-signin-card")).not.toBeInTheDocument();

    rerender(
      <AuthViewProvider value={{ isLoading: false, isAuthenticated: false }}>
        <ProfileView />
      </AuthViewProvider>,
    );
    expect(screen.getByTestId("profile-guest-progress-note")).toHaveTextContent(
      "Sign in with Google to keep your progress across devices.",
    );
    expect(screen.getByTestId("google-signin-card")).toBeInTheDocument();
  });

  it("hides guest sign-in chrome for a signed-in naturalist", () => {
    render(
      <AuthViewProvider value={{ isLoading: false, isAuthenticated: true }}>
        <ProfileView />
      </AuthViewProvider>,
    );
    expect(screen.queryByTestId("profile-guest-progress-note")).not.toBeInTheDocument();
    expect(screen.queryByTestId("profile-guest-sign-in")).not.toBeInTheDocument();
    expect(screen.queryByTestId("google-signin-card")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();
  });

  it("renders three distinct engraved certification seals as real exam links", () => {
    const { container } = render(
      <>
        <CertificationSeal tier="easy" />
        <CertificationSeal tier="medium" />
        <CertificationSeal tier="hard" />
      </>,
    );
    const seals = [...container.querySelectorAll("svg")];
    expect(seals).toHaveLength(3);
    expect(new Set(seals.map((seal) => seal.innerHTML)).size).toBe(3);

    render(<CertificationCard tier="easy" trailPercent={0} />);
    const card = screen.getByTestId("cert-easy");
    expect(card.tagName).toBe("A");
    expect(card).toHaveAttribute("href", "/paths/exam/easy");
    expect(card).toHaveTextContent("Take Exam →");
  });
});

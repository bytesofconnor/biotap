import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GoogleSignInCard } from "@/components/GoogleSignInCard";
import { GroupsView } from "@/components/GroupsView";

vi.mock("next/navigation", () => ({
  usePathname: () => "/groups",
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

const CARD_SOURCE = readFileSync(path.resolve(__dirname, "../components/GoogleSignInCard.tsx"), "utf8");

describe("Google sign-in card", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("keeps a calm offline fallback with no leaked config or raw OAuth redirect", () => {
    render(<GoogleSignInCard />);

    expect(screen.getByTestId("google-signin-card")).toBeInTheDocument();
    expect(screen.getByText(/Guest play still works while you wait/i)).toBeInTheDocument();
    expect(screen.queryByTestId("coming-soon-badge")).not.toBeInTheDocument();

    const google = screen.getByRole("button", { name: "Continue with Google" });
    expect(google).toBeDisabled();
    expect(google).not.toHaveAttribute("href");

    expect(screen.queryByText(/NEXT_PUBLIC_|OAuth|not configured|TODO/i)).not.toBeInTheDocument();
    expect(CARD_SOURCE).toMatch(/signIn\("google"/);
    expect(CARD_SOURCE).not.toMatch(/accounts\.google\.com|response_type=token|NEXT_PUBLIC_GOOGLE_CLIENT_ID/);
  });

  it("lets players dismiss the card without starting a sign-in flow", async () => {
    const user = userEvent.setup();
    render(<GoogleSignInCard compact />);
    await user.click(screen.getByRole("button", { name: "Not now" }));

    expect(screen.queryByTestId("google-signin-card")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("biotap:v1:googlePromptDismissed")).toBe("1");
  });

  it("keeps Groups guest mode live without a Google blocker", () => {
    render(<GroupsView />);
    expect(screen.getByText("Groups are saved on this device for now.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create free group" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();
  });

  it("keeps a parked Account and Data card without a dismiss control", () => {
    render(<GoogleSignInCard parked />);
    expect(screen.queryByTestId("coming-soon-badge")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Not now" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
  });
});

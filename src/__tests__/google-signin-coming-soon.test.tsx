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

describe("Google sign-in Coming soon card", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows a disabled Coming soon control with no OAuth redirect", () => {
    render(<GoogleSignInCard />);

    expect(screen.getByTestId("coming-soon-badge")).toHaveTextContent("Coming soon");
    expect(screen.getByText(/progress stays safe on this device/i)).toBeInTheDocument();

    const google = screen.getByRole("button", { name: "Continue with Google" });
    expect(google).toBeDisabled();
    expect(google).toHaveAttribute("aria-disabled", "true");
    expect(google).not.toHaveAttribute("href");

    expect(screen.queryByText(/NEXT_PUBLIC_|OAuth|not configured|TODO/i)).not.toBeInTheDocument();
    expect(CARD_SOURCE).not.toMatch(/accounts\.google\.com|response_type=token|NEXT_PUBLIC_GOOGLE_CLIENT_ID/);
  });

  it("lets players dismiss the card without starting a sign-in flow", async () => {
    const user = userEvent.setup();
    render(<GoogleSignInCard compact />);
    await user.click(screen.getByRole("button", { name: "Not now" }));

    expect(screen.queryByTestId("google-signin-coming-soon")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("biotap:v1:googlePromptDismissed")).toBe("1");
  });

  it("keeps Groups guest mode live without a Google blocker", () => {
    render(<GroupsView />);
    expect(screen.getByText("Groups are saved on this device for now.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create free group" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();
  });

  it("parks Google sign-in on a status card without a dismiss control", () => {
    render(<GoogleSignInCard parked />);
    expect(screen.getByTestId("coming-soon-badge")).toHaveTextContent("Coming soon");
    expect(screen.queryByRole("button", { name: "Not now" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
  });
});

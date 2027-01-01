import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArchiveCalendar } from "@/components/ArchiveCalendar";
import { ProfileView } from "@/components/ProfileView";
import { todayIso } from "@/domain/daily";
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

describe("Daily 5 archive calendar", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
  });

  it("places the free archive calendar on Profile under recent Daily scores", () => {
    render(<ProfileView />);
    expect(screen.getByTestId("archive-calendar")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Daily 5 Archive" })).toBeInTheDocument();
    expect(screen.getByText(/Avg Daily 5 includes live days and catch-up archive plays/)).toBeInTheDocument();
  });

  it("opens an unplayed past day sheet with a free play link", async () => {
    const user = userEvent.setup();
    const today = todayIso();
    render(<ArchiveCalendar />);
    if (screen.queryAllByRole("button", { name: /unplayed past day/i }).length === 0) {
      await user.click(screen.getByRole("button", { name: "Previous month" }));
    }
    const past = screen.getAllByRole("button", { name: /unplayed past day/i })[0];
    expect(past).toBeTruthy();
    await user.click(past!);
    expect(screen.getByTestId("archive-day-sheet")).toBeInTheDocument();
    const play = screen.getByRole("link", { name: /Play / });
    expect(play.getAttribute("href")).toMatch(/^\/play\/daily\?date=\d{4}-\d{2}-\d{2}$/);
    expect(play.getAttribute("href")).not.toContain(today);
  });
});

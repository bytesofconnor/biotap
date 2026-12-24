import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroupDetailView } from "@/components/GroupDetailView";
import { GroupsView } from "@/components/GroupsView";
import { createLocalGroup, resetLocalGroupsCache } from "@/lib/localGroups";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/groups",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), prefetch: vi.fn(), push }),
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

describe("groups create and join flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLocalGroupsCache();
    push.mockReset();
  });

  it("creates a short group name and routes to the group page", async () => {
    const user = userEvent.setup();
    render(<GroupsView />);
    const input = screen.getByLabelText("Group name");
    await user.clear(input);
    await user.type(input, "ccc");
    await user.click(screen.getByRole("button", { name: "Create free group" }));
    expect(push).toHaveBeenCalledTimes(1);
    expect(String(push.mock.calls[0]?.[0])).toMatch(/^\/groups\/[A-Z0-9]{8}\?created=1$/);
  });

  it("rejects duplicate names with an alert and a link to the existing group", async () => {
    const user = userEvent.setup();
    const existing = createLocalGroup("ccc");
    render(<GroupsView />);
    const input = screen.getByLabelText("Group name");
    await user.clear(input);
    await user.type(input, " CCC ");
    await user.click(screen.getByRole("button", { name: "Create free group" }));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent('A group named "ccc" already exists.');
    expect(screen.getByRole("alert")).toHaveAttribute("id", "group-create-error");
    expect(screen.getByRole("link", { name: "Open existing group" })).toHaveAttribute(
      "href",
      `/groups/${existing.inviteCode}`,
    );
  });

  it("shows an inline error for an empty name and an invalid invite code", async () => {
    const user = userEvent.setup();
    render(<GroupsView />);
    await user.clear(screen.getByLabelText("Group name"));
    await user.click(screen.getByRole("button", { name: "Create free group" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a group name.");

    await user.click(screen.getByRole("button", { name: "Join group" }));
    expect(screen.getByText("Enter an invite code.")).toHaveAttribute("role", "alert");
  });

  it("shows the created banner on the group page", () => {
    const group = createLocalGroup("Field Crew");
    render(<GroupDetailView code={group.inviteCode} created />);
    expect(screen.getByRole("status")).toHaveTextContent("Group created");
    expect(screen.getByRole("heading", { name: "Field Crew" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← All groups" })).toHaveAttribute("href", "/groups");
  });
});

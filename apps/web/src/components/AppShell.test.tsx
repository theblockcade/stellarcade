import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const push = vi.fn();
let currentPathname = "/app";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
  useRouter: () => ({ push }),
}));

const { default: AppShell } = await import("./AppShell");

describe("AppShell", () => {
  it("highlights the lobby link when on /app", () => {
    currentPathname = "/app";
    render(
      <AppShell>
        <div>content</div>
      </AppShell>,
    );
    expect(screen.getByTestId("app-sidebar-link-lobby")).toHaveAttribute("aria-current", "page");
  });

  it("highlights the settings link when on /settings", () => {
    currentPathname = "/settings";
    render(
      <AppShell>
        <div>content</div>
      </AppShell>,
    );
    expect(screen.getByTestId("app-sidebar-link-settings")).toHaveAttribute("aria-current", "page");
  });

  it("highlights the profile link when on /profile", () => {
    currentPathname = "/profile";
    render(
      <AppShell>
        <div>content</div>
      </AppShell>,
    );
    expect(screen.getByTestId("app-sidebar-link-profile")).toHaveAttribute("aria-current", "page");
  });

  it("navigates via router.push when a sidebar link is clicked", () => {
    currentPathname = "/app";
    push.mockClear();
    render(
      <AppShell>
        <div>content</div>
      </AppShell>,
    );
    screen.getByTestId("app-sidebar-link-settings").click();
    expect(push).toHaveBeenCalledWith("/settings");
  });

  it("keeps disconnected wallet prompts off the guest-first arena but on the existing lobby", () => {
    currentPathname = "/games";
    const { rerender } = render(<AppShell><div>arena</div></AppShell>);
    expect(screen.queryByTestId("header-wallet-disconnected")).not.toBeInTheDocument();
    currentPathname = "/app";
    rerender(<AppShell><div>lobby</div></AppShell>);
    expect(screen.getByTestId("header-wallet-disconnected")).toBeInTheDocument();
  });

  it("renders the page content inside the main region", () => {
    currentPathname = "/app";
    render(
      <AppShell>
        <div data-testid="page-content">hello</div>
      </AppShell>,
    );
    expect(screen.getByTestId("page-content")).toBeInTheDocument();
  });
});

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPage from "./page";

const DENSITY_KEY = "stc_table_density_v1_dashboard-surfaces";
const SEEN = "stc_dashboard_session_seen_v1";
const CONTEXT = "stc_dashboard_last_context_v1";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("browser preferences", () => {
  it("loads stored density and confirms only a real persisted change", async () => {
    localStorage.setItem(DENSITY_KEY, "compact");
    render(<SettingsPage />);
    expect(screen.getByRole("radio", { name: /Compact/ })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: /Standard/ }));
    expect(screen.getByRole("radio", { name: /Standard/ })).toBeChecked();
    expect(localStorage.getItem(DENSITY_KEY)).toBe("standard");
    const display = screen.getByRole("region", { name: "Dashboard display" });
    expect(within(display).getByRole("status")).toHaveTextContent("saved in this browser");
  });

  it("reports storage failure and keeps the last confirmed selection", async () => {
    localStorage.setItem(DENSITY_KEY, "standard");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Synthetic denial", "QuotaExceededError");
    });
    render(<SettingsPage />);
    await userEvent.click(screen.getByRole("radio", { name: /Compact/ }));
    expect(screen.getByRole("radio", { name: /Standard/ })).toBeChecked();
    expect(localStorage.getItem(DENSITY_KEY)).toBe("standard");
    expect(within(screen.getByRole("region", { name: "Dashboard display" })).getByRole("status"))
      .toHaveTextContent("Not saved");
  });

  it("clears only the actual tab context and reports an already-empty reset separately", async () => {
    sessionStorage.setItem(SEEN, "true");
    sessionStorage.setItem(CONTEXT, "synthetic");
    sessionStorage.setItem("other", "keep");
    localStorage.setItem(SEEN, "local");
    render(<SettingsPage />);
    const button = screen.getByRole("button", { name: "Reset dashboard context" });
    const status = within(screen.getByRole("region", { name: "This tab" })).getByRole("status");
    await userEvent.click(button);
    expect(status).toHaveTextContent("Dashboard context reset in this tab");
    expect(sessionStorage.getItem(SEEN)).toBeNull();
    expect(sessionStorage.getItem(CONTEXT)).toBeNull();
    expect(sessionStorage.getItem("other")).toBe("keep");
    expect(localStorage.getItem(SEEN)).toBe("local");
    await userEvent.click(button);
    expect(status).toHaveTextContent("There was no saved dashboard context");
    expect(button).toHaveFocus();
  });

  it("does not claim unsupported controls are saved and reports blocked reset", async () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("Synthetic blocked", "SecurityError");
    });
    render(<SettingsPage />);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByText("No automatic verification setting is saved by this page.", { exact: false })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset dashboard context" }));
    expect(within(screen.getByRole("region", { name: "This tab" })).getByRole("status"))
      .toHaveTextContent("Reset could not be confirmed");
  });
});

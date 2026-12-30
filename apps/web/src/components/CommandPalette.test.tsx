import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import CommandPalette, { commandStore } from "./CommandPalette";

const commands = [
  { id: "cmd-1", label: "Open Thing", description: "Opens thing", action: vi.fn() },
  { id: "cmd-2", label: "Close Thing", description: "Closes thing", action: vi.fn() },
  { id: "cmd-3", label: "Play Signal Run", description: "Free daily challenge", action: vi.fn() },
  { id: "cmd-4", label: "Other page", description: "Learn about Signal Run", action: vi.fn() },
];

function renderWithOpener() {
  const user = userEvent.setup();
  render(<><button onClick={() => commandStore.dispatch({ type: "COMMAND_PALETTE_OPEN" })}>Open palette</button><CommandPalette commands={commands} /></>);
  return { user, opener: screen.getByRole("button", { name: "Open palette" }) };
}

describe("CommandPalette", () => {
  beforeEach(() => {
    localStorage.clear();
    commandStore.dispatch({ type: "COMMAND_PALETTE_CLOSE" });
    vi.clearAllMocks();
  });

  it("opens with keyboard shortcut, focuses search, closes with Escape and restores focus", async () => {
    const { user, opener } = renderWithOpener();
    opener.focus();
    await user.keyboard("{Control>}k{/Control}");
    const input = await screen.findByRole("combobox", { name: "Search commands" });
    expect(input).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("focuses search from external button and closes without executing via the close button", async () => {
    const { user, opener } = renderWithOpener();
    await user.click(opener);
    const input = await screen.findByRole("combobox", { name: "Search commands" });
    expect(input).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Close command palette" }));
    await waitFor(() => expect(opener).toHaveFocus());
    expect(commands.every(command => command.action.mock.calls.length === 0)).toBe(true);
  });

  it("filters commands by ordered matching, never reusing letters or matching backward", async () => {
    const { user, opener } = renderWithOpener();
    await user.click(opener);
    const input = await screen.findByRole("combobox", { name: "Search commands" });
    fireEvent.change(input, { target: { value: "close" } });
    expect(screen.getByTestId("command-palette-item-cmd-2")).toBeInTheDocument();
    expect(screen.queryByTestId("command-palette-item-cmd-1")).not.toBeInTheDocument();
    for (const query of ["ttttt", "Run Signal"]) {
      fireEvent.change(input, { target: { value: query } });
      expect(screen.getByTestId("command-palette-empty")).toBeVisible();
      expect(input).not.toHaveAttribute("aria-activedescendant");
      await user.keyboard("{ArrowDown}{Enter}");
      expect(screen.getByRole("dialog")).toBeVisible();
    }
    expect(commands.every(command => command.action.mock.calls.length === 0)).toBe(true);
  });

  it("ranks label matches first and executes only the active result with Enter", async () => {
    const { user, opener } = renderWithOpener();
    await user.click(opener);
    const input = await screen.findByRole("combobox", { name: "Search commands" });
    fireEvent.change(input, { target: { value: "Signal Run" } });
    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveTextContent("Play Signal Run");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", options[1].id);
    await user.keyboard("{ArrowUp}{Enter}");
    expect(commands[2].action).toHaveBeenCalledTimes(1);
    expect(commands[3].action).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await user.click(opener);
    expect(await screen.findByRole("combobox")).toHaveValue("");
  });
});

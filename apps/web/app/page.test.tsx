import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LandingPage from "./page";

beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("LandingPage", () => {
  it("discloses Testnet scope and absence of an external audit", () => {
    render(<LandingPage />);
    expect(screen.getByRole("heading", { level: 1, name: /StellarCade/ })).toBeInTheDocument();
    const status = screen.getByRole("complementary", { name: "Development status" });
    expect(status).toHaveTextContent("Testnet only");
    expect(status).toHaveTextContent("No real-value funds");
    expect(status).toHaveTextContent("No published external audit");
    expect(status).toHaveTextContent("Not live-verified here");
  });

  it("references actual evidence without suggesting verified service availability", () => {
    render(<LandingPage />);
    expect(screen.getByRole("link", { name: "Backend incident #1890" })).toHaveAttribute(
      "href",
      "https://github.com/theblockcade/stellarcade/issues/1890",
    );
    expect(screen.getByRole("link", { name: /View source/ })).toHaveAttribute(
      "href",
      "https://github.com/theblockcade/stellarcade",
    );
    expect(screen.getByText(/does not, by itself, establish/)).toBeInTheDocument();
  });

  it("does not advertise fake balances, odds, payout guarantees, or audited contracts", () => {
    render(<LandingPage />);
    expect(screen.getByRole("main")).not.toHaveTextContent(
      /1,240 XLM|98%|50\.00%|5\.80x|100% fair|audited Soroban|real prize pools|instant settlement|live on Stellar/i,
    );
  });

  it("preserves navigation, skip link and legal links", () => {
    render(<LandingPage />);
    expect(screen.getByText("Skip to main content")).toHaveAttribute("href", "#main");
    expect(screen.getByRole("link", { name: "Launch app" })).toHaveAttribute("href", "/app");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
    for (const [name, heading] of [
      ["Fairness", "Commit, reveal, verify."],
      ["Platforms", "Web application and developer resources."],
      ["FAQ", "Frequently asked questions"],
    ]) {
      const id = name.toLowerCase();
      const link = screen.getByRole("navigation").querySelector(`a[href="#${id}"]`);
      expect(link).toHaveTextContent(name);
      const target = screen.getByRole("region", { name: heading });
      expect(target).toHaveAttribute("id", id);
      expect(target).toHaveAttribute("tabindex", "-1");
    }
  });
  it("restores the original cinematic stage and product architecture sections without live claims", () => {
    render(<LandingPage />);
    expect(screen.getByText("Illustrative proof")).toBeInTheDocument();
    expect(screen.getByText("Network scope")).toBeInTheDocument();
    expect(screen.getByText("Development review")).toBeInTheDocument();
    expect(screen.getByText("Act I: The Trust Question")).toBeInTheDocument();
    for (const id of ["games", "sandbox", "fairness", "economics", "platforms", "bot", "features", "faq"]) {
      expect(document.getElementById(id)).toBeInTheDocument();
    }
    expect(screen.getByText("Explore the project.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Play Coinflip|Enter the arcade|Browse games/i })).not.toBeInTheDocument();
  });
  it("lets keyboard users pause and resume decorative animation", () => {
    render(<LandingPage />);
    const pause = screen.getByRole("button", { name: "Pause animations" });
    expect(pause).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Resume animations" })).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector("canvas")).not.toBeInTheDocument();
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Pause animations" })).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector("canvas")).toBeInTheDocument();
  });
});

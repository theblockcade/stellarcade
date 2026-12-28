import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import LandingPage from "./page";

afterEach(cleanup);

describe("LandingPage", () => {
  it("discloses Testnet scope and absence of an external audit", () => {
    render(<LandingPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("StellarCade");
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
    for (const name of ["Fairness", "Platforms", "FAQ"]) {
      const link = screen.getByRole("link", { name });
      expect(document.getElementById(link.getAttribute("href")!.split("#")[1])).toBeInTheDocument();
    }
  });
});

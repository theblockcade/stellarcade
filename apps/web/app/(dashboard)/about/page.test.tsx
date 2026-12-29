import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import AboutPage from "./page";

describe("AboutPage", () => {
  it("renders the main heading and subtitle", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { level: 1, name: /About StellarCade/i })).toBeInTheDocument();
    expect(screen.getByText(/open-source arcade software project/i)).toBeInTheDocument();
  });

  it("distinguishes Testnet architecture from verified service readiness", () => {
    render(<AboutPage />);
    expect(screen.getByRole("region", { name: "Testnet and service readiness" })).toHaveTextContent(/no monetary value/);
    expect(screen.getByRole("region", { name: "Testnet and service readiness" })).toHaveTextContent(/not guaranteed/);
    expect(screen.getByRole("link", { name: "View service incident" })).toHaveAttribute("href", "https://github.com/theblockcade/stellarcade/issues/1890");
    expect(screen.getByRole("link", { name: "About Stellar Testnet" })).toHaveAttribute("href", "https://developers.stellar.org/docs/networks/index");
    expect(screen.queryByText(/instant settlement|guarantees trustless fairness/i)).not.toBeInTheDocument();
  });

  it("renders all 4 family repositories", () => {
    render(<AboutPage />);
    expect(screen.getByText(/Web App & Soroban Contracts/i)).toBeInTheDocument();
    expect(screen.getByText(/TypeScript SDK & Client Verifier/i)).toBeInTheDocument();
    expect(screen.getByText(/High-Throughput Settlement Arbiter/i)).toBeInTheDocument();
    expect(screen.getByText(/Community Discord & Telegram Bot/i)).toBeInTheDocument();
    expect(screen.getByText(/^github\.com\/theblockcade\/stellarcade$/i)).toBeInTheDocument();
    expect(screen.getByText(/^github\.com\/theblockcade\/stellarcade-sdk$/i)).toBeInTheDocument();
    expect(screen.getByText(/^github\.com\/theblockcade\/stellarcade-arbiter$/i)).toBeInTheDocument();
    expect(screen.getByText(/^github\.com\/theblockcade\/stellarcade-bot$/i)).toBeInTheDocument();
  });

  it("renders the fairness explanation section and verify CTA", () => {
    render(<AboutPage />);
    expect(screen.getByRole("heading", { level: 2, name: /How Provable Fairness Works/i })).toBeInTheDocument();
    expect(screen.getByText(/Step 1: Commit/)).toBeInTheDocument();
    expect(screen.getByText(/Step 2: Lock/)).toBeInTheDocument();
    expect(screen.getByText(/Step 3: Reveal/)).toBeInTheDocument();
    expect(screen.getByText(/Step 4: Verify/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Launch Interactive Fairness Verifier/i })).toHaveAttribute(
      "href",
      "/verify"
    );
    expect(screen.getByRole("link", { name: /Read the four steps in plain language/i })).toHaveAttribute(
      "href",
      "/verify#how-it-works"
    );
  });

  it("states the contract's formula and the scheme's honest limits", () => {
    render(<AboutPage />);
    expect(screen.getByText(/sha256\(seed ‖ round id\)/)).toBeInTheDocument();
    expect(screen.getByText(/first 8 bytes as big-endian, mod 2/)).toBeInTheDocument();
    expect(screen.getByTestId("fairness-limits")).toHaveTextContent(/cancel_stale_bet/);
    expect(screen.getByTestId("fairness-limits")).toHaveTextContent(/refund or a payout, never both/);
    // The contracts take no client seed or ledger hash — don't claim one.
    expect(screen.queryByText(/client seed/i)).not.toBeInTheDocument();
  });
});

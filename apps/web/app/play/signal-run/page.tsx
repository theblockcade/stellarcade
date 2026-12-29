import type { Metadata } from "next";
import SignalRun from "./signal-run";
import "./signal-run.css";

export const metadata: Metadata = {
  title: "Signal Run | StellarCade Lab",
  description: "A free daily route-planning skill game. Three boards, 90 seconds or untimed practice. No wallet, stakes, prizes or account.",
};

export default function SignalRunPage() {
  // Intentionally outside the dashboard AppShell; gameplay is local-only.
  return <SignalRun />;
}
